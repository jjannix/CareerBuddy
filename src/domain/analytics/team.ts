import type { Venue } from '@/domain/model/enums';
import type { InsightCaution, SampledMetric } from '@/domain/model/value-types';

export interface RecordedMatch {
  id: string;
  playedOn: string;
  createdAt: number;
  goalsFor: number;
  goalsAgainst: number;
  venue: Venue;
  formationId?: string | null;
  possession?: number | null;
  shots?: number | null;
  chances?: number | null;
  expectedGoals?: number | null;
}

export interface TeamRecord {
  games: number;
  wins: number;
  draws: number;
  losses: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  ppg: number | null;
}

export function resultCode(match: RecordedMatch) {
  if (match.goalsFor > match.goalsAgainst) return 'W' as const;
  if (match.goalsFor < match.goalsAgainst) return 'L' as const;
  return 'D' as const;
}

export function calculateTeamRecord(
  matches: readonly RecordedMatch[],
): TeamRecord {
  let wins = 0;
  let draws = 0;
  let losses = 0;
  let goalsFor = 0;
  let goalsAgainst = 0;

  for (const match of matches) {
    const result = resultCode(match);
    if (result === 'W') wins += 1;
    if (result === 'D') draws += 1;
    if (result === 'L') losses += 1;
    goalsFor += match.goalsFor;
    goalsAgainst += match.goalsAgainst;
  }

  const games = matches.length;
  const points = wins * 3 + draws;
  return {
    games,
    wins,
    draws,
    losses,
    points,
    goalsFor,
    goalsAgainst,
    goalDifference: goalsFor - goalsAgainst,
    ppg: games === 0 ? null : points / games,
  };
}

export function calculateRecentForm(
  matches: readonly RecordedMatch[],
  limit = 5,
) {
  if (limit <= 0) return [];
  return [...matches]
    .sort(
      (left, right) =>
        right.playedOn.localeCompare(left.playedOn) ||
        right.createdAt - left.createdAt ||
        right.id.localeCompare(left.id),
    )
    .slice(0, limit)
    .map((match) => ({ ...match, result: resultCode(match) }));
}

export function calculateVenuePerformance(matches: readonly RecordedMatch[]) {
  return {
    home: calculateTeamRecord(
      matches.filter((match) => match.venue === 'HOME'),
    ),
    away: calculateTeamRecord(
      matches.filter((match) => match.venue === 'AWAY'),
    ),
  };
}

export interface FormationReference {
  id: string;
  label: string;
}

export function calculateFormationPerformance(
  matches: readonly RecordedMatch[],
  formations: readonly FormationReference[],
) {
  const labels = new Map(
    formations.map((formation) => [formation.id, formation.label]),
  );
  const groups = new Map<string, RecordedMatch[]>();

  for (const match of matches) {
    if (!match.formationId) continue;
    const group = groups.get(match.formationId) ?? [];
    group.push(match);
    groups.set(match.formationId, group);
  }

  return [...groups.entries()]
    .map(([formationId, group]) => ({
      formationId,
      label: labels.get(formationId) ?? 'Unknown formation',
      ...calculateTeamRecord(group),
      caution: group.length < 5 ? 'Small sample — descriptive only.' : null,
    }))
    .sort(
      (left, right) =>
        right.games - left.games || left.label.localeCompare(right.label),
    );
}

type NumericMetric = 'possession' | 'shots' | 'chances' | 'expectedGoals';

export function calculateRecordedAverage(
  matches: readonly RecordedMatch[],
  metric: NumericMetric,
): SampledMetric {
  const values = matches
    .map((match) => match[metric])
    .filter((value): value is number => value !== null && value !== undefined);
  return {
    value:
      values.length === 0
        ? null
        : values.reduce((sum, value) => sum + value, 0) / values.length,
    sampleSize: values.length,
  };
}

export function sampleCaution(...sampleSizes: number[]): InsightCaution {
  return {
    caution: sampleSizes.some((size) => size < 5)
      ? 'Small sample — descriptive only.'
      : null,
  };
}
