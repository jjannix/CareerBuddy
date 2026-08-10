import { and, eq } from 'drizzle-orm';
import { NotFoundError } from '@/domain/errors/domain-error';
import { normalizeWhitespace, normalizedName } from '@/lib/normalization';
import {
  addPlayerSnapshotSchema,
  archivePlayerSchema,
  correctPlayerSnapshotSchema,
  createSquadPlayerSchema,
  deletePlayerSnapshotSchema,
  updatePlayerIdentitySchema,
  updatePlayerTenureSchema,
  type AddPlayerSnapshotInput,
  type ArchivePlayerInput,
  type CorrectPlayerSnapshotInput,
  type CreateSquadPlayerInput,
  type DeletePlayerSnapshotInput,
  type UpdatePlayerIdentityInput,
  type UpdatePlayerTenureInput,
} from '@/lib/validation';
import type { DatabaseClient } from '@/server/db/factory';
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
import { assertSeason, createId, getManagedClub, timestamp } from './helpers';

function snapshotValues(
  value:
    | ReturnType<typeof addPlayerSnapshotSchema.parse>
    | ReturnType<typeof correctPlayerSnapshotSchema.parse>,
  id: string,
  now: number,
) {
  return {
    id,
    careerId: value.careerId,
    playerId: value.playerId,
    seasonId: value.seasonId,
    recordedOn: value.recordedOn,
    overall: value.overall,
    pace: value.pace ?? null,
    shooting: value.shooting ?? null,
    passing: value.passing ?? null,
    dribbling: value.dribbling ?? null,
    defending: value.defending ?? null,
    physical: value.physical ?? null,
    goalkeeperDiving: value.goalkeeperDiving ?? null,
    goalkeeperHandling: value.goalkeeperHandling ?? null,
    goalkeeperKicking: value.goalkeeperKicking ?? null,
    goalkeeperReflexes: value.goalkeeperReflexes ?? null,
    goalkeeperSpeed: value.goalkeeperSpeed ?? null,
    goalkeeperPositioning: value.goalkeeperPositioning ?? null,
    recordedAge: value.recordedAge ?? null,
    marketValue: value.marketValue ?? null,
    entrySource: value.entrySource,
    createdAt: now,
    updatedAt: now,
  };
}

export async function createSquadPlayer(
  database: DatabaseClient,
  input: CreateSquadPlayerInput,
) {
  const value = createSquadPlayerSchema.parse(input);
  await assertSeason(database, value.careerId, value.seasonId);
  const managedClub = await getManagedClub(database, value.careerId);

  const playerId = createId();
  const tenureId = createId();
  const snapshotId = createId();
  const now = timestamp();

  database.transaction((tx) => {
    let previousClubId: string | null = null;
    if (value.previousClubName) {
      const cleanName = normalizeWhitespace(value.previousClubName);
      const normalized = normalizedName(cleanName);
      const existing = tx
        .select()
        .from(clubs)
        .where(
          and(
            eq(clubs.careerId, value.careerId),
            eq(clubs.normalizedName, normalized),
          ),
        )
        .limit(1)
        .get();
      if (existing) {
        previousClubId = existing.id;
      } else {
        previousClubId = createId();
        tx.insert(clubs)
          .values({
            id: previousClubId,
            careerId: value.careerId,
            name: cleanName,
            normalizedName: normalized,
            isManaged: false,
            createdAt: now,
            updatedAt: now,
          })
          .run();
      }
    }

    tx.insert(players)
      .values({
        id: playerId,
        careerId: value.careerId,
        name: normalizeWhitespace(value.name),
        nationality: value.nationality || null,
        preferredFoot: value.preferredFoot ?? null,
        notes: value.notes,
        archivedAt: null,
        createdAt: now,
        updatedAt: now,
      })
      .run();

    tx.insert(playerPositions)
      .values([
        {
          careerId: value.careerId,
          playerId,
          positionCode: value.primaryPosition,
          sortOrder: 0,
        },
        ...value.secondaryPositions.map((positionCode, index) => ({
          careerId: value.careerId,
          playerId,
          positionCode,
          sortOrder: index + 1,
        })),
      ])
      .run();

    tx.insert(clubTenures)
      .values({
        id: tenureId,
        careerId: value.careerId,
        playerId,
        clubId: managedClub.id,
        joinedOn: value.joinedOn,
        leftOn: null,
        joinedSeasonId: value.seasonId,
        leftSeasonId: null,
        previousClubId,
        acquisitionType: value.acquisitionType,
        acquisitionFee: value.acquisitionFee,
        squadRole: value.squadRole,
        rosterStatus: value.rosterStatus,
        createdAt: now,
        updatedAt: now,
      })
      .run();

    tx.insert(playerSnapshots)
      .values(
        snapshotValues(
          {
            ...value.snapshot,
            careerId: value.careerId,
            playerId,
            seasonId: value.seasonId,
          },
          snapshotId,
          now,
        ),
      )
      .run();

    if (value.contract) {
      tx.insert(playerContracts)
        .values({
          id: createId(),
          careerId: value.careerId,
          playerId,
          tenureId,
          startsOn: value.contract.startsOn,
          expiresOn: value.contract.expiresOn,
          expiryPrecision: value.contract.expiryPrecision,
          weeklyWage: value.contract.weeklyWage ?? null,
          status: 'ACTIVE',
          createdAt: now,
          updatedAt: now,
        })
        .run();
    }
  });

  return { careerId: value.careerId, playerId, tenureId, snapshotId };
}

