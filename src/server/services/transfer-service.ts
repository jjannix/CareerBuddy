import { and, eq, inArray, isNull } from 'drizzle-orm';
import { NotFoundError } from '@/domain/errors/domain-error';
import { normalizeWhitespace, normalizedName } from '@/lib/normalization';
import {
  createTransferSchema,
  updateTransferSchema,
  type CreateTransferInput,
  type UpdateTransferInput,
} from '@/lib/validation';
import type { DatabaseClient } from '@/server/db/factory';
import {
  clubs,
  clubTenures,
  players,
  seasons,
  transferInstallments,
  transfers,
} from '@/server/db/schema';
import {
  createId,
  getManagedClub,
  timestamp,
  type Transaction,
} from './helpers';

type ParsedTransfer = ReturnType<typeof createTransferSchema.parse>;

function resolveCounterparty(
  tx: Transaction,
  value: ParsedTransfer,
  now: number,
) {
  if (!value.counterpartyClubName) return null;
  const name = normalizeWhitespace(value.counterpartyClubName);
  const normalized = normalizedName(name);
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
  if (existing) return existing.id;
  const id = createId();
  tx.insert(clubs)
    .values({
      id,
      careerId: value.careerId,
      name,
      normalizedName: normalized,
      isManaged: false,
      createdAt: now,
      updatedAt: now,
    })
    .run();
  return id;
}

export function applyTenureTransition(
  tx: Transaction,
  value: Pick<
    ParsedTransfer,
    | 'careerId'
    | 'seasonId'
    | 'playerId'
    | 'transferredOn'
    | 'direction'
    | 'type'
    | 'fee'
  >,
  managedClubId: string,
  counterpartyClubId: string | null,
  now: number,
  squadRole: 'FIRST_TEAM' | 'ROTATION' | 'PROSPECT' = 'ROTATION',
) {
  const openTenure = tx
    .select()
    .from(clubTenures)
    .where(
      and(
        eq(clubTenures.careerId, value.careerId),
        eq(clubTenures.playerId, value.playerId),
        eq(clubTenures.clubId, managedClubId),
        isNull(clubTenures.leftOn),
      ),
    )
    .orderBy(clubTenures.createdAt)
    .limit(1)
    .get();

  if (value.direction === 'IN') {
    if (value.type === 'LOAN_RETURN') {
      if (!openTenure) throw new NotFoundError('Open player tenure');
      tx.update(clubTenures)
        .set({ rosterStatus: 'ACTIVE', updatedAt: now })
        .where(eq(clubTenures.id, openTenure.id))
        .run();
      return;
    }

    if (openTenure) {
      tx.update(clubTenures)
        .set({ rosterStatus: 'ACTIVE', updatedAt: now })
        .where(eq(clubTenures.id, openTenure.id))
        .run();
      return;
    }

    tx.insert(clubTenures)
      .values({
        id: createId(),
        careerId: value.careerId,
        playerId: value.playerId,
        clubId: managedClubId,
        joinedOn: value.transferredOn,
        leftOn: null,
        joinedSeasonId: value.seasonId,
        leftSeasonId: null,
        previousClubId: counterpartyClubId,
        acquisitionType:
          value.type === 'FREE'
            ? 'FREE'
            : value.type === 'LOAN'
              ? 'LOAN'
              : 'PERMANENT',
        acquisitionFee: value.fee,
        squadRole,
        rosterStatus: 'ACTIVE',
        createdAt: now,
        updatedAt: now,
      })
      .run();
    return;
  }

  if (!openTenure) throw new NotFoundError('Open player tenure');
  if (value.type === 'LOAN') {
    tx.update(clubTenures)
      .set({ rosterStatus: 'LOANED_OUT', updatedAt: now })
      .where(eq(clubTenures.id, openTenure.id))
      .run();
    return;
  }
  if (value.type === 'LOAN_RETURN') {
    tx.update(clubTenures)
      .set({ rosterStatus: 'ACTIVE', updatedAt: now })
      .where(eq(clubTenures.id, openTenure.id))
      .run();
    return;
  }

  tx.update(clubTenures)
    .set({
      rosterStatus: value.type === 'RELEASE' ? 'RELEASED' : 'SOLD',
      leftOn: value.transferredOn,
      leftSeasonId: value.seasonId,
      updatedAt: now,
    })
    .where(eq(clubTenures.id, openTenure.id))
    .run();
}

