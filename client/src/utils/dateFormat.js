export const DEFAULT_TIMEZONE = 'Asia/Kolkata';

/**
 * Formats a date/timestamp in Indian Standard Time (Asia/Kolkata) by default.
 * Falls back safely to Asia/Kolkata if an invalid timezone string is supplied.
 */
export function formatDateTime(value, timezone = DEFAULT_TIMEZONE) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const tz = timezone || DEFAULT_TIMEZONE;
  const options = {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  };
  try {
    return date.toLocaleString('en-IN', { ...options, timeZone: tz });
  } catch {
    return date.toLocaleString('en-IN', { ...options, timeZone: DEFAULT_TIMEZONE });
  }
}
