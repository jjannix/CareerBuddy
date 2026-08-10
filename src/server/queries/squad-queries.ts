import { and, asc, desc, eq, inArray, isNull } from 'drizzle-orm';
import { NotFoundError } from '@/domain/errors/domain-error';
import { getDb } from '@/server/db/client';
import {
  clubs,
  clubTenures,
  matchAppearances,
  playerContracts,
  playerPositions,
  players,
  playerSnapshots,
  recruitmentTargets,
  transfers,
} from '@/server/db/schema';

export async function listSquadPlayers(careerId: string) {
  const db = getDb();
  const rows = await db
    .select({
      player: players,
      tenure: clubTenures,
    })
    .from(players)
    .innerJoin(
      clubTenures,
      and(
        eq(clubTenures.playerId, players.id),
        eq(clubTenures.careerId, players.careerId),
        isNull(clubTenures.leftOn),
        inArray(clubTenures.rosterStatus, [
          'ACTIVE',
          'LOANED_OUT',
          'TRANSFER_LISTED',
          'LEAVING',
        ]),
      ),
    )
    .innerJoin(
      clubs,
      and(
        eq(clubs.id, clubTenures.clubId),
        eq(clubs.careerId, careerId),
        eq(clubs.isManaged, true),
      ),
    )
    .where(and(eq(players.careerId, careerId), isNull(players.archivedAt)))
    .orderBy(asc(players.name));

  const playerIds = rows.map((row) => row.player.id);
  if (playerIds.length === 0) return [];

  const [positions, snapshots] = await Promise.all([
    db
      .select()
      .from(playerPositions)
      .where(inArray(playerPositions.playerId, playerIds))
      .orderBy(asc(playerPositions.sortOrder)),
    db
      .select()
      .from(playerSnapshots)
      .where(inArray(playerSnapshots.playerId, playerIds))
      .orderBy(
        desc(playerSnapshots.recordedOn),
        desc(playerSnapshots.createdAt),
        desc(playerSnapshots.id),
      ),
  ]);

  const positionMap = new Map<string, typeof positions>();
  for (const position of positions) {
    const group = positionMap.get(position.playerId) ?? [];
    group.push(position);
    positionMap.set(position.playerId, group);
  }
  const latestSnapshotMap = new Map<string, (typeof snapshots)[number]>();
  for (const snapshot of snapshots) {
    if (!latestSnapshotMap.has(snapshot.playerId)) {
      latestSnapshotMap.set(snapshot.playerId, snapshot);
    }
  }

  return rows.map((row) => ({
    ...row,
    positions: positionMap.get(row.player.id) ?? [],
    latestSnapshot: latestSnapshotMap.get(row.player.id) ?? null,
  }));
}

export async function listFormerPlayers(careerId: string) {
  const db = getDb();
  return db
    .select({
      player: players,
      tenure: clubTenures,
    })
    .from(players)
    .innerJoin(
      clubTenures,
      and(
        eq(clubTenures.playerId, players.id),
        eq(clubTenures.careerId, careerId),
      ),
    )
    .innerJoin(
      clubs,
      and(eq(clubs.id, clubTenures.clubId), eq(clubs.isManaged, true)),
    )
    .where(
      and(
        eq(players.careerId, careerId),
        inArray(clubTenures.rosterStatus, ['SOLD', 'RETIRED', 'RELEASED']),
      ),
    )
    .orderBy(asc(players.name));
}

export async function getPlayerDetail(careerId: string, playerId: string) {
  const db = getDb();
  const [player] = await db
    .select()
    .from(players)
    .where(and(eq(players.careerId, careerId), eq(players.id, playerId)))
    .limit(1);
  if (!player) throw new NotFoundError('Player');

  const [positions, snapshots, tenures, contracts, target, playerTransfers] =
    await Promise.all([
      db
        .select()
        .from(playerPositions)
        .where(eq(playerPositions.playerId, playerId))
        .orderBy(asc(playerPositions.sortOrder)),
      db
        .select()
        .from(playerSnapshots)
        .where(
          and(
            eq(playerSnapshots.careerId, careerId),
            eq(playerSnapshots.playerId, playerId),
          ),
        )
        .orderBy(
          asc(playerSnapshots.recordedOn),
          asc(playerSnapshots.createdAt),
          asc(playerSnapshots.id),
        ),
      db
        .select({
          tenure: clubTenures,
          clubName: clubs.name,
        })
        .from(clubTenures)
        .innerJoin(clubs, eq(clubs.id, clubTenures.clubId))
        .where(
          and(
            eq(clubTenures.careerId, careerId),
            eq(clubTenures.playerId, playerId),
          ),
        )
        .orderBy(desc(clubTenures.createdAt)),
      db
        .select()
        .from(playerContracts)
        .where(
          and(
            eq(playerContracts.careerId, careerId),
            eq(playerContracts.playerId, playerId),
          ),
        )
        .orderBy(desc(playerContracts.createdAt)),
      db
        .select()
        .from(recruitmentTargets)
        .where(
          and(
            eq(recruitmentTargets.careerId, careerId),
            eq(recruitmentTargets.playerId, playerId),
          ),
        )
        .limit(1),
      db
        .select()
        .from(transfers)
        .where(
          and(
            eq(transfers.careerId, careerId),
            eq(transfers.playerId, playerId),
          ),
        )
        .orderBy(desc(transfers.transferredOn)),
    ]);

  return {
    player,
    positions,
    snapshots,
    tenures,
    contracts,
    target: target[0] ?? null,
    transfers: playerTransfers,
    latestSnapshot: snapshots.at(-1) ?? null,
  };
}

export async function listLineupOptions(careerId: string) {
  const rows = await listSquadPlayers(careerId);
  return rows.map((row) => ({
    id: row.player.id,
    name: row.player.name,
    position: row.positions[0]?.positionCode ?? null,
    overall: row.latestSnapshot?.overall ?? null,
    rosterStatus: row.tenure.rosterStatus,
    squadRole: row.tenure.squadRole,
  }));
}

export async function playerHasAppearances(playerId: string) {
  const db = getDb();
  const result = await db
    .select({ id: matchAppearances.id })
    .from(matchAppearances)
    .where(eq(matchAppearances.playerId, playerId))
    .limit(1);
  return result.length > 0;
}

export async function listAllCareerPlayers(careerId: string) {
  const db = getDb();
  return db
    .select({ id: players.id, name: players.name })
    .from(players)
    .where(eq(players.careerId, careerId))
    .orderBy(asc(players.name));
}
