import type { SquadRole } from '@/domain/model/enums';
import { POSITION_CODES } from '@/domain/model/enums';

export type LineupRole = SquadRole | 'HISTORICAL';

export interface LineupPlayerOption {
  id: string;
  name: string;
  position: string | null;
  overall: number | null;
  rosterStatus: string;
  squadRole: LineupRole;
}

const roleGroups = [
  { id: 'FIRST_TEAM', label: 'First team' },
  { id: 'ROTATION', label: 'Rotation' },
  { id: 'PROSPECT', label: 'Prospects' },
  { id: 'HISTORICAL', label: 'Former squad' },
] as const satisfies ReadonlyArray<{ id: LineupRole; label: string }>;

const positionGroups = [
  { id: 'goalkeepers', label: 'Goalkeepers', codes: ['GK'] },
  {
    id: 'defenders',
    label: 'Defenders',
    codes: ['RB', 'RWB', 'CB', 'LB', 'LWB'],
  },
  {
    id: 'midfielders',
    label: 'Midfielders',
    codes: ['CDM', 'CM', 'CAM', 'RM', 'LM'],
  },
  {
    id: 'attackers',
    label: 'Attackers',
    codes: ['RW', 'LW', 'CF', 'ST'],
  },
  { id: 'unassigned', label: 'Unassigned', codes: [] },
] as const;

const positionOrder = new Map(
  POSITION_CODES.map((position, index) => [position, index]),
);

function positionGroupId(position: string | null) {
  return (
    positionGroups.find((group) =>
      (group.codes as readonly string[]).includes(position ?? ''),
    )?.id ?? 'unassigned'
  );
}

function comparePlayers(left: LineupPlayerOption, right: LineupPlayerOption) {
  const leftPosition = positionOrder.get(
    left.position as (typeof POSITION_CODES)[number],
  );
  const rightPosition = positionOrder.get(
    right.position as (typeof POSITION_CODES)[number],
  );
  const positionDifference =
    (leftPosition ?? POSITION_CODES.length) -
    (rightPosition ?? POSITION_CODES.length);

  return (
    positionDifference ||
    left.name.localeCompare(right.name, 'en', { sensitivity: 'base' })
  );
}

export function groupLineupPlayers(players: LineupPlayerOption[]) {
  return roleGroups
    .map((role) => {
      const rolePlayers = players.filter(
        (player) => player.squadRole === role.id,
      );
      return {
        ...role,
        playerCount: rolePlayers.length,
        positionGroups: positionGroups
          .map((positionGroup) => ({
            id: positionGroup.id,
            label: positionGroup.label,
            players: rolePlayers
              .filter(
                (player) =>
                  positionGroupId(player.position) === positionGroup.id,
              )
              .toSorted(comparePlayers),
          }))
          .filter((positionGroup) => positionGroup.players.length > 0),
      };
    })
    .filter((role) => role.playerCount > 0);
}

export function flattenLineupGroups(
  groups: ReturnType<typeof groupLineupPlayers>,
) {
  return groups.flatMap((role) =>
    role.positionGroups.flatMap((positionGroup) => positionGroup.players),
  );
}
