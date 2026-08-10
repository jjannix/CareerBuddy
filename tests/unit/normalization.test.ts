import { describe, expect, it } from 'vitest';
import {
  initialsFromName,
  normalizeFormation,
  normalizeWhitespace,
  normalizedName,
} from '@/lib/normalization';

describe('text normalization', () => {
  it('normalizes user-entered names and formations consistently', () => {
    expect(normalizeWhitespace('  Northbridge\t Athletic  ')).toBe(
      'Northbridge Athletic',
    );
    expect(normalizedName('  Northbridge Athletic ')).toBe(
      'northbridge athletic',
    );
    expect(normalizeFormation(' 4 – 2 – 3 – 1 ')).toBe('4-2-3-1');
  });

  it('derives initials from words instead of individual letters', () => {
    expect(initialsFromName('Northbridge Athletic')).toBe('NA');
    expect(initialsFromName('  Real   Sociedad ')).toBe('RS');
    expect(initialsFromName('Ajax')).toBe('A');
    expect(initialsFromName('Ajax', 0)).toBe('');
  });
});