function validateTransferReferences(tx: Transaction, value: ParsedTransfer) {
  const player = tx
    .select({ id: players.id })
    .from(players)
    .where(
      and(eq(players.careerId, value.careerId), eq(players.id, value.playerId)),
    )
    .limit(1)
    .get();
  if (!player) throw new NotFoundError('Player');

  const season = tx
    .select({ id: seasons.id })
    .from(seasons)
    .where(
      and(eq(seasons.careerId, value.careerId), eq(seasons.id, value.seasonId)),
    )
    .limit(1)
    .get();
  if (!season) throw new NotFoundError('Season');

  const dueSeasonIds = value.installments
    .map((installment) => installment.dueSeasonId)
    .filter((id): id is string => Boolean(id));
  if (dueSeasonIds.length > 0) {
    const owned = tx
      .select({ id: seasons.id })
      .from(seasons)
      .where(
        and(
          eq(seasons.careerId, value.careerId),
          inArray(seasons.id, dueSeasonIds),
        ),
      )
      .all();
    if (owned.length !== new Set(dueSeasonIds).size) {
      throw new NotFoundError('Installment season');
    }
  }
}

function insertInstallments(
  tx: Transaction,
  value: ParsedTransfer,
  transferId: string,
  now: number,
) {
  if (value.installments.length === 0) return;
  tx.insert(transferInstallments)
    .values(
      value.installments.map((installment) => ({
        id: createId(),
        careerId: value.careerId,
        transferId,
        amount: installment.amount,
        dueOn: installment.dueOn,
        dueSeasonId: installment.dueSeasonId ?? null,
        paid: installment.paid,
        notes: installment.notes,
        createdAt: now,
        updatedAt: now,
      })),
    )
    .run();
}

export async function createTransfer(
  database: DatabaseClient,
  input: CreateTransferInput,
) {
  const value = createTransferSchema.parse(input);
  const managedClub = await getManagedClub(database, value.careerId);
  const transferId = createId();
  const now = timestamp();

  database.transaction((tx) => {
    validateTransferReferences(tx, value);
    const counterpartyClubId = resolveCounterparty(tx, value, now);
    tx.insert(transfers)
      .values({
        id: transferId,
        careerId: value.careerId,
        playerId: value.playerId,
        seasonId: value.seasonId,
        transferredOn: value.transferredOn,
        direction: value.direction,
        type: value.type,
        counterpartyClubId,
        fee: value.fee,
        addOns: value.addOns,
        notes: value.notes,
        entrySource: value.entrySource,
        createdAt: now,
        updatedAt: now,
      })
      .run();
    insertInstallments(tx, value, transferId, now);
    applyTenureTransition(tx, value, managedClub.id, counterpartyClubId, now);
  });

  return { careerId: value.careerId, transferId };
}

export async function updateTransfer(
  database: DatabaseClient,
  input: UpdateTransferInput,
) {
  const parsed = updateTransferSchema.parse(input);
  const { transferId, ...value } = parsed;
  const now = timestamp();

  database.transaction((tx) => {
    validateTransferReferences(tx, value);
    const existing = tx
      .select()
      .from(transfers)
      .where(
        and(
          eq(transfers.careerId, value.careerId),
          eq(transfers.id, transferId),
        ),
      )
      .limit(1)
      .get();
    if (!existing) throw new NotFoundError('Transfer');

    const counterpartyClubId = resolveCounterparty(tx, value, now);
    tx.update(transfers)
      .set({
        playerId: value.playerId,
        seasonId: value.seasonId,
        transferredOn: value.transferredOn,
        direction: value.direction,
        type: value.type,
        counterpartyClubId,
        fee: value.fee,
        addOns: value.addOns,
        notes: value.notes,
        entrySource: value.entrySource,
        updatedAt: now,
      })
      .where(eq(transfers.id, transferId))
      .run();
    tx.delete(transferInstallments)
      .where(eq(transferInstallments.transferId, transferId))
      .run();
    insertInstallments(tx, value, transferId, now);
  });

  return { careerId: value.careerId, transferId };
}
