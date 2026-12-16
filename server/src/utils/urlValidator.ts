import { AppError } from './AppError.js';
import { assertSafeExternalHost, type DnsLookupFn } from './ssrfGuard.js';

export async function validateSafeRedirectUrl(
  rawUrl: string,
  options: { dnsLookup?: DnsLookupFn } = {}
): Promise<string> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new AppError('Invalid destination URL.', 400, 'INVALID_REDIRECT_URL');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new AppError(
      `Unsupported URL protocol: ${parsed.protocol}`,
      400,
      'UNSAFE_REDIRECT_PROTOCOL'
    );
  }

  if (parsed.username || parsed.password) {
    throw new AppError('URLs with embedded credentials are not allowed.', 400, 'UNSAFE_REDIRECT_URL');
  }

  await assertSafeExternalHost(parsed.hostname, options);
  return parsed.toString();
}
