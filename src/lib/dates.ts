import type { DateOnly } from '@/domain/model/value-types';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export function isDateOnly(value: string): value is DateOnly {
  if (!DATE_ONLY.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function toDateOnly(value: string): DateOnly {
  if (!isDateOnly(value)) throw new Error('Expected a valid YYYY-MM-DD date.');
  return value;
}

export function todayDateOnly(): DateOnly {
  return new Date().toISOString().slice(0, 10) as DateOnly;
}

export function elapsedWeeks(from: DateOnly | string, to: DateOnly | string) {
  const milliseconds =
    Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  return milliseconds / (7 * 24 * 60 * 60 * 1000);
}

export function formatDateOnly(value: string | null | undefined) {
  if (!value) return 'Unknown';
  return new Intl.DateTimeFormat('en', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`));
}
