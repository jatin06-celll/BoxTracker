export const DEFAULT_TIMEZONE = 'Asia/Kolkata';

/**
 * Formats a date/timestamp in Indian Standard Time (Asia/Kolkata) by default.
 * Falls back safely to Asia/Kolkata if an invalid timezone string is supplied.
 */
export function formatDateTime(value: string | Date | number | null | undefined, timezone = DEFAULT_TIMEZONE): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const tz = timezone || DEFAULT_TIMEZONE;
  const options: Intl.DateTimeFormatOptions = {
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

/**
 * Formats a timestamp as a concise relative duration (e.g., "3 hrs ago", "2 days ago").
 */
export function formatRelativeSent(value: string | Date | number | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const diffMs = Math.max(0, Date.now() - date.getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} ${mins === 1 ? 'min' : 'mins'} ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} ${hrs === 1 ? 'hr' : 'hrs'} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} ${days === 1 ? 'day' : 'days'} ago`;
}
