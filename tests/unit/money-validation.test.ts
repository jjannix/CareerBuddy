import { describe, expect, it } from 'vitest';
import { parseMoneyInput } from '@/lib/money';
import {
  createCareerSchema,
  updatePlayerIdentitySchema,
  updateRecruitmentTargetSchema,
} from '@/lib/validation';

const careerId = '00cf19e5-63e9-40d5-8b77-e31b259132cd';
const recordId = '1df8cb4d-d86f-4edb-a240-073dccd6970c';

describe('money input', () => {
  it('parses compact major-unit amounts into integer minor units', () => {
    expect(parseMoneyInput('2.5m')).toBe(250_000_000);
    expect(parseMoneyInput('450k')).toBe(45_000_000);
    expect(parseMoneyInput('€12,50')).toBe(1_250);
  });

  it('rejects amounts that cannot be represented safely', () => {
    expect(() => parseMoneyInput('9007199254740991')).toThrow(
      'Money value is too large.',
    );
    expect(() => parseMoneyInput(Number.MAX_SAFE_INTEGER + 1)).toThrow(
      'Invalid money value.',
    );
  });
});

describe('cross-field command validation', () => {
  it('rejects a season whose end date precedes its start date', () => {
    const result = createCareerSchema.safeParse({
      clubName: 'Chronology FC',
      name: null,
      managerName: null,
      currencyCode: 'EUR',
      notes: null,
      seasonLabel: '2026/27',
      startYear: 2026,
      endYear: 2027,
      startsOn: '01.08.2026',
      endsOn: '31.07.2026',
      transferBudget: 0,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.endsOn).toContain(
        'End date must be on or after the start date.',
      );
    }
  });

  it('applies position invariants when editing a player', () => {
    const result = updatePlayerIdentitySchema.safeParse({
      careerId,
      playerId: recordId,
      name: 'Alex Example',
      nationality: null,
      preferredFoot: null,
      notes: null,
      primaryPosition: 'CM',
      secondaryPositions: ['CM', 'CAM', 'CAM'],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.secondaryPositions).toEqual(
        expect.arrayContaining([
          'The primary position cannot also be secondary.',
          'Secondary positions must be unique.',
        ]),
      );
    }
  });

  it('keeps recruitment estimates ordered during updates', () => {
    const result = updateRecruitmentTargetSchema.safeParse({
      careerId,
      targetId: recordId,
      priority: 'HIGH',
      scoutingStatus: 'SCOUTING',
      targetSeasonId: null,
      estimatedFeeLow: 20_000_000,
      estimatedFeeHigh: 10_000_000,
      estimatedWeeklyWage: null,
      contractExpiresOn: null,
      contractExpiryPrecision: 'UNKNOWN',
      notes: null,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.estimatedFeeHigh).toContain(
        'High estimate must be at least the low estimate.',
      );
    }
  });
});
