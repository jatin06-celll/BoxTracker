import dns from 'node:dns/promises';
import net from 'node:net';
import { AppError } from './AppError.js';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal'
]);

/**
 * Checks whether an IPv4 address belongs to loopback, private, link-local, CGNAT, or reserved ranges.
 * @param {string} ip
 */
function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;

  if (a === 0) return true; // 0.0.0.0/8 ("this" network)
  if (a === 10) return true; // 10.0.0.0/8 (RFC1918)
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 (RFC1918)
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 (RFC1918)
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a >= 224) return true; // Multicast & reserved

  return false;
}

/**
 * Checks whether an IPv6 address is loopback, unspecified, link-local, or unique-local.
 * @param {string} ip
 */
function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === '::1' || normalized === '::') return true;
  if (normalized.startsWith('::ffff:')) {
    const mappedV4 = normalized.slice(7);
    if (net.isIPv4(mappedV4)) {
      return isPrivateIPv4(mappedV4);
    }
  }
  if (normalized.startsWith('fe80:')) return true; // link-local
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // unique local (fc00::/7)
  return false;
}

/**
 * Returns true if the given IPv4 or IPv6 address is private, loopback, link-local, or reserved.
 * @param {string} ip
 */
export function isPrivateOrReservedIp(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIPv4(ip);
  if (version === 6) return isPrivateIPv6(ip);
  return true;
}

/**
 * Validates that a user-supplied hostname/IP is a safe public external target (SSRF protection).
 * Resolves DNS A/AAAA records and blocks any private/loopback/metadata IP.
 * @param {string} rawHost
 * @param {{ dnsLookup?: typeof dns.lookup }} [options]
 */
export type DnsLookupFn = (
  hostname: string,
  options: { all: true }
) => Promise<Array<{ address: string; family: number }>>;

export async function assertSafeExternalHost(
  rawHost: string,
  { dnsLookup = dns.lookup as unknown as DnsLookupFn }: { dnsLookup?: DnsLookupFn } = {}
): Promise<string> {
  const host = (rawHost || '').trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) {
    throw new AppError('Host is required.', 400, 'INVALID_HOST');
  }

  if (
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    throw new AppError('Local or internal hostnames are not allowed.', 400, 'SSRF_BLOCKED_HOST');
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new AppError(
        'Private, loopback, or reserved IP addresses are not allowed.',
        400,
        'SSRF_BLOCKED_IP'
      );
    }
    return host;
  }

  let addresses;
  try {
    addresses = await dnsLookup(host, { all: true });
  } catch {
    throw new AppError(`Unable to resolve host: ${host}`, 400, 'HOST_RESOLUTION_FAILED');
  }

  if (!Array.isArray(addresses) || addresses.length === 0) {
    throw new AppError(`Unable to resolve host: ${host}`, 400, 'HOST_RESOLUTION_FAILED');
  }

  for (const record of addresses) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new AppError(
        'Host resolves to a private or restricted IP address.',
        400,
        'SSRF_BLOCKED_IP'
      );
    }
  }

  return host;
}
