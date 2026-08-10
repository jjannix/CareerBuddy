import { and, count, eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestDatabase } from '../fixtures/database';
import {
  createCareer,
  startNextSeason,
} from '@/server/services/career-service';
import {
  addPlayerSnapshot,
  createSquadPlayer,
  deletePlayerSnapshot,
} from '@/server/services/player-service';
import {
  createRecruitmentTarget,
  markTargetSigned,
} from '@/server/services/recruitment-service';
import {
  clubTenures,
  playerSnapshots,
  players,
  recruitmentTargets,
  seasons,
  transfers,
} from '@/server/db/schema';

type TestDatabase = ReturnType<typeof createTestDatabase>;
let testDatabase: TestDatabase;

beforeEach(() => {
  testDatabase = createTestDatabase();
});

afterEach(() => {
  testDatabase.cleanup();
});

function careerInput(clubName: string) {
  return {
    clubName,
    name: clubName + ' save',
    managerName: null,
    currencyCode: 'EUR',
    notes: null,
    seasonLabel: '2026/27',
    startYear: 2026,
    endYear: 2027,
    startsOn: null,
    endsOn: null,
    transferBudget: 10_000_000_00,
  };
}

function squadInput(careerId: string, seasonId: string, name: string) {
  return {
    careerId,
    seasonId,
    name,
    nationality: null,
    preferredFoot: 'RIGHT' as const,
    notes: null,
    primaryPosition: 'CM' as const,
    secondaryPositions: [],
    snapshot: {
      recordedOn: '2026-08-01',
      overall: 70,
      pace: null,
      shooting: null,
      passing: null,
      dribbling: null,
      defending: null,
      physical: null,
      recordedAge: 20,
      marketValue: null,
      entrySource: 'MANUAL' as const,
    },
    squadRole: 'ROTATION' as const,
    rosterStatus: 'ACTIVE' as const,
    joinedOn: '2026-07-01',
    previousClubName: null,
    acquisitionType: 'EXISTING' as const,
    acquisitionFee: 0,
    contract: null,
  };
}

