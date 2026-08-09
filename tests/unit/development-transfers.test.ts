import { describe, expect, it } from 'vitest';
import {
  calculateDevelopmentTrend,
  calculateSnapshotDeltas,
  calculateTransferSummary,
  selectMostImprovedPlayer,
  type DevelopmentSnapshot,
} from '@/domain/analytics';

function snapshot(
  id: string,
  playerId: string,
  seasonId: string,
  recordedOn: string,
  overall: number,
  extras: Partial<DevelopmentSnapshot> = {},
): DevelopmentSnapshot {
  return {
    id,
    playerId,
    seasonId,
    recordedOn,
    createdAt: Number(id.replace(/\D/g, '')) || 0,
    overall,
    pace: 70,
    shooting: null,
    passing: 70,
    dribbling: 70,
    defending: 70,
    physical: 70,
    goalkeeperDiving: null,
    goalkeeperHandling: null,
    goalkeeperKicking: null,
    goalkeeperReflexes: null,
    goalkeeperSpeed: null,
    goalkeeperPositioning: null,
    marketValue: null,
    ...extras,
  };
}

describe('development analytics', () => {
  it('reports insufficient data below two distinct dates', () => {
    expect(
      calculateDevelopmentTrend([snapshot('1', 'p1', 's1', '2026-08-01', 70)])
        .sufficient,
    ).toBe(false);
    expect(
      calculateDevelopmentTrend([
        snapshot('1', 'p1', 's1', '2026-08-01', 70),
        snapshot('2', 'p1', 's1', '2026-08-01', 71),
      ]).sufficient,
    ).toBe(false);
  });

  it('uses actual elapsed weeks for velocity', () => {
    const trend = calculateDevelopmentTrend([
      snapshot('1', 'p1', 's1', '2026-08-01', 70),
      snapshot('2', 'p1', 's1', '2026-08-15', 72),
    ]);
    expect(trend.sufficient).toBe(true);
    if (trend.sufficient) {
      expect(trend.elapsedWeeks).toBe(2);
      expect(trend.overallPerWeek).toBe(1);
    }
  });

  it('keeps partially missing attribute deltas null', () => {
    const delta = calculateSnapshotDeltas(
      snapshot('1', 'p1', 's1', '2026-08-01', 70, { pace: null }),
      snapshot('2', 'p1', 's1', '2026-09-01', 72, { pace: 75 }),
    );
    expect(delta.overall).toBe(2);
    expect(delta.attributes.pace).toBeNull();
  });

  it('calculates goalkeeper-specific attribute deltas', () => {
    const delta = calculateSnapshotDeltas(
      snapshot('1', 'gk1', 's1', '2026-08-01', 74, {
        goalkeeperDiving: 73,
        goalkeeperReflexes: 76,
      }),
      snapshot('2', 'gk1', 's1', '2026-09-01', 75, {
        goalkeeperDiving: 75,
        goalkeeperReflexes: 77,
      }),
    );
    expect(delta.attributes.goalkeeperDiving).toBe(2);
    expect(delta.attributes.goalkeeperReflexes).toBe(1);
  });

  it('selects most improved from only the requested season', () => {
    const players = [
      { id: 'p1', name: 'Alpha' },
      { id: 'p2', name: 'Bravo' },
    ];
    const snapshots = [
      snapshot('1', 'p1', 's1', '2026-08-01', 70),
      snapshot('2', 'p1', 's1', '2026-09-01', 72),
      snapshot('3', 'p2', 's1', '2026-08-01', 70),
      snapshot('4', 'p2', 's1', '2026-09-01', 71),
      snapshot('5', 'p2', 's2', '2027-08-01', 70),
      snapshot('6', 'p2', 's2', '2027-09-01', 80),
    ];
    expect(selectMostImprovedPlayer(players, snapshots, 's1')?.player.id).toBe(
      'p1',
    );
  });
});

describe('transfer analytics', () => {
  it('handles free transfers, add-ons and outstanding installments', () => {
    const summary = calculateTransferSummary(
      [
        {
          id: 't1',
          seasonId: 's1',
          direction: 'IN',
          type: 'PERMANENT',
          fee: 1_000,
          addOns: 200,
        },
        {
          id: 't2',
          seasonId: 's1',
          direction: 'OUT',
          type: 'FREE',
          fee: 0,
          addOns: 0,
        },
      ],
      [
        { transferId: 't1', amount: 300, paid: false },
        { transferId: 't1', amount: 100, paid: true },
      ],
      's1',
    );
    expect(summary).toMatchObject({
      spending: 1_200,
      income: 0,
      netSpend: 1_200,
      outstandingInstallments: 300,
    });
  });
});
