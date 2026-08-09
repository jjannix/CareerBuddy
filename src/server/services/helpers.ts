import { and, eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { NotFoundError } from '@/domain/errors/domain-error';
import {
  normalizeFormation,
  normalizedName,
  normalizeWhitespace,
} from '@/lib/normalization';
import type { DatabaseClient } from '@/server/db/factory';
import {
  clubs,
  competitions,
  formations,
  seasonCompetitions,
  seasons,
} from '@/server/db/schema';
import type { CompetitionType } from '@/domain/model/enums';

export type Transaction = Parameters<
  Parameters<DatabaseClient['transaction']>[0]
>[0];
export type DbExecutor = DatabaseClient | Transaction;

export function createId() {
  return randomUUID();
}

export function timestamp() {
  return Date.now();
}

export async function assertSeason(
  executor: DbExecutor,
  careerId: string,
  seasonId: string,
) {
  const [season] = await executor
    .select()
    .from(seasons)
    .where(and(eq(seasons.id, seasonId), eq(seasons.careerId, careerId)))
    .limit(1);
  if (!season) throw new NotFoundError('Season');
  return season;
}

export async function getManagedClub(executor: DbExecutor, careerId: string) {
  const [club] = await executor
    .select()
    .from(clubs)
    .where(and(eq(clubs.careerId, careerId), eq(clubs.isManaged, true)))
    .limit(1);
  if (!club) throw new NotFoundError('Managed club');
  return club;
}

export async function getOrCreateClub(
  executor: DbExecutor,
  careerId: string,
  name: string,
) {
  const cleanName = normalizeWhitespace(name);
  const normalized = normalizedName(cleanName);
  const [existing] = await executor
    .select()
    .from(clubs)
    .where(
      and(eq(clubs.careerId, careerId), eq(clubs.normalizedName, normalized)),
    )
    .limit(1);
  if (existing) return existing;

  const now = timestamp();
  const created = {
    id: createId(),
    careerId,
    name: cleanName,
    normalizedName: normalized,
    isManaged: false,
    createdAt: now,
    updatedAt: now,
  };
  await executor.insert(clubs).values(created);
  return created;
}

export async function getOrCreateFormation(
  executor: DbExecutor,
  careerId: string,
  label: string,
) {
  const normalizedLabel = normalizeFormation(label);
  const [existing] = await executor
    .select()
    .from(formations)
    .where(
      and(
        eq(formations.careerId, careerId),
        eq(formations.normalizedLabel, normalizedLabel),
      ),
    )
    .limit(1);
  if (existing) return existing;

  const now = timestamp();
  const created = {
    id: createId(),
    careerId,
    label: normalizedLabel,
    normalizedLabel,
    createdAt: now,
    updatedAt: now,
  };
  await executor.insert(formations).values(created);
  return created;
}

export async function getOrCreateSeasonCompetition(
  executor: DbExecutor,
  careerId: string,
  seasonId: string,
  name: string,
  type: CompetitionType,
) {
  await assertSeason(executor, careerId, seasonId);
  const cleanName = normalizeWhitespace(name);
  const normalized = normalizedName(cleanName);
  let [competition] = await executor
    .select()
    .from(competitions)
    .where(
      and(
        eq(competitions.careerId, careerId),
        eq(competitions.normalizedName, normalized),
      ),
    )
    .limit(1);

  if (!competition) {
    const now = timestamp();
    competition = {
      id: createId(),
      careerId,
      name: cleanName,
      normalizedName: normalized,
      type,
      createdAt: now,
      updatedAt: now,
    };
    await executor.insert(competitions).values(competition);
  }

  let [association] = await executor
    .select()
    .from(seasonCompetitions)
    .where(
      and(
        eq(seasonCompetitions.seasonId, seasonId),
        eq(seasonCompetitions.competitionId, competition.id),
      ),
    )
    .limit(1);

  if (!association) {
    const now = timestamp();
    association = {
      id: createId(),
      careerId,
      seasonId,
      competitionId: competition.id,
      createdAt: now,
      updatedAt: now,
    };
    await executor.insert(seasonCompetitions).values(association);
  }

  return { competition, association };
}