describe('career-scoped persistence', () => {
  it('persists goalkeeper-specific snapshot ratings', async () => {
    const career = await createCareer(
      testDatabase.db,
      careerInput('Keepers United'),
    );
    const input = squadInput(career.careerId, career.seasonId, 'Casey Keeper');
    const created = await createSquadPlayer(testDatabase.db, {
      ...input,
      primaryPosition: 'GK',
      snapshot: {
        ...input.snapshot,
        goalkeeperDiving: 76,
        goalkeeperHandling: 72,
        goalkeeperKicking: 70,
        goalkeeperReflexes: 78,
        goalkeeperSpeed: 62,
        goalkeeperPositioning: 74,
      },
    });

    const [snapshot] = await testDatabase.db
      .select()
      .from(playerSnapshots)
      .where(eq(playerSnapshots.id, created.snapshotId));
    expect(snapshot).toMatchObject({
      goalkeeperDiving: 76,
      goalkeeperHandling: 72,
      goalkeeperKicking: 70,
      goalkeeperReflexes: 78,
      goalkeeperSpeed: 62,
      goalkeeperPositioning: 74,
    });
  });

  it('deletes only the requested player snapshot', async () => {
    const career = await createCareer(
      testDatabase.db,
      careerInput('Snapshot City'),
    );
    const player = await createSquadPlayer(
      testDatabase.db,
      squadInput(career.careerId, career.seasonId, 'Snapshot Player'),
    );
    const added = await addPlayerSnapshot(testDatabase.db, {
      careerId: career.careerId,
      playerId: player.playerId,
      seasonId: career.seasonId,
      recordedOn: '2026-09-01',
      overall: 71,
      pace: null,
      shooting: null,
      passing: null,
      dribbling: null,
      defending: null,
      physical: null,
      recordedAge: null,
      marketValue: null,
      entrySource: 'MANUAL',
    });

    await deletePlayerSnapshot(testDatabase.db, {
      careerId: career.careerId,
      playerId: player.playerId,
      snapshotId: added.snapshotId,
    });

    const snapshots = await testDatabase.db
      .select()
      .from(playerSnapshots)
      .where(eq(playerSnapshots.playerId, player.playerId));
    expect(snapshots).toHaveLength(1);
    expect(snapshots[0].id).toBe(player.snapshotId);
  });

  it('rejects a cross-career player reference', async () => {
    const left = await createCareer(testDatabase.db, careerInput('Left FC'));
    const right = await createCareer(testDatabase.db, careerInput('Right FC'));
    const player = await createSquadPlayer(
      testDatabase.db,
      squadInput(left.careerId, left.seasonId, 'Shared Name'),
    );

    expect(() =>
      testDatabase.db
        .insert(playerSnapshots)
        .values({
          id: crypto.randomUUID(),
          careerId: right.careerId,
          playerId: player.playerId,
          seasonId: right.seasonId,
          recordedOn: '2026-09-01',
          overall: 71,
          pace: null,
          shooting: null,
          passing: null,
          dribbling: null,
          defending: null,
          physical: null,
          recordedAge: null,
          marketValue: null,
          entrySource: 'MANUAL',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        })
        .run(),
    ).toThrow();
  });

  it('enforces only one current season and preserves players on rollover', async () => {
    const career = await createCareer(
      testDatabase.db,
      careerInput('Rollover United'),
    );
    await createSquadPlayer(
      testDatabase.db,
      squadInput(career.careerId, career.seasonId, 'Season Survivor'),
    );

    const next = await startNextSeason(testDatabase.db, {
      careerId: career.careerId,
      previousSeasonId: career.seasonId,
      label: '2027/28',
      startYear: 2027,
      endYear: 2028,
      startsOn: null,
      endsOn: null,
      transferBudget: 12_000_000_00,
    });

    const seasonRows = await testDatabase.db
      .select()
      .from(seasons)
      .where(eq(seasons.careerId, career.careerId));
    expect(
      seasonRows.filter((season) => season.status === 'CURRENT'),
    ).toHaveLength(1);
    expect(
      seasonRows.find((season) => season.id === career.seasonId)?.status,
    ).toBe('COMPLETED');
    expect(next.seasonId).not.toBe(career.seasonId);

    const [{ value: playerCount }] = await testDatabase.db
      .select({ value: count() })
      .from(players)
      .where(eq(players.careerId, career.careerId));
    expect(playerCount).toBe(1);

    expect(() =>
      testDatabase.db
        .insert(seasons)
        .values({
          id: crypto.randomUUID(),
          careerId: career.careerId,
          label: 'Duplicate current',
          startYear: 2028,
          endYear: 2029,
          startsOn: null,
          endsOn: null,
          status: 'CURRENT',
          openingTransferBudget: 0,
          currentTransferBudget: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        })
        .run(),
    ).toThrow();
  });

  it('signs a target without creating a duplicate player', async () => {
    const career = await createCareer(
      testDatabase.db,
      careerInput('Continuity City'),
    );
    const target = await createRecruitmentTarget(testDatabase.db, {
      careerId: career.careerId,
      seasonId: career.seasonId,
      playerId: null,
      name: 'Fictional Target',
      primaryPosition: 'ST',
      secondaryPositions: ['CF'],
      currentClubName: 'Elsewhere FC',
      priority: 'HIGH',
      scoutingStatus: 'NEGOTIATING',
      targetSeasonId: career.seasonId,
      estimatedFeeLow: 5_000_000_00,
      estimatedFeeHigh: 7_000_000_00,
      estimatedWeeklyWage: 30_000_00,
      contractExpiresOn: null,
      contractExpiryPrecision: 'UNKNOWN',
      notes: null,
      initialSnapshot: {
        recordedOn: '2026-08-01',
        overall: 74,
        pace: null,
        shooting: null,
        passing: null,
        dribbling: null,
        defending: null,
        physical: null,
        recordedAge: 22,
        marketValue: 6_000_000_00,
      },
    });

    const before = await testDatabase.db
      .select({ value: count() })
      .from(players)
      .where(eq(players.careerId, career.careerId));

    const signed = await markTargetSigned(testDatabase.db, {
      careerId: career.careerId,
      targetId: target.targetId,
      seasonId: career.seasonId,
      transferredOn: '2026-08-15',
      type: 'PERMANENT',
      fee: 6_000_000_00,
      addOns: 500_000_00,
      counterpartyClubName: 'Elsewhere FC',
      squadRole: 'ROTATION',
    });

    const after = await testDatabase.db
      .select({ value: count() })
      .from(players)
      .where(eq(players.careerId, career.careerId));
    expect(after[0].value).toBe(before[0].value);

    const [updatedTarget] = await testDatabase.db
      .select()
      .from(recruitmentTargets)
      .where(eq(recruitmentTargets.id, target.targetId));
    expect(updatedTarget.playerId).toBe(target.playerId);
    expect(updatedTarget.signedTransferId).toBe(signed.transferId);
    expect(updatedTarget.scoutingStatus).toBe('SIGNED');

    const [transfer] = await testDatabase.db
      .select()
      .from(transfers)
      .where(eq(transfers.id, signed.transferId));
    expect(transfer.playerId).toBe(target.playerId);

    const tenure = await testDatabase.db
      .select()
      .from(clubTenures)
      .where(
        and(
          eq(clubTenures.careerId, career.careerId),
          eq(clubTenures.playerId, target.playerId),
        ),
      );
    expect(tenure).toHaveLength(1);
    expect(tenure[0].rosterStatus).toBe('ACTIVE');
  });
});
