import { and, asc, desc, eq, isNotNull, isNull } from 'drizzle-orm';
import { NotFoundError } from '@/domain/errors/domain-error';
import { getDb } from '@/server/db/client';
import { careers, clubs, seasons } from '@/server/db/schema';

export async function listCareers() {
  const db = getDb();
  return db
    .select({
      id: careers.id,
      name: careers.name,
      managerName: careers.managerName,
      currencyCode: careers.currencyCode,
      managedClubName: clubs.name,
      currentSeasonId: seasons.id,
      currentSeasonLabel: seasons.label,
      updatedAt: careers.updatedAt,
    })
    .from(careers)
    .innerJoin(
      clubs,
      and(eq(clubs.careerId, careers.id), eq(clubs.isManaged, true)),
    )
    .innerJoin(
      seasons,
      and(eq(seasons.careerId, careers.id), eq(seasons.status, 'CURRENT')),
    )
    .where(isNull(careers.archivedAt))
    .orderBy(desc(careers.updatedAt));
}

export async function listArchivedCareers() {
  const db = getDb();
  return db
    .select({
      id: careers.id,
      name: careers.name,
      archivedAt: careers.archivedAt,
    })
    .from(careers)
    .where(isNotNull(careers.archivedAt))
    .orderBy(desc(careers.archivedAt));
}

export async function getCareerContext(
  careerId: string,
  requestedSeasonId?: string | null,
) {
  const db = getDb();
  const [career] = await db
    .select({
      id: careers.id,
      name: careers.name,
      managerName: careers.managerName,
      currencyCode: careers.currencyCode,
      notes: careers.notes,
      managedClubId: clubs.id,
      managedClubName: clubs.name,
    })
    .from(careers)
    .innerJoin(
      clubs,
      and(eq(clubs.careerId, careers.id), eq(clubs.isManaged, true)),
    )
    .where(and(eq(careers.id, careerId), isNull(careers.archivedAt)))
    .limit(1);
  if (!career) throw new NotFoundError('Career');

  const careerSeasons = await db
    .select()
    .from(seasons)
    .where(eq(seasons.careerId, careerId))
    .orderBy(desc(seasons.startYear), desc(seasons.createdAt));

  const selectedSeason = requestedSeasonId
    ? careerSeasons.find((season) => season.id === requestedSeasonId)
    : careerSeasons.find((season) => season.status === 'CURRENT');
  if (!selectedSeason) throw new NotFoundError('Season');

  return {
    career,
    seasons: careerSeasons,
    selectedSeason,
    currentSeason:
      careerSeasons.find((season) => season.status === 'CURRENT') ??
      selectedSeason,
  };
}

export async function getSeasonOptions(careerId: string) {
  const db = getDb();
  return db
    .select({
      id: seasons.id,
      label: seasons.label,
      status: seasons.status,
      startYear: seasons.startYear,
      endYear: seasons.endYear,
      startsOn: seasons.startsOn,
      endsOn: seasons.endsOn,
      openingTransferBudget: seasons.openingTransferBudget,
      currentTransferBudget: seasons.currentTransferBudget,
    })
    .from(seasons)
    .where(eq(seasons.careerId, careerId))
    .orderBy(asc(seasons.startYear));
}
