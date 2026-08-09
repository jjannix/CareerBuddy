import { and, eq } from 'drizzle-orm';
import { ConflictError, NotFoundError } from '@/domain/errors/domain-error';
import { normalizeWhitespace, normalizedName } from '@/lib/normalization';
import {
  createRecruitmentTargetSchema,
  markTargetSignedSchema,
  updateRecruitmentTargetSchema,
  type CreateRecruitmentTargetInput,
  type MarkTargetSignedInput,
  type UpdateRecruitmentTargetInput,
} from '@/lib/validation';
import type { DatabaseClient } from '@/server/db/factory';
import {
  clubs,
  playerPositions,
  players,
  playerSnapshots,
  recruitmentTargets,
  transfers,
} from '@/server/db/schema';
import {
  assertSeason,
  createId,
  getManagedClub,
  timestamp,
  type Transaction,
} from './helpers';
import { applyTenureTransition } from './transfer-service';

function resolveClub(
  tx: Transaction,
  careerId: string,
  clubName: string | null | undefined,
  now: number,
) {
  if (!clubName) return null;
  const name = normalizeWhitespace(clubName);
  const normalized = normalizedName(name);
  const existing = tx
    .select()
    .from(clubs)
    .where(
      and(eq(clubs.careerId, careerId), eq(clubs.normalizedName, normalized)),
    )
    .limit(1)
    .get();
  if (existing) return existing.id;
  const id = createId();
  tx.insert(clubs)
    .values({
      id,
      careerId,
      name,
      normalizedName: normalized,
      isManaged: false,
      createdAt: now,
      updatedAt: now,
    })
    .run();
  return id;
}

