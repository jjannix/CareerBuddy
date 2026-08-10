import { and, asc, desc, eq } from 'drizzle-orm';
import { NotFoundError } from '@/domain/errors/domain-error';
import { getDb } from '@/server/db/client';
import {
  clubs,
  competitions,
  formations,
  matchAppearances,
  matches,
  players,
  seasonCompetitions,
} from '@/server/db/schema';

const matchSelection = {
  id: matches.id,
  careerId: matches.careerId,
  seasonId: matches.seasonId,
  playedOn: matches.playedOn,
  venue: matches.venue,
  goalsFor: matches.goalsFor,
  goalsAgainst: matches.goalsAgainst,
  possession: matches.possession,
  shots: matches.shots,
  chances: matches.chances,
  expectedGoals: matches.expectedGoals,
  notes: matches.notes,
  createdAt: matches.createdAt,
  updatedAt: matches.updatedAt,
  opponentClubId: clubs.id,
  opponentName: clubs.name,
  formationId: formations.id,
  formationLabel: formations.label,
  seasonCompetitionId: seasonCompetitions.id,
  competitionId: competitions.id,
  competitionName: competitions.name,
  competitionType: competitions.type,
};

export async function listMatches(careerId: string, seasonId: string) {
  const db = getDb();
  return db
    .select(matchSelection)
    .from(matches)
    .innerJoin(clubs, eq(clubs.id, matches.opponentClubId))
    .innerJoin(formations, eq(formations.id, matches.formationId))
    .innerJoin(
      seasonCompetitions,
      eq(seasonCompetitions.id, matches.seasonCompetitionId),
    )
    .innerJoin(
      competitions,
      eq(competitions.id, seasonCompetitions.competitionId),
    )
    .where(and(eq(matches.careerId, careerId), eq(matches.seasonId, seasonId)))
    .orderBy(desc(matches.playedOn), desc(matches.createdAt));
}

export async function getMatchDetail(careerId: string, matchId: string) {
  const db = getDb();
  const [match] = await db
    .select(matchSelection)
    .from(matches)
    .innerJoin(clubs, eq(clubs.id, matches.opponentClubId))
    .innerJoin(formations, eq(formations.id, matches.formationId))
    .innerJoin(
      seasonCompetitions,
      eq(seasonCompetitions.id, matches.seasonCompetitionId),
    )
    .innerJoin(
      competitions,
      eq(competitions.id, seasonCompetitions.competitionId),
    )
    .where(and(eq(matches.careerId, careerId), eq(matches.id, matchId)))
    .limit(1);
  if (!match) throw new NotFoundError('Match');

  const appearances = await db
    .select({
      id: matchAppearances.id,
      playerId: players.id,
      playerName: players.name,
      started: matchAppearances.started,
      minutes: matchAppearances.minutes,
      positionCode: matchAppearances.positionCode,
      rating: matchAppearances.rating,
      goals: matchAppearances.goals,
      assists: matchAppearances.assists,
      yellowCards: matchAppearances.yellowCards,
      redCards: matchAppearances.redCards,
      cleanSheet: matchAppearances.cleanSheet,
      injuryNote: matchAppearances.injuryNote,
    })
    .from(matchAppearances)
    .innerJoin(players, eq(players.id, matchAppearances.playerId))
    .where(eq(matchAppearances.matchId, matchId))
    .orderBy(
      desc(matchAppearances.started),
      asc(matchAppearances.positionCode),
      asc(players.name),
    );

  return { match, appearances };
}

export async function getPreviousMatchTemplate(
  careerId: string,
  seasonId: string,
) {
  const db = getDb();
  const [previous] = await db
    .select({
      id: matches.id,
      formationLabel: formations.label,
      competitionName: competitions.name,
    })
    .from(matches)
    .innerJoin(formations, eq(formations.id, matches.formationId))
    .innerJoin(
      seasonCompetitions,
      eq(seasonCompetitions.id, matches.seasonCompetitionId),
    )
    .innerJoin(
      competitions,
      eq(competitions.id, seasonCompetitions.competitionId),
    )
    .where(and(eq(matches.careerId, careerId), eq(matches.seasonId, seasonId)))
    .orderBy(desc(matches.playedOn), desc(matches.createdAt))
    .limit(1);
  if (!previous) return null;

  const starters = await db
    .select({ playerId: matchAppearances.playerId })
    .from(matchAppearances)
    .where(
      and(
        eq(matchAppearances.matchId, previous.id),
        eq(matchAppearances.started, true),
      ),
    )
    .orderBy(asc(matchAppearances.createdAt));

  return {
    formationLabel: previous.formationLabel,
    competitionName: previous.competitionName,
    starterIds: starters.map((starter) => starter.playerId),
  };
}

export async function getMatchEntryOptions(careerId: string) {
  const db = getDb();
  const [clubOptions, competitionOptions, formationOptions] = await Promise.all(
    [
      db
        .select({ id: clubs.id, name: clubs.name })
        .from(clubs)
        .where(and(eq(clubs.careerId, careerId), eq(clubs.isManaged, false)))
        .orderBy(asc(clubs.name)),
      db
        .select({
          id: competitions.id,
          name: competitions.name,
          type: competitions.type,
        })
        .from(competitions)
        .where(eq(competitions.careerId, careerId))
        .orderBy(asc(competitions.name)),
      db
        .select({ id: formations.id, label: formations.label })
        .from(formations)
        .where(eq(formations.careerId, careerId))
        .orderBy(asc(formations.label)),
    ],
  );
  return {
    clubs: clubOptions,
    competitions: competitionOptions,
    formations: formationOptions,
  };
}
