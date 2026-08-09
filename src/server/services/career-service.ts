import { and, eq } from 'drizzle-orm';
import { ConflictError, NotFoundError } from '@/domain/errors/domain-error';
import { normalizeWhitespace, normalizedName } from '@/lib/normalization';
import {
  createCareerSchema,
  setCurrentSeasonSchema,
  startNextSeasonSchema,
  updateCareerSchema,
  type CreateCareerInput,
  type SetCurrentSeasonInput,
  type StartNextSeasonInput,
  type UpdateCareerInput,
} from '@/lib/validation';
import type { DatabaseClient } from '@/server/db/factory';
import {
  careers,
  clubs,
  seasonCompetitions,
  seasons,
} from '@/server/db/schema';
import { assertSeason, createId, timestamp } from './helpers';

export async function createCareer(
  database: DatabaseClient,
  input: CreateCareerInput,
) {
  const value = createCareerSchema.parse(input);
  const careerId = createId();
  const clubId = createId();
  const seasonId = createId();
  const now = timestamp();
  const clubName = normalizeWhitespace(value.clubName);
  const careerName =
    normalizeWhitespace(value.name ?? '') ||
    `${clubName} \u2014 ${value.seasonLabel}`;

  database.transaction((tx) => {
    tx.insert(careers)
      .values({
        id: careerId,
        name: careerName,
        managerName: value.managerName || null,
        currencyCode: value.currencyCode,
        notes: value.notes,
        archivedAt: null,
        createdAt: now,
        updatedAt: now,
      })
      .run();
    tx.insert(clubs)
      .values({
        id: clubId,
        careerId,
        name: clubName,
        normalizedName: normalizedName(clubName),
        isManaged: true,
        createdAt: now,
        updatedAt: now,
      })
      .run();
    tx.insert(seasons)
      .values({
        id: seasonId,
        careerId,
        label: value.seasonLabel,
        startYear: value.startYear,
        endYear: value.endYear,
        startsOn: value.startsOn,
        endsOn: value.endsOn,
        status: 'CURRENT',
        openingTransferBudget: value.transferBudget,
        currentTransferBudget: value.transferBudget,
        createdAt: now,
        updatedAt: now,
      })
      .run();
  });

  return { careerId, clubId, seasonId };
}

export async function updateCareer(
  database: DatabaseClient,
  input: UpdateCareerInput,
) {
  const value = updateCareerSchema.parse(input);
  const result = await database
    .update(careers)
    .set({
      name: normalizeWhitespace(value.name),
      managerName: value.managerName || null,
      currencyCode: value.currencyCode,
      notes: value.notes,
      updatedAt: timestamp(),
    })
    .where(eq(careers.id, value.careerId));
  if (result.changes === 0) throw new NotFoundError('Career');
  return { careerId: value.careerId };
}

export async function archiveCareer(
  database: DatabaseClient,
  careerId: string,
) {
  const result = await database
    .update(careers)
    .set({ archivedAt: timestamp(), updatedAt: timestamp() })
    .where(eq(careers.id, careerId));
  if (result.changes === 0) throw new NotFoundError('Career');
  return { careerId };
}

export async function deleteCareer(
  database: DatabaseClient,
  careerId: string,
  confirmation: string,
) {
  const [career] = await database
    .select({ name: careers.name })
    .from(careers)
    .where(eq(careers.id, careerId))
    .limit(1);
  if (!career) throw new NotFoundError('Career');
  if (confirmation !== career.name) {
    throw new ConflictError('Type the career name exactly to delete it.');
  }
  await database.delete(careers).where(eq(careers.id, careerId));
  return { careerId };
}

export async function startNextSeason(
  database: DatabaseClient,
  input: StartNextSeasonInput,
) {
  const value = startNextSeasonSchema.parse(input);
  const seasonId = createId();
  const now = timestamp();

  database.transaction((tx) => {
    const previous = tx
      .select()
      .from(seasons)
      .where(
        and(
          eq(seasons.id, value.previousSeasonId),
          eq(seasons.careerId, value.careerId),
        ),
      )
      .limit(1)
      .get();
    if (!previous) throw new NotFoundError('Previous season');
    if (previous.status !== 'CURRENT') {
      throw new ConflictError('Only the current season can be rolled forward.');
    }

    const associations = tx
      .select()
      .from(seasonCompetitions)
      .where(eq(seasonCompetitions.seasonId, value.previousSeasonId))
      .all();

    tx.update(seasons)
      .set({ status: 'COMPLETED', updatedAt: now })
      .where(
        and(
          eq(seasons.careerId, value.careerId),
          eq(seasons.status, 'CURRENT'),
        ),
      )
      .run();

    tx.insert(seasons)
      .values({
        id: seasonId,
        careerId: value.careerId,
        label: value.label,
        startYear: value.startYear,
        endYear: value.endYear,
        startsOn: value.startsOn,
        endsOn: value.endsOn,
        status: 'CURRENT',
        openingTransferBudget: value.transferBudget,
        currentTransferBudget: value.transferBudget,
        createdAt: now,
        updatedAt: now,
      })
      .run();

    if (associations.length > 0) {
      tx.insert(seasonCompetitions)
        .values(
          associations.map((association) => ({
            id: createId(),
            careerId: value.careerId,
            seasonId,
            competitionId: association.competitionId,
            createdAt: now,
            updatedAt: now,
          })),
        )
        .run();
    }
  });

  return { careerId: value.careerId, seasonId };
}

export async function setCurrentSeason(
  database: DatabaseClient,
  input: SetCurrentSeasonInput,
) {
  const value = setCurrentSeasonSchema.parse(input);
  await assertSeason(database, value.careerId, value.seasonId);
  database.transaction((tx) => {
    tx.update(seasons)
      .set({ status: 'COMPLETED', updatedAt: timestamp() })
      .where(
        and(
          eq(seasons.careerId, value.careerId),
          eq(seasons.status, 'CURRENT'),
        ),
      )
      .run();
    const result = tx
      .update(seasons)
      .set({ status: 'CURRENT', updatedAt: timestamp() })
      .where(
        and(
          eq(seasons.careerId, value.careerId),
          eq(seasons.id, value.seasonId),
        ),
      )
      .run();
    if (result.changes === 0) throw new NotFoundError('Season');
  });
  return { careerId: value.careerId, seasonId: value.seasonId };
}

export async function updateSeasonBudget(
  database: DatabaseClient,
  careerId: string,
  seasonId: string,
  currentTransferBudget: number,
) {
  if (!Number.isInteger(currentTransferBudget) || currentTransferBudget < 0) {
    throw new ConflictError('Transfer budget must be a non-negative amount.');
  }
  const result = await database
    .update(seasons)
    .set({ currentTransferBudget, updatedAt: timestamp() })
    .where(and(eq(seasons.careerId, careerId), eq(seasons.id, seasonId)));
  if (result.changes === 0) throw new NotFoundError('Season');
  return { careerId, seasonId };
}
