import { and, eq, inArray } from 'drizzle-orm';
import { NotFoundError } from '@/domain/errors/domain-error';
import {
  normalizeFormation,
  normalizedName,
  normalizeWhitespace,
} from '@/lib/normalization';
import {
  createMatchSchema,
  deleteMatchSchema,
  updateMatchSchema,
  type CreateMatchInput,
  type DeleteMatchInput,
  type UpdateMatchInput,
} from '@/lib/validation';
import type { DatabaseClient } from '@/server/db/factory';
import {
  clubs,
  competitions,
  formations,
  matchAppearances,
  matches,
  players,
  seasonCompetitions,
  seasons,
} from '@/server/db/schema';
import { createId, timestamp, type Transaction } from './helpers';

type ParsedMatch = ReturnType<typeof createMatchSchema.parse>;

function resolveMatchReferences(
  tx: Transaction,
  value: ParsedMatch,
  now: number,
) {
  const season = tx
    .select()
    .from(seasons)
    .where(
      and(eq(seasons.careerId, value.careerId), eq(seasons.id, value.seasonId)),
    )
    .limit(1)
    .get();
  if (!season) throw new NotFoundError('Season');

  const playerIds = value.appearances.map((appearance) => appearance.playerId);
  const ownedPlayers = tx
    .select({ id: players.id })
    .from(players)
    .where(
      and(eq(players.careerId, value.careerId), inArray(players.id, playerIds)),
    )
    .all();
  if (ownedPlayers.length !== playerIds.length) {
    throw new NotFoundError('One or more lineup players');
  }

  const opponentName = normalizeWhitespace(value.opponentName);
  const opponentNormalized = normalizedName(opponentName);
  let opponent = tx
    .select()
    .from(clubs)
    .where(
      and(
        eq(clubs.careerId, value.careerId),
        eq(clubs.normalizedName, opponentNormalized),
      ),
    )
    .limit(1)
    .get();
  if (!opponent) {
    opponent = {
      id: createId(),
      careerId: value.careerId,
      name: opponentName,
      normalizedName: opponentNormalized,
      isManaged: false,
      createdAt: now,
      updatedAt: now,
    };
    tx.insert(clubs).values(opponent).run();
  }

  const formationLabel = normalizeFormation(value.formationLabel);
  let formation = tx
    .select()
    .from(formations)
    .where(
      and(
        eq(formations.careerId, value.careerId),
        eq(formations.normalizedLabel, formationLabel),
      ),
    )
    .limit(1)
    .get();
  if (!formation) {
    formation = {
      id: createId(),
      careerId: value.careerId,
      label: formationLabel,
      normalizedLabel: formationLabel,
      createdAt: now,
      updatedAt: now,
    };
    tx.insert(formations).values(formation).run();
  }

  const competitionName = normalizeWhitespace(value.competitionName);
  const competitionNormalized = normalizedName(competitionName);
  let competition = tx
    .select()
    .from(competitions)
    .where(
      and(
        eq(competitions.careerId, value.careerId),
        eq(competitions.normalizedName, competitionNormalized),
      ),
    )
    .limit(1)
    .get();
  if (!competition) {
    competition = {
      id: createId(),
      careerId: value.careerId,
      name: competitionName,
      normalizedName: competitionNormalized,
      type: value.competitionType,
      createdAt: now,
      updatedAt: now,
    };
    tx.insert(competitions).values(competition).run();
  }

  let seasonCompetition = tx
    .select()
    .from(seasonCompetitions)
    .where(
      and(
        eq(seasonCompetitions.seasonId, value.seasonId),
        eq(seasonCompetitions.competitionId, competition.id),
      ),
    )
    .limit(1)
    .get();
  if (!seasonCompetition) {
    seasonCompetition = {
      id: createId(),
      careerId: value.careerId,
      seasonId: value.seasonId,
      competitionId: competition.id,
      createdAt: now,
      updatedAt: now,
    };
    tx.insert(seasonCompetitions).values(seasonCompetition).run();
  }

  return { opponent, formation, seasonCompetition };
}

function appearanceRows(value: ParsedMatch, matchId: string, now: number) {
  return value.appearances.map((appearance) => ({
    id: createId(),
    careerId: value.careerId,
    matchId,
    playerId: appearance.playerId,
    started: appearance.started,
    minutes: appearance.minutes ?? null,
    positionCode: appearance.positionCode ?? null,
    rating: appearance.rating ?? null,
    goals: appearance.goals,
    assists: appearance.assists,
    yellowCards: appearance.yellowCards,
    redCards: appearance.redCards,
    cleanSheet: appearance.cleanSheet,
    injuryNote: appearance.injuryNote || null,
    createdAt: now,
    updatedAt: now,
  }));
}

function matchValues(
  value: ParsedMatch,
  references: ReturnType<typeof resolveMatchReferences>,
  now: number,
) {
  return {
    careerId: value.careerId,
    seasonId: value.seasonId,
    seasonCompetitionId: references.seasonCompetition.id,
    opponentClubId: references.opponent.id,
    playedOn: value.playedOn,
    venue: value.venue,
    goalsFor: value.goalsFor,
    goalsAgainst: value.goalsAgainst,
    formationId: references.formation.id,
    possession: value.possession ?? null,
    shots: value.shots ?? null,
    chances: value.chances ?? null,
    expectedGoals: value.expectedGoals ?? null,
    notes: value.notes,
    entrySource: value.entrySource,
    updatedAt: now,
  };
}

export async function createMatch(
  database: DatabaseClient,
  input: CreateMatchInput,
) {
  const value = createMatchSchema.parse(input);
  const matchId = createId();
  const now = timestamp();

  database.transaction((tx) => {
    const references = resolveMatchReferences(tx, value, now);
    tx.insert(matches)
      .values({
        id: matchId,
        ...matchValues(value, references, now),
        createdAt: now,
      })
      .run();
    tx.insert(matchAppearances)
      .values(appearanceRows(value, matchId, now))
      .run();
  });

  return { careerId: value.careerId, matchId };
}

export async function updateMatch(
  database: DatabaseClient,
  input: UpdateMatchInput,
) {
  const parsed = updateMatchSchema.parse(input);
  const { matchId, ...value } = parsed;
  const now = timestamp();

  database.transaction((tx) => {
    const existing = tx
      .select({ id: matches.id })
      .from(matches)
      .where(and(eq(matches.careerId, value.careerId), eq(matches.id, matchId)))
      .limit(1)
      .get();
    if (!existing) throw new NotFoundError('Match');

    const references = resolveMatchReferences(tx, value, now);
    tx.update(matches)
      .set(matchValues(value, references, now))
      .where(eq(matches.id, matchId))
      .run();
    tx.delete(matchAppearances)
      .where(eq(matchAppearances.matchId, matchId))
      .run();
    tx.insert(matchAppearances)
      .values(appearanceRows(value, matchId, now))
      .run();
  });

  return { careerId: value.careerId, matchId };
}

export async function deleteMatch(
  database: DatabaseClient,
  input: DeleteMatchInput,
) {
  const value = deleteMatchSchema.parse(input);
  const result = await database
    .delete(matches)
    .where(
      and(eq(matches.careerId, value.careerId), eq(matches.id, value.matchId)),
    );
  if (result.changes === 0) throw new NotFoundError('Match');
  return { careerId: value.careerId, matchId: value.matchId };
}
