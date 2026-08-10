import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import {
  calculateFormationPerformance,
  calculatePlayerSeasonStats,
  calculatePlayerStartingImpact,
  calculateRecentForm,
  calculateRecordedAverage,
  calculateTeamRecord,
  calculateTransferSummary,
  calculateVenuePerformance,
  selectMostImprovedPlayer,
  type DevelopmentSnapshot,
  type RecordedAppearance,
  type RecordedMatch,
} from '@/domain/analytics';
import { NotFoundError } from '@/domain/errors/domain-error';
import { getDb } from '@/server/db/client';
import {
  formations,
  matchAppearances,
  playerPositions,
  players,
  playerSnapshots,
  seasons,
  transferInstallments,
  transfers,
} from '@/server/db/schema';
import { listMatches } from './match-queries';

async function loadAnalyticsBase(careerId: string, seasonId: string) {
  const db = getDb();
  const [season] = await db
    .select()
    .from(seasons)
    .where(and(eq(seasons.careerId, careerId), eq(seasons.id, seasonId)))
    .limit(1);
  if (!season) throw new NotFoundError('Season');

  const matchRows = await listMatches(careerId, seasonId);
  const recordedMatches: RecordedMatch[] = matchRows.map((match) => ({
    id: match.id,
    playedOn: match.playedOn,
    createdAt: match.createdAt,
    goalsFor: match.goalsFor,
    goalsAgainst: match.goalsAgainst,
    venue: match.venue,
    formationId: match.formationId,
    possession: match.possession,
    shots: match.shots,
    chances: match.chances,
    expectedGoals: match.expectedGoals,
  }));
  const matchIds = recordedMatches.map((match) => match.id);

  const appearanceRows =
    matchIds.length === 0
      ? []
      : await db
          .select({
            matchId: matchAppearances.matchId,
            playerId: matchAppearances.playerId,
            started: matchAppearances.started,
            minutes: matchAppearances.minutes,
            rating: matchAppearances.rating,
            goals: matchAppearances.goals,
            assists: matchAppearances.assists,
            yellowCards: matchAppearances.yellowCards,
            redCards: matchAppearances.redCards,
            cleanSheet: matchAppearances.cleanSheet,
          })
          .from(matchAppearances)
          .where(inArray(matchAppearances.matchId, matchIds));
  const appearances: RecordedAppearance[] = appearanceRows;
  const appearancesByPlayer = new Map<string, RecordedAppearance[]>();
  for (const appearance of appearances) {
    const group = appearancesByPlayer.get(appearance.playerId) ?? [];
    group.push(appearance);
    appearancesByPlayer.set(appearance.playerId, group);
  }

  const playerIds = [
    ...new Set(appearances.map((appearance) => appearance.playerId)),
  ];
  const playerRows =
    playerIds.length === 0
      ? []
      : await db
          .select({ id: players.id, name: players.name })
          .from(players)
          .where(inArray(players.id, playerIds))
          .orderBy(asc(players.name));

  const playerStats = playerRows.map((player) => ({
    player,
    ...calculatePlayerSeasonStats(
      recordedMatches,
      appearancesByPlayer.get(player.id) ?? [],
    ),
  }));

  return {
    season,
    matchRows,
    recordedMatches,
    appearances,
    appearancesByPlayer,
    playerRows,
    playerStats,
  };
}

async function loadTransferSummary(careerId: string, seasonId: string) {
  const db = getDb();
  const transferRows = await db
    .select()
    .from(transfers)
    .where(
      and(eq(transfers.careerId, careerId), eq(transfers.seasonId, seasonId)),
    )
    .orderBy(desc(transfers.transferredOn));
  const transferIds = transferRows.map((transfer) => transfer.id);
  const installments =
    transferIds.length === 0
      ? []
      : await db
          .select()
          .from(transferInstallments)
          .where(inArray(transferInstallments.transferId, transferIds));

  return calculateTransferSummary(transferRows, installments, seasonId);
}

