/** Shared display helpers for dates, numbers and labels. */

const numberFormatter = new Intl.NumberFormat('en-IN');

/** Format a whole number with Indian digit grouping, for example "1,20,000". */
export function formatNumber(value: number): string {
  return numberFormatter.format(Number.isFinite(value) ? value : 0);
}

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

/** Parse a `YYYY-MM-DD` date string as a local date. */
export function parseDateOnly(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/** Format a `YYYY-MM-DD` date string, for example "16 Dec 2026". */
export function formatDateOnly(value: string): string {
  const date = parseDateOnly(value);
  return date ? dateFormatter.format(date) : value;
}

/** Format an ISO timestamp, for example "16 Dec 2026, 10:30 am". */
export function formatDateTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateTimeFormatter.format(date);
}

/** Whole days from today (local midnight) to a `YYYY-MM-DD` date. */
export function daysFromToday(value: string): number | null {
  const date = parseDateOnly(value);
  if (!date) return null;
  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((date.getTime() - todayStart.getTime()) / 86_400_000);
}