export async function createRecruitmentTarget(
  database: DatabaseClient,
  input: CreateRecruitmentTargetInput,
) {
  const value = createRecruitmentTargetSchema.parse(input);
  await assertSeason(database, value.careerId, value.seasonId);
  if (value.targetSeasonId) {
    await assertSeason(database, value.careerId, value.targetSeasonId);
  }

  const playerId = value.playerId ?? createId();
  const targetId = createId();
  const snapshotId = createId();
  const now = timestamp();

  database.transaction((tx) => {
    if (value.playerId) {
      const existingPlayer = tx
        .select({ id: players.id })
        .from(players)
        .where(
          and(
            eq(players.careerId, value.careerId),
            eq(players.id, value.playerId),
          ),
        )
        .limit(1)
        .get();
      if (!existingPlayer) throw new NotFoundError('Player');
      const existingTarget = tx
        .select({ id: recruitmentTargets.id })
        .from(recruitmentTargets)
        .where(
          and(
            eq(recruitmentTargets.careerId, value.careerId),
            eq(recruitmentTargets.playerId, value.playerId),
          ),
        )
        .limit(1)
        .get();
      if (existingTarget) {
        throw new ConflictError(
          'This player is already on the recruitment board.',
        );
      }
    } else {
      tx.insert(players)
        .values({
          id: playerId,
          careerId: value.careerId,
          name: normalizeWhitespace(value.name),
          nationality: null,
          preferredFoot: null,
          notes: null,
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
    }

    const currentClubId = resolveClub(
      tx,
      value.careerId,
      value.currentClubName,
      now,
    );
    tx.insert(playerSnapshots)
      .values({
        id: snapshotId,
        careerId: value.careerId,
        playerId,
        seasonId: value.seasonId,
        recordedOn: value.initialSnapshot.recordedOn,
        overall: value.initialSnapshot.overall,
        pace: value.initialSnapshot.pace ?? null,
        shooting: value.initialSnapshot.shooting ?? null,
        passing: value.initialSnapshot.passing ?? null,
        dribbling: value.initialSnapshot.dribbling ?? null,
        defending: value.initialSnapshot.defending ?? null,
        physical: value.initialSnapshot.physical ?? null,
        goalkeeperDiving: value.initialSnapshot.goalkeeperDiving ?? null,
        goalkeeperHandling: value.initialSnapshot.goalkeeperHandling ?? null,
        goalkeeperKicking: value.initialSnapshot.goalkeeperKicking ?? null,
        goalkeeperReflexes: value.initialSnapshot.goalkeeperReflexes ?? null,
        goalkeeperSpeed: value.initialSnapshot.goalkeeperSpeed ?? null,
        goalkeeperPositioning:
          value.initialSnapshot.goalkeeperPositioning ?? null,
        recordedAge: value.initialSnapshot.recordedAge ?? null,
        marketValue: value.initialSnapshot.marketValue ?? null,
        entrySource: 'MANUAL',
        createdAt: now,
        updatedAt: now,
      })
      .run();
    tx.insert(recruitmentTargets)
      .values({
        id: targetId,
        careerId: value.careerId,
        playerId,
        currentClubId,
        priority: value.priority,
        scoutingStatus: value.scoutingStatus,
        targetSeasonId: value.targetSeasonId ?? value.seasonId,
        estimatedFeeLow: value.estimatedFeeLow ?? null,
        estimatedFeeHigh: value.estimatedFeeHigh ?? null,
        estimatedWeeklyWage: value.estimatedWeeklyWage ?? null,
        contractExpiresOn: value.contractExpiresOn,
        contractExpiryPrecision: value.contractExpiryPrecision,
        notes: value.notes,
        signedTransferId: null,
        createdAt: now,
        updatedAt: now,
      })
      .run();
  });

  return { careerId: value.careerId, targetId, playerId, snapshotId };
}

export async function updateRecruitmentTarget(
  database: DatabaseClient,
  input: UpdateRecruitmentTargetInput,
) {
  const value = updateRecruitmentTargetSchema.parse(input);
  if (value.targetSeasonId) {
    await assertSeason(database, value.careerId, value.targetSeasonId);
  }
  const result = await database
    .update(recruitmentTargets)
    .set({
      priority: value.priority,
      scoutingStatus: value.scoutingStatus,
      targetSeasonId: value.targetSeasonId ?? null,
      estimatedFeeLow: value.estimatedFeeLow ?? null,
      estimatedFeeHigh: value.estimatedFeeHigh ?? null,
      estimatedWeeklyWage: value.estimatedWeeklyWage ?? null,
      contractExpiresOn: value.contractExpiresOn,
      contractExpiryPrecision: value.contractExpiryPrecision,
      notes: value.notes,
      updatedAt: timestamp(),
    })
    .where(
      and(
        eq(recruitmentTargets.careerId, value.careerId),
        eq(recruitmentTargets.id, value.targetId),
      ),
    );
  if (result.changes === 0) throw new NotFoundError('Recruitment target');
  return { careerId: value.careerId, targetId: value.targetId };
}

export async function markTargetSigned(
  database: DatabaseClient,
  input: MarkTargetSignedInput,
) {
  const value = markTargetSignedSchema.parse(input);
  await assertSeason(database, value.careerId, value.seasonId);
  const managedClub = await getManagedClub(database, value.careerId);
  const transferId = createId();
  const now = timestamp();

  database.transaction((tx) => {
    const target = tx
      .select()
      .from(recruitmentTargets)
      .where(
        and(
          eq(recruitmentTargets.careerId, value.careerId),
          eq(recruitmentTargets.id, value.targetId),
        ),
      )
      .limit(1)
      .get();
    if (!target) throw new NotFoundError('Recruitment target');
    if (target.signedTransferId) {
      throw new ConflictError('This target has already been signed.');
    }

    const counterpartyClubId =
      resolveClub(tx, value.careerId, value.counterpartyClubName, now) ??
      target.currentClubId;

    tx.insert(transfers)
      .values({
        id: transferId,
        careerId: value.careerId,
        playerId: target.playerId,
        seasonId: value.seasonId,
        transferredOn: value.transferredOn,
        direction: 'IN',
        type: value.type,
        counterpartyClubId,
        fee: value.fee,
        addOns: value.addOns,
        notes: 'Signed from recruitment board.',
        entrySource: 'MANUAL',
        createdAt: now,
        updatedAt: now,
      })
      .run();

    applyTenureTransition(
      tx,
      {
        careerId: value.careerId,
        seasonId: value.seasonId,
        playerId: target.playerId,
        transferredOn: value.transferredOn,
        direction: 'IN',
        type: value.type,
        fee: value.fee,
      },
      managedClub.id,
      counterpartyClubId,
      now,
      value.squadRole,
    );

    tx.update(recruitmentTargets)
      .set({
        scoutingStatus: 'SIGNED',
        signedTransferId: transferId,
        updatedAt: now,
      })
      .where(eq(recruitmentTargets.id, value.targetId))
      .run();
  });

  return {
    careerId: value.careerId,
    targetId: value.targetId,
    transferId,
  };
}