async function loadDevelopment(careerId: string, seasonId: string) {
  const db = getDb();
  const [playerRows, snapshotRows] = await Promise.all([
    db
      .select({
        id: players.id,
        name: players.name,
        primaryPosition: playerPositions.positionCode,
      })
      .from(players)
      .leftJoin(
        playerPositions,
        and(
          eq(playerPositions.careerId, players.careerId),
          eq(playerPositions.playerId, players.id),
          eq(playerPositions.sortOrder, 0),
        ),
      )
      .where(eq(players.careerId, careerId))
      .orderBy(asc(players.name)),
    db
      .select()
      .from(playerSnapshots)
      .where(
        and(
          eq(playerSnapshots.careerId, careerId),
          eq(playerSnapshots.seasonId, seasonId),
        ),
      )
      .orderBy(
        asc(playerSnapshots.recordedOn),
        asc(playerSnapshots.createdAt),
        asc(playerSnapshots.id),
      ),
  ]);

  const snapshots: DevelopmentSnapshot[] = snapshotRows.map((snapshot) => ({
    id: snapshot.id,
    playerId: snapshot.playerId,
    seasonId: snapshot.seasonId,
    recordedOn: snapshot.recordedOn,
    createdAt: snapshot.createdAt,
    overall: snapshot.overall,
    pace: snapshot.pace,
    shooting: snapshot.shooting,
    passing: snapshot.passing,
    dribbling: snapshot.dribbling,
    defending: snapshot.defending,
    physical: snapshot.physical,
    goalkeeperDiving: snapshot.goalkeeperDiving,
    goalkeeperHandling: snapshot.goalkeeperHandling,
    goalkeeperKicking: snapshot.goalkeeperKicking,
    goalkeeperReflexes: snapshot.goalkeeperReflexes,
    goalkeeperSpeed: snapshot.goalkeeperSpeed,
    goalkeeperPositioning: snapshot.goalkeeperPositioning,
    marketValue: snapshot.marketValue,
  }));

  return {
    players: playerRows,
    snapshots,
    mostImproved: selectMostImprovedPlayer(playerRows, snapshots, seasonId),
  };
}

export async function getDashboardData(careerId: string, seasonId: string) {
  const [base, transferSummary, development] = await Promise.all([
    loadAnalyticsBase(careerId, seasonId),
    loadTransferSummary(careerId, seasonId),
    loadDevelopment(careerId, seasonId),
  ]);

  const topScorers = [...base.playerStats]
    .sort(
      (left, right) =>
        right.goals - left.goals ||
        right.assists - left.assists ||
        left.player.name.localeCompare(right.player.name),
    )
    .filter((row) => row.goals > 0)
    .slice(0, 5);
  const topAssisters = [...base.playerStats]
    .sort(
      (left, right) =>
        right.assists - left.assists ||
        right.goals - left.goals ||
        left.player.name.localeCompare(right.player.name),
    )
    .filter((row) => row.assists > 0)
    .slice(0, 5);

  return {
    season: base.season,
    latestMatch: base.matchRows[0] ?? null,
    record: calculateTeamRecord(base.recordedMatches),
    recentForm: calculateRecentForm(base.recordedMatches),
    venue: calculateVenuePerformance(base.recordedMatches),
    topScorers,
    topAssisters,
    mostImproved: development.mostImproved,
    transferSummary,
  };
}

export async function getDevelopmentOverview(
  careerId: string,
  seasonId: string,
) {
  return loadDevelopment(careerId, seasonId);
}

export async function getAnalyticsData(careerId: string, seasonId: string) {
  const db = getDb();
  const [base, formationRows] = await Promise.all([
    loadAnalyticsBase(careerId, seasonId),
    db
      .select({ id: formations.id, label: formations.label })
      .from(formations)
      .where(eq(formations.careerId, careerId))
      .orderBy(asc(formations.label)),
  ]);

  return {
    record: calculateTeamRecord(base.recordedMatches),
    venue: calculateVenuePerformance(base.recordedMatches),
    formations: calculateFormationPerformance(
      base.recordedMatches,
      formationRows,
    ),
    recordedAverages: {
      possession: calculateRecordedAverage(base.recordedMatches, 'possession'),
      shots: calculateRecordedAverage(base.recordedMatches, 'shots'),
      chances: calculateRecordedAverage(base.recordedMatches, 'chances'),
      expectedGoals: calculateRecordedAverage(
        base.recordedMatches,
        'expectedGoals',
      ),
    },
    playerStats: base.playerStats,
    startingImpact: base.playerRows.map((player) => ({
      player,
      ...calculatePlayerStartingImpact(
        player.id,
        base.recordedMatches,
        base.appearancesByPlayer.get(player.id) ?? [],
      ),
    })),
  };
}
