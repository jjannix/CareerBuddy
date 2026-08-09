import 'dotenv/config';
import { createDatabase } from '../src/server/db/factory';
import {
  careers,
  clubs,
  clubTenures,
  competitions,
  formations,
  matchAppearances,
  matches,
  playerPositions,
  players,
  playerSnapshots,
  recruitmentTargets,
  seasonCompetitions,
  seasons,
  transfers,
} from '../src/server/db/schema';
import { normalizedName, normalizeFormation } from '../src/lib/normalization';
import type { PositionCode } from '../src/domain/model/enums';

const connection = createDatabase();
const CAREER_ID = '00000000-0000-4000-8000-000000000001';
const CLUB_ID = '01000000-0000-4000-8000-000000000001';
const SEASON_ID = '02000000-0000-4000-8000-000000000001';
const BASE_TIME = Date.parse('2026-07-01T12:00:00Z');

function fixedId(group: string, number: number) {
  return `${group.padStart(8, '0')}-0000-4000-8000-${String(number).padStart(12, '0')}`;
}

function playerId(number: number) {
  return fixedId('10000000', number);
}

function observedAttributes(
  position: PositionCode,
  overall: number,
  observation: number,
  index: number,
) {
  if (position === 'GK') {
    return {
      pace: null,
      shooting: null,
      passing: null,
      dribbling: null,
      defending: null,
      physical: null,
      goalkeeperDiving: Math.min(99, overall + observation),
      goalkeeperHandling: Math.min(99, overall - 2 + observation),
      goalkeeperKicking: Math.min(99, overall - 3 + observation),
      goalkeeperReflexes: Math.min(99, overall + 1 + observation),
      goalkeeperSpeed: Math.min(99, overall - 8 + observation),
      goalkeeperPositioning: Math.min(99, overall + observation),
    };
  }

  return {
    pace: Math.min(99, 60 + (index % 20) + observation),
    shooting: Math.min(99, 55 + (index % 22) + observation),
    passing: Math.min(99, 58 + (index % 19) + observation),
    dribbling: Math.min(99, 57 + (index % 21) + observation),
    defending: Math.min(99, 52 + ((index * 2) % 28) + observation),
    physical: Math.min(99, 61 + (index % 18) + observation),
    goalkeeperDiving: null,
    goalkeeperHandling: null,
    goalkeeperKicking: null,
    goalkeeperReflexes: null,
    goalkeeperSpeed: null,
    goalkeeperPositioning: null,
  };
}

