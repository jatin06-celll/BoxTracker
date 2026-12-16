const SENSITIVE_KEY_PATTERN = /(password|secret|token|authorization|apiKey|uri|cookie)/i;

function redact(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(redact);
  }
  if (value && typeof value === 'object') {
    const output: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      output[key] = SENSITIVE_KEY_PATTERN.test(key) ? '[REDACTED]' : redact(val);
    }
    return output;
  }
  return value;
}

function formatMeta(meta: Record<string, unknown>): string {
  const entries = Object.entries(meta);
  if (entries.length === 0) return '';
  const details = entries
    .map(([key, val]) => `${key}=${typeof val === 'object' ? JSON.stringify(val) : val}`)
    .join(', ');
  return ` (${details})`;
}

type LogLevel = 'info' | 'warn' | 'error';

function writeLog(level: LogLevel, message: string, meta: Record<string, unknown> = {}) {
  const safeMeta = redact(meta) as Record<string, unknown>;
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
  info: (message: string, meta: Record<string, unknown> = {}) => writeLog('info', message, meta),
  warn: (message: string, meta: Record<string, unknown> = {}) => writeLog('warn', message, meta),
  error: (message: string, meta: Record<string, unknown> = {}) => writeLog('error', message, meta)
};
