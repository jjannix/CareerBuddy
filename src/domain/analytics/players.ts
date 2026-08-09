import { calculateTeamRecord, type RecordedMatch } from './team';

export interface RecordedAppearance {
  matchId: string;
  playerId: string;
  started: boolean;
  minutes: number | null;
  rating?: number | null;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  cleanSheet: boolean;
}

export function calculatePlayerSeasonStats(
  matches: readonly RecordedMatch[],
  appearances: readonly RecordedAppearance[],
) {
  const validMatches = new Set(matches.map((match) => match.id));
  const relevant = appearances.filter((appearance) =>
    validMatches.has(appearance.matchId),
  );
  const recordedMinutes = relevant.reduce(
    (sum, appearance) => sum + (appearance.minutes ?? 0),
    0,
  );
  const goals = relevant.reduce((sum, appearance) => sum + appearance.goals, 0);
  const assists = relevant.reduce(
    (sum, appearance) => sum + appearance.assists,
    0,
  );
  const ratings = relevant
    .map((appearance) => appearance.rating)
    .filter(
      (rating): rating is number => rating !== null && rating !== undefined,
    );

  return {
    appearances: relevant.length,
    starts: relevant.filter((appearance) => appearance.started).length,
    recordedMinutes,
    goals,
    assists,
    yellowCards: relevant.reduce(
      (sum, appearance) => sum + appearance.yellowCards,
      0,
    ),
    redCards: relevant.reduce(
      (sum, appearance) => sum + appearance.redCards,
      0,
    ),
    cleanSheets: relevant.filter((appearance) => appearance.cleanSheet).length,
    averageRating:
      ratings.length === 0
        ? null
        : ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length,
    ratingSampleSize: ratings.length,
    goalsPer90: recordedMinutes === 0 ? null : (goals * 90) / recordedMinutes,
    assistsPer90:
      recordedMinutes === 0 ? null : (assists * 90) / recordedMinutes,
  };
}

export function calculatePlayerStartingImpact(
  playerId: string,
  matches: readonly RecordedMatch[],
  appearances: readonly RecordedAppearance[],
) {
  const starts = new Set(
    appearances
      .filter(
        (appearance) => appearance.playerId === playerId && appearance.started,
      )
      .map((appearance) => appearance.matchId),
  );
  const matchesStarted = matches.filter((match) => starts.has(match.id));
  const otherMatches = matches.filter((match) => !starts.has(match.id));
  const startedRecord = calculateTeamRecord(matchesStarted);
  const otherRecord = calculateTeamRecord(otherMatches);

  return {
    started: startedRecord,
    otherRecordedMatches: otherRecord,
    ppgDifference:
      startedRecord.ppg === null || otherRecord.ppg === null
        ? null
        : startedRecord.ppg - otherRecord.ppg,
    caution:
      startedRecord.games < 5 || otherRecord.games < 5
        ? 'Small sample — descriptive only.'
        : null,
  };
}
