import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import {
  clubs,
  players,
  playerPositions,
  playerSnapshots,
  recruitmentTargets,
  transferInstallments,
  transfers,
} from '@/server/db/schema';

export async function listTransfers(careerId: string, seasonId: string) {
  const db = getDb();
  const rows = await db
    .select({
      transfer: transfers,
      playerName: players.name,
      counterpartyName: clubs.name,
    })
    .from(transfers)
    .innerJoin(players, eq(players.id, transfers.playerId))
    .leftJoin(clubs, eq(clubs.id, transfers.counterpartyClubId))
    .where(
      and(eq(transfers.careerId, careerId), eq(transfers.seasonId, seasonId)),
    )
    .orderBy(desc(transfers.transferredOn), desc(transfers.createdAt));

  const ids = rows.map((row) => row.transfer.id);
  const installments =
    ids.length === 0
      ? []
      : await db
          .select()
          .from(transferInstallments)
          .where(inArray(transferInstallments.transferId, ids))
          .orderBy(asc(transferInstallments.dueOn));

  const installmentMap = new Map<string, typeof installments>();
  for (const installment of installments) {
    const group = installmentMap.get(installment.transferId) ?? [];
    group.push(installment);
    installmentMap.set(installment.transferId, group);
  }

  return rows.map((row) => ({
    ...row,
    installments: installmentMap.get(row.transfer.id) ?? [],
  }));
}

export async function listRecruitmentTargets(careerId: string) {
  const db = getDb();
  const rows = await db
    .select({
      target: recruitmentTargets,
      player: players,
      currentClubName: clubs.name,
    })
    .from(recruitmentTargets)
    .innerJoin(players, eq(players.id, recruitmentTargets.playerId))
    .leftJoin(clubs, eq(clubs.id, recruitmentTargets.currentClubId))
    .where(eq(recruitmentTargets.careerId, careerId))
    .orderBy(desc(recruitmentTargets.updatedAt), asc(players.name));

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
      ),
  ]);

  const latestSnapshot = new Map<string, (typeof snapshots)[number]>();
  const positionsByPlayer = new Map<string, typeof positions>();
  for (const position of positions) {
    const group = positionsByPlayer.get(position.playerId) ?? [];
    group.push(position);
    positionsByPlayer.set(position.playerId, group);
  }
  for (const snapshot of snapshots) {
    if (!latestSnapshot.has(snapshot.playerId)) {
      latestSnapshot.set(snapshot.playerId, snapshot);
    }
  }

  return rows.map((row) => ({
    ...row,
    positions: positionsByPlayer.get(row.player.id) ?? [],
    latestSnapshot: latestSnapshot.get(row.player.id) ?? null,
  }));
}
