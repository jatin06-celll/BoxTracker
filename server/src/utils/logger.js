const SENSITIVE_KEY_PATTERN = /(password|secret|token|authorization|apiKey|uri|cookie)/i;

/**
 * Redacts sensitive fields recursively before logging.
 * @param {unknown} value
 * @returns {unknown}
 */
function redact(value) {
  if (Array.isArray(value)) {
    return value.map(redact);
  }
  if (value && typeof value === 'object') {
    const output = {};
    for (const [key, val] of Object.entries(value)) {
      output[key] = SENSITIVE_KEY_PATTERN.test(key) ? '[REDACTED]' : redact(val);
    }
    return output;
  }
  return value;
}

/**
 * Formats metadata object into a readable key=value summary for development logs.
 * @param {Record<string, unknown>} meta
 * @returns {string}
 */
function formatMeta(meta) {
  const entries = Object.entries(meta);
  if (entries.length === 0) return '';
  const details = entries
    .map(([key, val]) => `${key}=${typeof val === 'object' ? JSON.stringify(val) : val}`)
    .join(', ');
  return ` (${details})`;
}

/**
 * Writes a log line to stdout/stderr (clean readable text in dev, JSON in production).
 * @param {'info'|'warn'|'error'} level
 * @param {string} message
 * @param {Record<string, unknown>} [meta]
 */
function writeLog(level, message, meta = {}) {
  const safeMeta = redact(meta);
  const isProd = process.env.NODE_ENV === 'production';

  const line = isProd
    ? JSON.stringify({
        timestamp: new Date().toISOString(),
        level,
        message,
        ...safeMeta
      })
    : `[${level.toUpperCase()}] ${message}${formatMeta(safeMeta)}`;

  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  info: (message, meta) => writeLog('info', message, meta),
  warn: (message, meta) => writeLog('warn', message, meta),
  error: (message, meta) => writeLog('error', message, meta)
};
