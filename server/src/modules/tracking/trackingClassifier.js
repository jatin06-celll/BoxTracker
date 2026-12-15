const SCANNER_OR_BOT_PATTERNS = [
  { pattern: /barracuda/i, reason: 'Barracuda security scanner' },
  { pattern: /mimecast/i, reason: 'Mimecast security scanner' },
  { pattern: /proofpoint/i, reason: 'Proofpoint URL/image scanner' },
  { pattern: /safelinks|atp|defender/i, reason: 'Microsoft Defender / SafeLinks scanner' },
  { pattern: /symantec|messagelabs|fireeye|cisco|sophos|trendmicro/i, reason: 'Security gateway scanner' },
  { pattern: /headlesschrome|phantomjs|puppeteer|playwright/i, reason: 'Headless browser automation' },
  { pattern: /curl\/|wget\/|python-requests|go-http-client|axios\//i, reason: 'Automated HTTP client' },
  { pattern: /\b(bot|crawler|spider|slurp|mediapartners)\b/i, reason: 'Automated crawler/bot' }
];

const PROXY_OR_MPP_PATTERNS = [
  { pattern: /GoogleImageProxy/i, reason: 'Gmail image proxy' },
  { pattern: /YahooMailProxy/i, reason: 'Yahoo Mail image proxy' },
  { pattern: /^Mozilla\/5\.0$/i, reason: 'Minimal proxy User-Agent (likely Apple MPP)' },
  { pattern: /AppleMail|Mail\/\d+/i, reason: 'Apple Mail Privacy Protection / proxy' }
];

const IMMEDIATE_SCAN_WINDOW_MS = 1500;

/**
 * Classifies an open or click tracking request into human vs proxy/MPP vs bot/scanner vs unknown.
 * @param {{ userAgent?: string, method?: string, eventType?: 'open'|'click', sentAt?: Date | null, occurredAt?: Date }} params
 * @returns {{ classification: 'likely_human'|'proxy_or_mpp'|'bot_or_scanner'|'unknown', reason: string }}
 */
export function classifyTrackingRequest({
  userAgent = '',
  method = 'GET',
  eventType = 'open',
  sentAt = null,
  occurredAt = new Date()
} = {}) {
  const ua = (userAgent || '').trim();

  if (method === 'HEAD') {
    return {
      classification: 'bot_or_scanner',
      reason: 'Automated HEAD pre-fetch request'
    };
  }

  for (const rule of SCANNER_OR_BOT_PATTERNS) {
    if (rule.pattern.test(ua)) {
      return {
        classification: 'bot_or_scanner',
        reason: rule.reason
      };
    }
  }

  if (eventType === 'open' && sentAt instanceof Date && !Number.isNaN(sentAt.getTime())) {
    const deltaMs = occurredAt.getTime() - sentAt.getTime();
    if (deltaMs >= 0 && deltaMs < IMMEDIATE_SCAN_WINDOW_MS) {
      return {
        classification: 'bot_or_scanner',
        reason: `Arrived ${deltaMs}ms after send (likely automated pre-fetch)`
      };
    }
  }

  for (const rule of PROXY_OR_MPP_PATTERNS) {
    if (rule.pattern.test(ua)) {
      return {
        classification: 'proxy_or_mpp',
        reason: rule.reason
      };
    }
  }

  if (!ua) {
    return {
      classification: 'unknown',
      reason: 'Missing User-Agent header'
    };
  }

  return {
    classification: 'likely_human',
    reason: 'Standard client request outside automated scan window'
  };
}
