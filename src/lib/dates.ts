import type { DateOnly } from '@/domain/model/value-types';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const DISPLAY_DATE = /^(\d{2})[./-](\d{2})[./-](\d{2}|\d{4})$/;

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

export function normalizeDateOnly(value: string): DateOnly | null {
  if (isDateOnly(value)) return value;
  const match = DISPLAY_DATE.exec(value.trim());
  if (!match) return null;
  const [, day, month, yearPart] = match;
  const year = yearPart.length === 2 ? `20${yearPart}` : yearPart;
  const normalized = `${year}-${month}-${day}`;
  return isDateOnly(normalized) ? normalized : null;
}

export function formatDateInput(value: string | null | undefined) {
  if (!value) return '';
  if (isDateOnly(value)) {
    const [year, month, day] = value.split('-');
    return `${day}.${month}.${year}`;
  }
  return value;
}

export function formatDateEntry(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)]
    .filter(Boolean)
    .join('.');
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