export async function updatePlayerIdentity(
  database: DatabaseClient,
  input: UpdatePlayerIdentityInput,
) {
  const value = updatePlayerIdentitySchema.parse(input);
  const now = timestamp();

  database.transaction((tx) => {
    const result = tx
      .update(players)
      .set({
        name: normalizeWhitespace(value.name),
        nationality: value.nationality || null,
        preferredFoot: value.preferredFoot ?? null,
        notes: value.notes,
        updatedAt: now,
      })
      .where(
        and(
          eq(players.careerId, value.careerId),
          eq(players.id, value.playerId),
        ),
      )
      .run();
    if (result.changes === 0) throw new NotFoundError('Player');

    tx.delete(playerPositions)
      .where(eq(playerPositions.playerId, value.playerId))
      .run();
    tx.insert(playerPositions)
      .values([
        {
          careerId: value.careerId,
          playerId: value.playerId,
          positionCode: value.primaryPosition,
          sortOrder: 0,
        },
        ...value.secondaryPositions.map((positionCode, index) => ({
          careerId: value.careerId,
          playerId: value.playerId,
          positionCode,
          sortOrder: index + 1,
        })),
      ])
      .run();
  });

  return { careerId: value.careerId, playerId: value.playerId };
}

export async function updatePlayerTenure(
  database: DatabaseClient,
  input: UpdatePlayerTenureInput,
) {
  const value = updatePlayerTenureSchema.parse(input);
  if (value.leftSeasonId) {
    await assertSeason(database, value.careerId, value.leftSeasonId);
  }
  const result = await database
    .update(clubTenures)
    .set({
      squadRole: value.squadRole,
      rosterStatus: value.rosterStatus,
      leftOn: value.leftOn,
      leftSeasonId: value.leftSeasonId ?? null,
      updatedAt: timestamp(),
    })
    .where(
      and(
        eq(clubTenures.careerId, value.careerId),
        eq(clubTenures.id, value.tenureId),
      ),
    );
  if (result.changes === 0) throw new NotFoundError('Player tenure');
  return { careerId: value.careerId, tenureId: value.tenureId };
}

export async function archivePlayer(
  database: DatabaseClient,
  input: ArchivePlayerInput,
) {
  const value = archivePlayerSchema.parse(input);
  const result = await database
    .update(players)
    .set({ archivedAt: timestamp(), updatedAt: timestamp() })
    .where(
      and(eq(players.careerId, value.careerId), eq(players.id, value.playerId)),
    );
  if (result.changes === 0) throw new NotFoundError('Player');
  return { careerId: value.careerId, playerId: value.playerId };
}

