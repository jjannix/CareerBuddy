import { describe, expect, it } from 'vitest';
import {
  formatDateEntry,
  formatDateInput,
  normalizeDateOnly,
} from '@/lib/dates';

describe('simulation date input', () => {
  it('normalizes display dates without using the real-world date', () => {
    expect(normalizeDateOnly('10.08.2026')).toBe('2026-08-10');
    expect(normalizeDateOnly('10.08.26')).toBe('2026-08-10');
    expect(normalizeDateOnly('2026-08-10')).toBe('2026-08-10');
    expect(normalizeDateOnly('31.02.2026')).toBeNull();
  });

  it('formats date entry as day, month, year while typing', () => {
    expect(formatDateEntry('10082026')).toBe('10.08.2026');
    expect(formatDateEntry('100826')).toBe('10.08.26');
    expect(formatDateEntry('10/08/2026')).toBe('10.08.2026');
    expect(formatDateInput('2026-08-10')).toBe('10.08.2026');
    expect(formatDateInput('')).toBe('');
  });
});
