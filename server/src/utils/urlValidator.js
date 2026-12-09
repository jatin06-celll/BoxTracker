import { AppError } from './AppError.js';
import { assertSafeExternalHost } from './ssrfGuard.js';

/**
 * Validates that a redirect destination URL is a safe public http/https URL
 * (prevents open redirects to javascript:/data:/file: and SSRF to private/internal hosts).
 * @param {string} rawUrl
 * @param {{ dnsLookup?: Function }} [options]
 * @returns {Promise<string>}
 */
export async function validateSafeRedirectUrl(rawUrl, options = {}) {
  let parsed;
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
