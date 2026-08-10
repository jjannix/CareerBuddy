import { describe, expect, it } from 'vitest';
import {
  flattenLineupGroups,
  groupLineupPlayers,
  type LineupPlayerOption,
} from '@/features/matches/lineup-groups';

function player(
  id: string,
  name: string,
  squadRole: LineupPlayerOption['squadRole'],
  position: string | null,
): LineupPlayerOption {
  return {
    id,
    name,
    squadRole,
    position,
    overall: 75,
    rosterStatus: 'ACTIVE',
  };
}

describe('match lineup grouping', () => {
  it('groups roles and position units in a stable football order', () => {
    const groups = groupLineupPlayers([
      player('1', 'Striker', 'ROTATION', 'ST'),
      player('2', 'Midfielder', 'FIRST_TEAM', 'CM'),
      player('3', 'Keeper', 'FIRST_TEAM', 'GK'),
      player('4', 'Prospect', 'PROSPECT', 'CB'),
      player('5', 'Defender', 'FIRST_TEAM', 'LB'),
    ]);

    expect(groups.map((group) => group.id)).toEqual([
      'FIRST_TEAM',
      'ROTATION',
      'PROSPECT',
    ]);
    expect(groups[0]?.positionGroups.map((group) => group.id)).toEqual([
      'goalkeepers',
      'defenders',
      'midfielders',
    ]);
    expect(flattenLineupGroups(groups).map((item) => item.name)).toEqual([
      'Keeper',
      'Defender',
      'Midfielder',
      'Striker',
      'Prospect',
    ]);
  });

  it('sorts exact positions before player names within a unit', () => {
    const groups = groupLineupPlayers([
      player('1', 'Zulu Centre Back', 'FIRST_TEAM', 'CB'),
      player('2', 'Alpha Left Back', 'FIRST_TEAM', 'LB'),
      player('3', 'Beta Right Back', 'FIRST_TEAM', 'RB'),
      player('4', 'Alpha Centre Back', 'FIRST_TEAM', 'CB'),
      player('5', 'Unknown', 'FIRST_TEAM', null),
    ]);

    expect(flattenLineupGroups(groups).map((item) => item.name)).toEqual([
      'Beta Right Back',
      'Alpha Centre Back',
      'Zulu Centre Back',
      'Alpha Left Back',
      'Unknown',
    ]);
  });
});