try {
  const existing = connection.sqlite
    .prepare('SELECT id FROM careers WHERE id = ?')
    .get(CAREER_ID);
  if (existing) {
    console.log('Development seed already exists; no changes made.');
    connection.sqlite.close();
    process.exit(0);
  }

  const squad = [
    ['Noah Mercer', 'GK', 75],
    ['Luca Vale', 'RB', 72],
    ['Hugo Flint', 'CB', 76],
    ['Anton Reyes', 'CB', 74],
    ['Milo Hart', 'LB', 71],
    ['Jonas North', 'CDM', 75],
    ['Eli Rowan', 'CM', 74],
    ['Kian Solberg', 'CAM', 77],
    ['Rafi Calder', 'RW', 76],
    ['Tomas Venn', 'ST', 78],
    ['Nico Arden', 'LW', 75],
    ['Owen Pike', 'ST', 70],
    ['Sami Holt', 'CM', 69],
    ['Felix Grove', 'CB', 70],
    ['Ivo March', 'GK', 68],
    ['Dario Wynn', 'RWB', 69],
    ['Bastien Cole', 'LWB', 68],
    ['Ruben Shaw', 'CDM', 72],
    ['Theo Marr', 'RM', 71],
    ['Ari Bell', 'LM', 70],
    ['Cian Frost', 'CF', 73],
    ['Leon Dune', 'CB', 73],
    ['Marek Iles', 'CM', 72],
    ['Enzo Rook', 'ST', 74],
  ] as const satisfies ReadonlyArray<readonly [string, PositionCode, number]>;

  const targetNames = [
    ['Silas Penn', 'GK', 73],
    ['Davi Moss', 'CB', 75],
    ['Remy Ash', 'CM', 76],
    ['Adem Lake', 'RW', 74],
    ['Jules Knox', 'ST', 77],
  ] as const satisfies ReadonlyArray<readonly [string, PositionCode, number]>;

  const opponentNames = [
    'Alder City',
    'Kingsport FC',
    'Redhaven',
    'Westmere Town',
    'Port Union',
    'Crescent Rovers',
    'Ironvale',
    'Stonebridge',
    'Riverside 04',
    'Eastborough',
  ];
  const opponentRows = opponentNames.map((name, index) => ({
    id: fixedId('01000000', index + 2),
    careerId: CAREER_ID,
    name,
    normalizedName: normalizedName(name),
    isManaged: false,
    createdAt: BASE_TIME + index,
    updatedAt: BASE_TIME + index,
  }));

  connection.db.transaction((tx) => {
    tx.insert(careers)
      .values({
        id: CAREER_ID,
        name: 'Northbridge Athletic \u2014 2026/27',
        managerName: 'Morgan Hale',
        currencyCode: 'EUR',
        notes: 'Fictional development seed. Safe to remove with the career.',
        archivedAt: null,
        createdAt: BASE_TIME,
        updatedAt: BASE_TIME,
      })
      .run();

    tx.insert(clubs)
      .values([
        {
          id: CLUB_ID,
          careerId: CAREER_ID,
          name: 'Northbridge Athletic',
          normalizedName: normalizedName('Northbridge Athletic'),
          isManaged: true,
          createdAt: BASE_TIME,
          updatedAt: BASE_TIME,
        },
        ...opponentRows,
      ])
      .run();

    tx.insert(seasons)
      .values({
        id: SEASON_ID,
        careerId: CAREER_ID,
        label: '2026/27',
        startYear: 2026,
        endYear: 2027,
        startsOn: '2026-07-01',
        endsOn: '2027-06-30',
        status: 'CURRENT',
        openingTransferBudget: 60_000_000_00,
        currentTransferBudget: 41_500_000_00,
        createdAt: BASE_TIME,
        updatedAt: BASE_TIME,
      })
      .run();

    const competitionRows = [
      {
        id: fixedId('03000000', 1),
        name: 'National League',
        type: 'LEAGUE' as const,
      },
      {
        id: fixedId('03000000', 2),
        name: 'Founders Cup',
        type: 'DOMESTIC_CUP' as const,
      },
    ].map((competition, index) => ({
      ...competition,
      careerId: CAREER_ID,
      normalizedName: normalizedName(competition.name),
      createdAt: BASE_TIME + index,
      updatedAt: BASE_TIME + index,
    }));
    tx.insert(competitions).values(competitionRows).run();

    const associationRows = competitionRows.map((competition, index) => ({
      id: fixedId('03100000', index + 1),
      careerId: CAREER_ID,
      seasonId: SEASON_ID,
      competitionId: competition.id,
      createdAt: BASE_TIME + index,
      updatedAt: BASE_TIME + index,
    }));
    tx.insert(seasonCompetitions).values(associationRows).run();

    const formationRows = ['4-2-3-1', '4-3-3', '3-4-2-1'].map(
      (label, index) => ({
        id: fixedId('04000000', index + 1),
        careerId: CAREER_ID,
        label,
        normalizedLabel: normalizeFormation(label),
        createdAt: BASE_TIME + index,
        updatedAt: BASE_TIME + index,
      }),
    );
    tx.insert(formations).values(formationRows).run();

    const allIdentityRows = [...squad, ...targetNames].map(([name], index) => ({
      id: playerId(index + 1),
      careerId: CAREER_ID,
      name,
      nationality: ['England', 'Spain', 'Germany', 'France'][index % 4],
      preferredFoot: index % 4 === 0 ? ('LEFT' as const) : ('RIGHT' as const),
      notes: null,
      archivedAt: null,
      createdAt: BASE_TIME + index,
      updatedAt: BASE_TIME + index,
    }));
    tx.insert(players).values(allIdentityRows).run();

    tx.insert(playerPositions)
      .values(
        [...squad, ...targetNames].map(([, position], index) => ({
          careerId: CAREER_ID,
          playerId: playerId(index + 1),
          positionCode: position,
          sortOrder: 0,
        })),
      )
      .run();

    tx.insert(clubTenures)
      .values(
        squad.map(([, , overall], index) => {
          const sold = index < 2;
          return {
            id: fixedId('11000000', index + 1),
            careerId: CAREER_ID,
            playerId: playerId(index + 1),
            clubId: CLUB_ID,
            joinedOn: '2026-07-01',
            leftOn: sold ? '2027-01-15' : null,
            joinedSeasonId: SEASON_ID,
            leftSeasonId: sold ? SEASON_ID : null,
            previousClubId: null,
            acquisitionType:
              index >= 21 ? ('PERMANENT' as const) : ('EXISTING' as const),
            acquisitionFee: index >= 21 ? (overall - 60) * 1_000_000_00 : 0,
            squadRole:
              overall >= 75
                ? ('FIRST_TEAM' as const)
                : overall >= 71
                  ? ('ROTATION' as const)
                  : ('PROSPECT' as const),
            rosterStatus: sold ? ('SOLD' as const) : ('ACTIVE' as const),
            createdAt: BASE_TIME + index,
            updatedAt: BASE_TIME + index,
          };
        }),
      )
      .run();

    const snapshotRows: Array<typeof playerSnapshots.$inferInsert> = [];
    squad.forEach(([, position, overall], index) => {
      const count = index < 6 ? 3 : 1;
      for (let observation = 0; observation < count; observation += 1) {
        snapshotRows.push({
          id: fixedId('12000000', index * 10 + observation + 1),
          careerId: CAREER_ID,
          playerId: playerId(index + 1),
          seasonId: SEASON_ID,
          recordedOn: ['2026-07-05', '2026-11-10', '2027-03-20'][observation],
          overall: overall + observation,
          ...observedAttributes(position, overall, observation, index),
          recordedAge: 19 + (index % 12),
          marketValue: (overall - 55 + observation * 2) * 1_000_000_00,
          entrySource: 'MANUAL',
          createdAt: BASE_TIME + index * 10 + observation,
          updatedAt: BASE_TIME + index * 10 + observation,
        });
      }
    });
    targetNames.forEach(([, position, overall], index) => {
      snapshotRows.push({
        id: fixedId('12000000', 300 + index),
        careerId: CAREER_ID,
        playerId: playerId(25 + index),
        seasonId: SEASON_ID,
        recordedOn: '2027-02-01',
        overall,
        ...observedAttributes(position, overall, 0, index),
        recordedAge: 20 + index,
        marketValue: (overall - 58) * 1_200_000_00,
        entrySource: 'MANUAL',
        createdAt: BASE_TIME + 300 + index,
        updatedAt: BASE_TIME + 300 + index,
      });
    });
    tx.insert(playerSnapshots).values(snapshotRows).run();

    const scorelines = [
      [2, 0],
      [1, 1],
      [0, 1],
      [3, 1],
      [2, 2],
      [1, 0],
      [0, 0],
      [2, 1],
      [1, 2],
      [4, 1],
      [2, 0],
      [1, 1],
    ] as const;
    const matchRows: Array<typeof matches.$inferInsert> = [];
    const appearanceRows: Array<typeof matchAppearances.$inferInsert> = [];
    scorelines.forEach(([goalsFor, goalsAgainst], matchIndex) => {
      const matchId = fixedId('13000000', matchIndex + 1);
      matchRows.push({
        id: matchId,
        careerId: CAREER_ID,
        seasonId: SEASON_ID,
        seasonCompetitionId:
          matchIndex === 4 || matchIndex === 9
            ? associationRows[1].id
            : associationRows[0].id,
        opponentClubId: opponentRows[matchIndex % opponentRows.length].id,
        playedOn: new Date(
          Date.UTC(
            2026,
            7 + Math.floor(matchIndex / 3),
            3 + (matchIndex % 3) * 7,
          ),
        )
          .toISOString()
          .slice(0, 10),
        venue: matchIndex % 2 === 0 ? 'HOME' : 'AWAY',
        goalsFor,
        goalsAgainst,
        formationId: formationRows[matchIndex % formationRows.length].id,
        possession: 46 + (matchIndex % 8),
        shots: 7 + matchIndex,
        chances: 3 + (matchIndex % 6),
        expectedGoals: 0.7 + goalsFor * 0.55,
        notes: matchIndex === 3 ? 'Strong second-half response.' : null,
        entrySource: 'MANUAL',
        createdAt: BASE_TIME + 1_000 + matchIndex,
        updatedAt: BASE_TIME + 1_000 + matchIndex,
      });

      let attributed = 0;
      for (let starter = 1; starter <= 11; starter += 1) {
        let goals = 0;
        if (starter === 10) {
          goals = Math.min(goalsFor, 1);
          attributed += goals;
        } else if (starter === 9 && attributed < goalsFor) {
          goals = goalsFor - attributed;
          attributed += goals;
        }
        appearanceRows.push({
          id: fixedId('14000000', matchIndex * 20 + starter),
          careerId: CAREER_ID,
          matchId,
          playerId: playerId(starter),
          started: true,
          minutes: 90,
          positionCode: squad[starter - 1][1],
          rating:
            6.2 +
            (goalsFor > goalsAgainst
              ? 0.8
              : goalsFor === goalsAgainst
                ? 0.3
                : 0) +
            goals * 0.6,
          goals,
          assists: goals > 0 ? Math.max(0, goals - 1) : 0,
          yellowCards: starter === 6 && matchIndex % 4 === 0 ? 1 : 0,
          redCards: 0,
          cleanSheet: goalsAgainst === 0 && starter <= 5,
          injuryNote: null,
          createdAt: BASE_TIME + 2_000 + matchIndex * 20 + starter,
          updatedAt: BASE_TIME + 2_000 + matchIndex * 20 + starter,
        });
      }
      if (matchIndex % 2 === 0) {
        appearanceRows.push({
          id: fixedId('14000000', matchIndex * 20 + 12),
          careerId: CAREER_ID,
          matchId,
          playerId: playerId(12),
          started: false,
          minutes: 24,
          positionCode: 'ST',
          rating: 6.5,
          goals: 0,
          assists: 0,
          yellowCards: 0,
          redCards: 0,
          cleanSheet: false,
          injuryNote: null,
          createdAt: BASE_TIME + 2_000 + matchIndex * 20 + 12,
          updatedAt: BASE_TIME + 2_000 + matchIndex * 20 + 12,
        });
      }
    });
    tx.insert(matches).values(matchRows).run();
    tx.insert(matchAppearances).values(appearanceRows).run();

    const transferRows: Array<typeof transfers.$inferInsert> = [
      ...[22, 23, 24].map((number, index) => ({
        id: fixedId('15000000', index + 1),
        careerId: CAREER_ID,
        playerId: playerId(number),
        seasonId: SEASON_ID,
        transferredOn: `2026-07-${String(12 + index).padStart(2, '0')}`,
        direction: 'IN' as const,
        type: 'PERMANENT' as const,
        counterpartyClubId: opponentRows[index].id,
        fee: (12 + index * 3) * 1_000_000_00,
        addOns: 1_000_000_00,
        notes: null,
        entrySource: 'MANUAL' as const,
        createdAt: BASE_TIME + 3_000 + index,
        updatedAt: BASE_TIME + 3_000 + index,
      })),
      ...[1, 2].map((number, index) => ({
        id: fixedId('15000000', 4 + index),
        careerId: CAREER_ID,
        playerId: playerId(number),
        seasonId: SEASON_ID,
        transferredOn: `2027-01-${String(15 + index).padStart(2, '0')}`,
        direction: 'OUT' as const,
        type: 'PERMANENT' as const,
        counterpartyClubId: opponentRows[5 + index].id,
        fee: (9 + index * 2) * 1_000_000_00,
        addOns: 0,
        notes: null,
        entrySource: 'MANUAL' as const,
        createdAt: BASE_TIME + 3_010 + index,
        updatedAt: BASE_TIME + 3_010 + index,
      })),
    ];
    tx.insert(transfers).values(transferRows).run();

    tx.insert(recruitmentTargets)
      .values(
        targetNames.map(([, , overall], index) => ({
          id: fixedId('16000000', index + 1),
          careerId: CAREER_ID,
          playerId: playerId(25 + index),
          currentClubId: opponentRows[(index + 2) % opponentRows.length].id,
          priority:
            index < 2
              ? ('HIGH' as const)
              : index < 4
                ? ('MEDIUM' as const)
                : ('LOW' as const),
          scoutingStatus:
            index === 0 ? ('NEGOTIATING' as const) : ('SCOUTING' as const),
          targetSeasonId: SEASON_ID,
          estimatedFeeLow: (overall - 62) * 1_000_000_00,
          estimatedFeeHigh: (overall - 58) * 1_000_000_00,
          estimatedWeeklyWage: (25_000 + index * 6_000) * 100,
          contractExpiresOn: null,
          contractExpiryPrecision: 'UNKNOWN' as const,
          notes: index === 0 ? 'Monitor before the summer window.' : null,
          signedTransferId: null,
          createdAt: BASE_TIME + 4_000 + index,
          updatedAt: BASE_TIME + 4_000 + index,
        })),
      )
      .run();
  });

  console.log('Seeded Northbridge Athletic \u2014 2026/27.');
  console.log(
    '24 squad players, 12 matches, 5 transfers, and 5 targets created.',
  );
} finally {
  connection.sqlite.close();
}
