import { describe, expect, it } from 'vitest';
import {
  calculateFormationPerformance,
  calculatePlayerSeasonStats,
  calculatePlayerStartingImpact,
  calculateRecentForm,
  calculateRecordedAverage,
  calculateTeamRecord,
  calculateVenuePerformance,
  type RecordedAppearance,
  type RecordedMatch,
} from '@/domain/analytics';

function match(
  id: string,
  goalsFor: number,
  goalsAgainst: number,
  overrides: Partial<RecordedMatch> = {},
): RecordedMatch {
  return {
    id,
    playedOn: '2026-08-01',
    createdAt: Number(id.replace(/\D/g, '')) || 0,
    goalsFor,
    goalsAgainst,
    venue: 'HOME',
    formationId: 'f1',
    ...overrides,
  };
}

describe('team analytics', () => {
  it('returns null averages for an empty sample', () => {
    expect(calculateTeamRecord([])).toEqual({
      games: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      points: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      ppg: null,
    });
    expect(calculateRecordedAverage([], 'possession')).toEqual({
      value: null,
      sampleSize: 0,
    });
  });

  it('calculates mixed results with three points for a win', () => {
    const result = calculateTeamRecord([
      match('1', 2, 0),
      match('2', 1, 1),
      match('3', 0, 3),
    ]);
    expect(result).toMatchObject({
      games: 3,
      wins: 1,
      draws: 1,
      losses: 1,
      points: 4,
      goalsFor: 3,
      goalsAgainst: 4,
      goalDifference: -1,
    });
    expect(result.ppg).toBeCloseTo(4 / 3);
  });

  it('sorts recent form deterministically by date, creation, then id', () => {
    const rows = [
      match('a', 1, 0, { playedOn: '2026-08-02', createdAt: 1 }),
      match('c', 0, 1, { playedOn: '2026-08-02', createdAt: 2 }),
      match('b', 1, 1, { playedOn: '2026-08-02', createdAt: 2 }),
    ];
    expect(calculateRecentForm(rows).map((row) => row.id)).toEqual([
      'c',
      'b',
      'a',
    ]);
  });

  it('excludes neutral matches from venue groups', () => {
    const venue = calculateVenuePerformance([
      match('1', 1, 0, { venue: 'HOME' }),
      match('2', 0, 0, { venue: 'AWAY' }),
      match('3', 3, 2, { venue: 'NEUTRAL' }),
    ]);
    expect(venue.home.games).toBe(1);
    expect(venue.away.games).toBe(1);
  });

  it('groups formations with sample cautions', () => {
    const result = calculateFormationPerformance(
      [
        match('1', 1, 0, { formationId: 'f1' }),
        match('2', 0, 1, { formationId: 'f2' }),
      ],
      [
        { id: 'f1', label: '4-3-3' },
        { id: 'f2', label: '3-4-2-1' },
      ],
    );
    expect(result).toHaveLength(2);
    expect(result[0].caution).toBe('Small sample — descriptive only.');
  });

  it('excludes missing metric values instead of converting them to zero', () => {
    const result = calculateRecordedAverage(
      [
        match('1', 1, 0, { possession: null }),
        match('2', 1, 0, { possession: 60 }),
        match('3', 1, 0, { possession: 40 }),
      ],
      'possession',
    );
    expect(result).toEqual({ value: 50, sampleSize: 2 });
  });
});

describe('player analytics', () => {
  const matches = [match('m1', 2, 0), match('m2', 0, 1), match('m3', 1, 1)];
  const appearances: RecordedAppearance[] = [
    {
      matchId: 'm1',
      playerId: 'p1',
      started: true,
      minutes: 90,
      goals: 1,
      assists: 0,
      yellowCards: 0,
      redCards: 0,
      cleanSheet: true,
    },
    {
      matchId: 'm2',
      playerId: 'p1',
      started: false,
      minutes: null,
      goals: 0,
      assists: 1,
      yellowCards: 1,
      redCards: 0,
      cleanSheet: false,
    },
  ];

  it('uses only explicitly recorded minutes for per-90', () => {
    const stats = calculatePlayerSeasonStats(matches, appearances);
    expect(stats.recordedMinutes).toBe(90);
    expect(stats.goalsPer90).toBe(1);
    expect(stats.assistsPer90).toBe(1);
  });

  it('returns unavailable per-90 metrics with zero recorded minutes', () => {
    const stats = calculatePlayerSeasonStats(matches, [
      { ...appearances[1], minutes: null },
    ]);
    expect(stats.goalsPer90).toBeNull();
    expect(stats.assistsPer90).toBeNull();
  });

  it('uses every non-start match in the starting comparison group', () => {
    const impact = calculatePlayerStartingImpact('p1', matches, appearances);
    expect(impact.started.games).toBe(1);
    expect(impact.otherRecordedMatches.games).toBe(2);
    expect(impact.caution).toBe('Small sample — descriptive only.');
  });
});
