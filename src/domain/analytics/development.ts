import { elapsedWeeks } from '@/lib/dates';
import type { AttributeSet } from '@/domain/model/value-types';

export interface DevelopmentSnapshot extends AttributeSet {
  id: string;
  playerId: string;
  seasonId: string;
  recordedOn: string;
  createdAt: number;
  marketValue?: number | null;
}

export type AttributeKey = Exclude<keyof AttributeSet, 'overall'>;

const ATTRIBUTE_KEYS: AttributeKey[] = [
  'pace',
  'shooting',
  'passing',
  'dribbling',
  'defending',
  'physical',
];

function sortSnapshots(snapshots: readonly DevelopmentSnapshot[]) {
  return [...snapshots].sort(
    (left, right) =>
      left.recordedOn.localeCompare(right.recordedOn) ||
      left.createdAt - right.createdAt ||
      left.id.localeCompare(right.id),
  );
}

export function calculateSnapshotDeltas(
  fromSnapshot: DevelopmentSnapshot,
  toSnapshot: DevelopmentSnapshot,
) {
  return {
    overall: toSnapshot.overall - fromSnapshot.overall,
    attributes: Object.fromEntries(
      ATTRIBUTE_KEYS.map((key) => [
        key,
        fromSnapshot[key] === null || toSnapshot[key] === null
          ? null
          : toSnapshot[key] - fromSnapshot[key],
      ]),
    ) as Record<AttributeKey, number | null>,
    marketValue:
      fromSnapshot.marketValue === null ||
      fromSnapshot.marketValue === undefined ||
      toSnapshot.marketValue === null ||
      toSnapshot.marketValue === undefined
        ? null
        : toSnapshot.marketValue - fromSnapshot.marketValue,
  };
}

export interface SnapshotRange {
  from?: string;
  to?: string;
}

export function calculateDevelopmentTrend(
  snapshots: readonly DevelopmentSnapshot[],
  range: SnapshotRange = {},
) {
  const inRange = sortSnapshots(
    snapshots.filter(
      (snapshot) =>
        (!range.from || snapshot.recordedOn >= range.from) &&
        (!range.to || snapshot.recordedOn <= range.to),
    ),
  );
  const distinctDates = new Set(inRange.map((snapshot) => snapshot.recordedOn));
  if (inRange.length < 2 || distinctDates.size < 2) {
    return {
      sufficient: false as const,
      snapshots: inRange,
      caution: 'At least two distinct dated snapshots are required.',
    };
  }
  const fromSnapshot = inRange[0];
  const toSnapshot = inRange[inRange.length - 1];
  const weeks = elapsedWeeks(fromSnapshot.recordedOn, toSnapshot.recordedOn);
  if (weeks <= 0) {
    return {
      sufficient: false as const,
      snapshots: inRange,
      caution: 'The selected observations do not cover elapsed time.',
    };
  }

  const deltas = calculateSnapshotDeltas(fromSnapshot, toSnapshot);
  return {
    sufficient: true as const,
    snapshots: inRange,
    fromSnapshot,
    toSnapshot,
    coveredFrom: fromSnapshot.recordedOn,
    coveredTo: toSnapshot.recordedOn,
    elapsedWeeks: weeks,
    deltas,
    overallPerWeek: deltas.overall / weeks,
    caution: null,
  };
}

export interface PlayerReference {
  id: string;
  name: string;
}

export function selectMostImprovedPlayer(
  players: readonly PlayerReference[],
  snapshots: readonly DevelopmentSnapshot[],
  seasonId: string,
) {
  const candidates = players
    .map((player) => {
      const trend = calculateDevelopmentTrend(
        snapshots.filter(
          (snapshot) =>
            snapshot.playerId === player.id && snapshot.seasonId === seasonId,
        ),
      );
      return trend.sufficient
        ? {
            player,
            improvement: trend.deltas.overall,
            from: trend.fromSnapshot,
            to: trend.toSnapshot,
          }
        : null;
    })
    .filter((candidate): candidate is NonNullable<typeof candidate> =>
      Boolean(candidate),
    )
    .sort(
      (left, right) =>
        right.improvement - left.improvement ||
        left.player.name.localeCompare(right.player.name) ||
        left.player.id.localeCompare(right.player.id),
    );

  return candidates[0] ?? null;
}

function latestForSeason(
  playerId: string,
  snapshots: readonly DevelopmentSnapshot[],
  seasonId: string,
) {
  return (
    sortSnapshots(
      snapshots.filter(
        (snapshot) =>
          snapshot.playerId === playerId && snapshot.seasonId === seasonId,
      ),
    ).at(-1) ?? null
  );
}

export function comparePlayers(
  leftPlayer: PlayerReference,
  rightPlayer: PlayerReference,
  snapshots: readonly DevelopmentSnapshot[],
  seasonId: string,
) {
  const left = latestForSeason(leftPlayer.id, snapshots, seasonId);
  const right = latestForSeason(rightPlayer.id, snapshots, seasonId);
  return {
    left: { player: leftPlayer, snapshot: left },
    right: { player: rightPlayer, snapshot: right },
    snapshotDates: {
      left: left?.recordedOn ?? null,
      right: right?.recordedOn ?? null,
    },
    deltas:
      left && right
        ? {
            overall: left.overall - right.overall,
            attributes: Object.fromEntries(
              ATTRIBUTE_KEYS.map((key) => [
                key,
                left[key] === null || right[key] === null
                  ? null
                  : left[key] - right[key],
              ]),
            ) as Record<AttributeKey, number | null>,
          }
        : null,
  };
}