export async function deleteUnreferencedPlayer(
  database: DatabaseClient,
  input: ArchivePlayerInput,
) {
  const value = archivePlayerSchema.parse(input);
  const referenceCounts = await Promise.all([
    database
      .select({ id: matchAppearances.id })
      .from(matchAppearances)
      .where(eq(matchAppearances.playerId, value.playerId))
      .limit(1),
    database
      .select({ id: transfers.id })
      .from(transfers)
      .where(eq(transfers.playerId, value.playerId))
      .limit(1),
    database
      .select({ id: recruitmentTargets.id })
      .from(recruitmentTargets)
      .where(eq(recruitmentTargets.playerId, value.playerId))
      .limit(1),
  ]);
  if (referenceCounts.some((references) => references.length > 0)) {
    return archivePlayer(database, value);
  }
  const result = await database
    .delete(players)
    .where(
      and(eq(players.careerId, value.careerId), eq(players.id, value.playerId)),
    );
  if (result.changes === 0) throw new NotFoundError('Player');
  return { careerId: value.careerId, playerId: value.playerId, deleted: true };
}

export async function addPlayerSnapshot(
  database: DatabaseClient,
  input: AddPlayerSnapshotInput,
) {
  const value = addPlayerSnapshotSchema.parse(input);
  await assertSeason(database, value.careerId, value.seasonId);
  const [player] = await database
    .select({ id: players.id })
    .from(players)
    .where(
      and(eq(players.careerId, value.careerId), eq(players.id, value.playerId)),
    )
    .limit(1);
  if (!player) throw new NotFoundError('Player');

  const snapshotId = createId();
  await database
    .insert(playerSnapshots)
    .values(snapshotValues(value, snapshotId, timestamp()));
  return { careerId: value.careerId, playerId: value.playerId, snapshotId };
}

export async function updatePlayerSnapshot(
  database: DatabaseClient,
  input: CorrectPlayerSnapshotInput,
) {
  const value = correctPlayerSnapshotSchema.parse(input);
  await assertSeason(database, value.careerId, value.seasonId);
  const now = timestamp();
  const result = await database
    .update(playerSnapshots)
    .set({
      seasonId: value.seasonId,
      recordedOn: value.recordedOn,
      overall: value.overall,
      pace: value.pace ?? null,
      shooting: value.shooting ?? null,
      passing: value.passing ?? null,
      dribbling: value.dribbling ?? null,
      defending: value.defending ?? null,
      physical: value.physical ?? null,
      goalkeeperDiving: value.goalkeeperDiving ?? null,
      goalkeeperHandling: value.goalkeeperHandling ?? null,
      goalkeeperKicking: value.goalkeeperKicking ?? null,
      goalkeeperReflexes: value.goalkeeperReflexes ?? null,
      goalkeeperSpeed: value.goalkeeperSpeed ?? null,
      goalkeeperPositioning: value.goalkeeperPositioning ?? null,
      recordedAge: value.recordedAge ?? null,
      marketValue: value.marketValue ?? null,
      entrySource: value.entrySource,
      updatedAt: now,
    })
    .where(
      and(
        eq(playerSnapshots.careerId, value.careerId),
        eq(playerSnapshots.id, value.snapshotId),
        eq(playerSnapshots.playerId, value.playerId),
      ),
    );
  if (result.changes === 0) throw new NotFoundError('Player snapshot');
  return {
    careerId: value.careerId,
    playerId: value.playerId,
    snapshotId: value.snapshotId,
  };
}

export async function deletePlayerSnapshot(
  database: DatabaseClient,
  input: DeletePlayerSnapshotInput,
) {
  const value = deletePlayerSnapshotSchema.parse(input);
  const result = await database
    .delete(playerSnapshots)
    .where(
      and(
        eq(playerSnapshots.careerId, value.careerId),
        eq(playerSnapshots.playerId, value.playerId),
        eq(playerSnapshots.id, value.snapshotId),
      ),
    );
  if (result.changes === 0) throw new NotFoundError('Player snapshot');
  return {
    careerId: value.careerId,
    playerId: value.playerId,
    snapshotId: value.snapshotId,
  };
}
