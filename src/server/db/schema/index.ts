import { relations, sql } from 'drizzle-orm';
import {
  check,
  foreignKey,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

const timestamps = {
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
};

export const careers = sqliteTable(
  'careers',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    managerName: text('manager_name'),
    currencyCode: text('currency_code').notNull(),
    notes: text('notes'),
    archivedAt: integer('archived_at'),
    ...timestamps,
  },
  (table) => [
    check(
      'careers_currency_code_check',
      sql`length(${table.currencyCode}) = 3`,
    ),
  ],
);

export const clubs = sqliteTable(
  'clubs',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    normalizedName: text('normalized_name').notNull(),
    isManaged: integer('is_managed', { mode: 'boolean' })
      .notNull()
      .default(false),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('clubs_career_id_id_uq').on(table.careerId, table.id),
    uniqueIndex('clubs_career_name_uq').on(
      table.careerId,
      table.normalizedName,
    ),
    uniqueIndex('clubs_one_managed_per_career_uq')
      .on(table.careerId)
      .where(sql`${table.isManaged} = 1`),
  ],
);

export const seasons = sqliteTable(
  'seasons',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    startYear: integer('start_year').notNull(),
    endYear: integer('end_year').notNull(),
    startsOn: text('starts_on'),
    endsOn: text('ends_on'),
    status: text('status', { enum: ['CURRENT', 'COMPLETED'] }).notNull(),
    openingTransferBudget: integer('opening_transfer_budget')
      .notNull()
      .default(0),
    currentTransferBudget: integer('current_transfer_budget')
      .notNull()
      .default(0),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('seasons_career_id_id_uq').on(table.careerId, table.id),
    uniqueIndex('seasons_career_label_uq').on(table.careerId, table.label),
    uniqueIndex('seasons_one_current_per_career_uq')
      .on(table.careerId)
      .where(sql`${table.status} = 'CURRENT'`),
    check('seasons_years_check', sql`${table.endYear} >= ${table.startYear}`),
    check(
      'seasons_budget_check',
      sql`${table.openingTransferBudget} >= 0 AND ${table.currentTransferBudget} >= 0`,
    ),
  ],
);

export const competitions = sqliteTable(
  'competitions',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    normalizedName: text('normalized_name').notNull(),
    type: text('type', {
      enum: ['LEAGUE', 'DOMESTIC_CUP', 'CONTINENTAL', 'OTHER'],
    })
      .notNull()
      .default('LEAGUE'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('competitions_career_id_id_uq').on(table.careerId, table.id),
    uniqueIndex('competitions_career_name_uq').on(
      table.careerId,
      table.normalizedName,
    ),
  ],
);

export const seasonCompetitions = sqliteTable(
  'season_competitions',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id, { onDelete: 'cascade' }),
    seasonId: text('season_id').notNull(),
    competitionId: text('competition_id').notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('season_competitions_career_id_id_uq').on(
      table.careerId,
      table.id,
    ),
    uniqueIndex('season_competitions_season_competition_uq').on(
      table.seasonId,
      table.competitionId,
    ),
    foreignKey({
      columns: [table.careerId, table.seasonId],
      foreignColumns: [seasons.careerId, seasons.id],
      name: 'season_competitions_season_fk',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.careerId, table.competitionId],
      foreignColumns: [competitions.careerId, competitions.id],
      name: 'season_competitions_competition_fk',
    }).onDelete('cascade'),
  ],
);

export const formations = sqliteTable(
  'formations',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    normalizedLabel: text('normalized_label').notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('formations_career_id_id_uq').on(table.careerId, table.id),
    uniqueIndex('formations_career_label_uq').on(
      table.careerId,
      table.normalizedLabel,
    ),
  ],
);

export const players = sqliteTable(
  'players',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    nationality: text('nationality'),
    preferredFoot: text('preferred_foot', { enum: ['LEFT', 'RIGHT'] }),
    notes: text('notes'),
    archivedAt: integer('archived_at'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('players_career_id_id_uq').on(table.careerId, table.id),
    index('players_career_name_idx').on(table.careerId, table.name),
  ],
);

export const playerPositions = sqliteTable(
  'player_positions',
  {
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id, { onDelete: 'cascade' }),
    playerId: text('player_id').notNull(),
    positionCode: text('position_code').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [
    primaryKey({
      columns: [table.playerId, table.positionCode],
      name: 'player_positions_pk',
    }),
    uniqueIndex('player_positions_player_order_uq').on(
      table.playerId,
      table.sortOrder,
    ),
    foreignKey({
      columns: [table.careerId, table.playerId],
      foreignColumns: [players.careerId, players.id],
      name: 'player_positions_player_fk',
    }).onDelete('cascade'),
    check('player_positions_order_check', sql`${table.sortOrder} >= 0`),
  ],
);

export const clubTenures = sqliteTable(
  'club_tenures',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id, { onDelete: 'cascade' }),
    playerId: text('player_id').notNull(),
    clubId: text('club_id').notNull(),
    joinedOn: text('joined_on'),
    leftOn: text('left_on'),
    joinedSeasonId: text('joined_season_id').notNull(),
    leftSeasonId: text('left_season_id'),
    previousClubId: text('previous_club_id'),
    acquisitionType: text('acquisition_type', {
      enum: ['ACADEMY', 'PERMANENT', 'FREE', 'LOAN', 'EXISTING'],
    })
      .notNull()
      .default('EXISTING'),
    acquisitionFee: integer('acquisition_fee').notNull().default(0),
    squadRole: text('squad_role', {
      enum: ['FIRST_TEAM', 'ROTATION', 'PROSPECT'],
    }).notNull(),
    rosterStatus: text('roster_status', {
      enum: [
        'ACTIVE',
        'LOANED_OUT',
        'TRANSFER_LISTED',
        'LEAVING',
        'SOLD',
        'RETIRED',
        'RELEASED',
      ],
    }).notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('club_tenures_career_id_id_uq').on(table.careerId, table.id),
    index('club_tenures_open_idx').on(
      table.careerId,
      table.clubId,
      table.leftOn,
    ),
    index('club_tenures_player_history_idx').on(
      table.careerId,
      table.playerId,
      table.createdAt,
    ),
    foreignKey({
      columns: [table.careerId, table.playerId],
      foreignColumns: [players.careerId, players.id],
      name: 'club_tenures_player_fk',
    }).onDelete('restrict'),
    foreignKey({
      columns: [table.careerId, table.clubId],
      foreignColumns: [clubs.careerId, clubs.id],
      name: 'club_tenures_club_fk',
    }).onDelete('restrict'),
    foreignKey({
      columns: [table.careerId, table.joinedSeasonId],
      foreignColumns: [seasons.careerId, seasons.id],
      name: 'club_tenures_joined_season_fk',
    }).onDelete('restrict'),
    foreignKey({
      columns: [table.careerId, table.leftSeasonId],
      foreignColumns: [seasons.careerId, seasons.id],
      name: 'club_tenures_left_season_fk',
    }),
    foreignKey({
      columns: [table.careerId, table.previousClubId],
      foreignColumns: [clubs.careerId, clubs.id],
      name: 'club_tenures_previous_club_fk',
    }),
    check('club_tenures_fee_check', sql`${table.acquisitionFee} >= 0`),
  ],
);

export const playerContracts = sqliteTable(
  'player_contracts',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id, { onDelete: 'cascade' }),
    playerId: text('player_id').notNull(),
    tenureId: text('tenure_id').notNull(),
    startsOn: text('starts_on'),
    expiresOn: text('expires_on'),
    expiryPrecision: text('expiry_precision', {
      enum: ['EXACT', 'MONTH', 'SEASON', 'UNKNOWN'],
    })
      .notNull()
      .default('UNKNOWN'),
    weeklyWage: integer('weekly_wage'),
    status: text('status', {
      enum: ['ACTIVE', 'EXPIRED', 'TERMINATED'],
    })
      .notNull()
      .default('ACTIVE'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('player_contracts_career_id_id_uq').on(
      table.careerId,
      table.id,
    ),
    index('player_contracts_player_history_idx').on(
      table.careerId,
      table.playerId,
      table.createdAt,
    ),
    foreignKey({
      columns: [table.careerId, table.playerId],
      foreignColumns: [players.careerId, players.id],
      name: 'player_contracts_player_fk',
    }).onDelete('restrict'),
    foreignKey({
      columns: [table.careerId, table.tenureId],
      foreignColumns: [clubTenures.careerId, clubTenures.id],
      name: 'player_contracts_tenure_fk',
    }).onDelete('cascade'),
    check(
      'player_contracts_wage_check',
      sql`${table.weeklyWage} IS NULL OR ${table.weeklyWage} >= 0`,
    ),
  ],
);

export const playerSnapshots = sqliteTable(
  'player_snapshots',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id, { onDelete: 'cascade' }),
    playerId: text('player_id').notNull(),
    seasonId: text('season_id').notNull(),
    recordedOn: text('recorded_on').notNull(),
    overall: integer('overall').notNull(),
    pace: integer('pace'),
    shooting: integer('shooting'),
    passing: integer('passing'),
    dribbling: integer('dribbling'),
    defending: integer('defending'),
    physical: integer('physical'),
    goalkeeperDiving: integer('goalkeeper_diving'),
    goalkeeperHandling: integer('goalkeeper_handling'),
    goalkeeperKicking: integer('goalkeeper_kicking'),
    goalkeeperReflexes: integer('goalkeeper_reflexes'),
    goalkeeperSpeed: integer('goalkeeper_speed'),
    goalkeeperPositioning: integer('goalkeeper_positioning'),
    recordedAge: integer('recorded_age'),
    marketValue: integer('market_value'),
    entrySource: text('entry_source', { enum: ['MANUAL', 'IMPORT'] })
      .notNull()
      .default('MANUAL'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('player_snapshots_career_id_id_uq').on(
      table.careerId,
      table.id,
    ),
    index('player_snapshots_latest_idx').on(
      table.playerId,
      table.recordedOn,
      table.createdAt,
    ),
    index('player_snapshots_season_date_idx').on(
      table.careerId,
      table.seasonId,
      table.recordedOn,
    ),
    foreignKey({
      columns: [table.careerId, table.playerId],
      foreignColumns: [players.careerId, players.id],
      name: 'player_snapshots_player_fk',
    }).onDelete('restrict'),
    foreignKey({
      columns: [table.careerId, table.seasonId],
      foreignColumns: [seasons.careerId, seasons.id],
      name: 'player_snapshots_season_fk',
    }).onDelete('restrict'),
    check(
      'player_snapshots_overall_check',
      sql`${table.overall} BETWEEN 1 AND 99`,
    ),
    check(
      'player_snapshots_attributes_check',
      sql`(${table.pace} IS NULL OR ${table.pace} BETWEEN 1 AND 99)
        AND (${table.shooting} IS NULL OR ${table.shooting} BETWEEN 1 AND 99)
        AND (${table.passing} IS NULL OR ${table.passing} BETWEEN 1 AND 99)
        AND (${table.dribbling} IS NULL OR ${table.dribbling} BETWEEN 1 AND 99)
        AND (${table.defending} IS NULL OR ${table.defending} BETWEEN 1 AND 99)
        AND (${table.physical} IS NULL OR ${table.physical} BETWEEN 1 AND 99)
        AND (${table.goalkeeperDiving} IS NULL OR ${table.goalkeeperDiving} BETWEEN 1 AND 99)
        AND (${table.goalkeeperHandling} IS NULL OR ${table.goalkeeperHandling} BETWEEN 1 AND 99)
        AND (${table.goalkeeperKicking} IS NULL OR ${table.goalkeeperKicking} BETWEEN 1 AND 99)
        AND (${table.goalkeeperReflexes} IS NULL OR ${table.goalkeeperReflexes} BETWEEN 1 AND 99)
        AND (${table.goalkeeperSpeed} IS NULL OR ${table.goalkeeperSpeed} BETWEEN 1 AND 99)
        AND (${table.goalkeeperPositioning} IS NULL OR ${table.goalkeeperPositioning} BETWEEN 1 AND 99)`,
    ),
    check(
      'player_snapshots_age_check',
      sql`${table.recordedAge} IS NULL OR ${table.recordedAge} >= 0`,
    ),
    check(
      'player_snapshots_value_check',
      sql`${table.marketValue} IS NULL OR ${table.marketValue} >= 0`,
    ),
  ],
);

export const matches = sqliteTable(
  'matches',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id, { onDelete: 'cascade' }),
    seasonId: text('season_id').notNull(),
    seasonCompetitionId: text('season_competition_id').notNull(),
    opponentClubId: text('opponent_club_id').notNull(),
    playedOn: text('played_on').notNull(),
    venue: text('venue', { enum: ['HOME', 'AWAY', 'NEUTRAL'] }).notNull(),
    goalsFor: integer('goals_for').notNull(),
    goalsAgainst: integer('goals_against').notNull(),
    formationId: text('formation_id').notNull(),
    possession: real('possession'),
    shots: integer('shots'),
    chances: integer('chances'),
    expectedGoals: real('expected_goals'),
    notes: text('notes'),
    entrySource: text('entry_source', { enum: ['MANUAL', 'IMPORT'] })
      .notNull()
      .default('MANUAL'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('matches_career_id_id_uq').on(table.careerId, table.id),
    index('matches_season_date_idx').on(table.seasonId, table.playedOn),
    foreignKey({
      columns: [table.careerId, table.seasonId],
      foreignColumns: [seasons.careerId, seasons.id],
      name: 'matches_season_fk',
    }).onDelete('restrict'),
    foreignKey({
      columns: [table.careerId, table.seasonCompetitionId],
      foreignColumns: [seasonCompetitions.careerId, seasonCompetitions.id],
      name: 'matches_season_competition_fk',
    }).onDelete('restrict'),
    foreignKey({
      columns: [table.careerId, table.opponentClubId],
      foreignColumns: [clubs.careerId, clubs.id],
      name: 'matches_opponent_fk',
    }).onDelete('restrict'),
    foreignKey({
      columns: [table.careerId, table.formationId],
      foreignColumns: [formations.careerId, formations.id],
      name: 'matches_formation_fk',
    }).onDelete('restrict'),
    check(
      'matches_score_check',
      sql`${table.goalsFor} >= 0 AND ${table.goalsAgainst} >= 0`,
    ),
    check(
      'matches_possession_check',
      sql`${table.possession} IS NULL OR ${table.possession} BETWEEN 0 AND 100`,
    ),
    check(
      'matches_metrics_check',
      sql`(${table.shots} IS NULL OR ${table.shots} >= 0)
        AND (${table.chances} IS NULL OR ${table.chances} >= 0)
        AND (${table.expectedGoals} IS NULL OR ${table.expectedGoals} >= 0)`,
    ),
  ],
);

export const matchAppearances = sqliteTable(
  'match_appearances',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id, { onDelete: 'cascade' }),
    matchId: text('match_id').notNull(),
    playerId: text('player_id').notNull(),
    started: integer('started', { mode: 'boolean' }).notNull().default(false),
    minutes: integer('minutes'),
    positionCode: text('position_code'),
    rating: real('rating'),
    goals: integer('goals').notNull().default(0),
    assists: integer('assists').notNull().default(0),
    yellowCards: integer('yellow_cards').notNull().default(0),
    redCards: integer('red_cards').notNull().default(0),
    cleanSheet: integer('clean_sheet', { mode: 'boolean' })
      .notNull()
      .default(false),
    injuryNote: text('injury_note'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('match_appearances_career_id_id_uq').on(
      table.careerId,
      table.id,
    ),
    uniqueIndex('match_appearances_match_player_uq').on(
      table.matchId,
      table.playerId,
    ),
    foreignKey({
      columns: [table.careerId, table.matchId],
      foreignColumns: [matches.careerId, matches.id],
      name: 'match_appearances_match_fk',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.careerId, table.playerId],
      foreignColumns: [players.careerId, players.id],
      name: 'match_appearances_player_fk',
    }).onDelete('restrict'),
    check(
      'match_appearances_numbers_check',
      sql`(${table.minutes} IS NULL OR ${table.minutes} >= 0)
        AND (${table.rating} IS NULL OR ${table.rating} BETWEEN 0 AND 10)
        AND ${table.goals} >= 0
        AND ${table.assists} >= 0
        AND ${table.yellowCards} >= 0
        AND ${table.redCards} >= 0`,
    ),
  ],
);

export const transfers = sqliteTable(
  'transfers',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id, { onDelete: 'cascade' }),
    playerId: text('player_id').notNull(),
    seasonId: text('season_id').notNull(),
    transferredOn: text('transferred_on').notNull(),
    direction: text('direction', { enum: ['IN', 'OUT'] }).notNull(),
    type: text('type', {
      enum: ['PERMANENT', 'FREE', 'LOAN', 'LOAN_RETURN', 'RELEASE'],
    }).notNull(),
    counterpartyClubId: text('counterparty_club_id'),
    fee: integer('fee').notNull().default(0),
    addOns: integer('add_ons').notNull().default(0),
    notes: text('notes'),
    entrySource: text('entry_source', { enum: ['MANUAL', 'IMPORT'] })
      .notNull()
      .default('MANUAL'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('transfers_career_id_id_uq').on(table.careerId, table.id),
    index('transfers_season_date_idx').on(table.seasonId, table.transferredOn),
    index('transfers_player_date_idx').on(
      table.careerId,
      table.playerId,
      table.transferredOn,
    ),
    foreignKey({
      columns: [table.careerId, table.playerId],
      foreignColumns: [players.careerId, players.id],
      name: 'transfers_player_fk',
    }).onDelete('restrict'),
    foreignKey({
      columns: [table.careerId, table.seasonId],
      foreignColumns: [seasons.careerId, seasons.id],
      name: 'transfers_season_fk',
    }).onDelete('restrict'),
    foreignKey({
      columns: [table.careerId, table.counterpartyClubId],
      foreignColumns: [clubs.careerId, clubs.id],
      name: 'transfers_counterparty_fk',
    }),
    check(
      'transfers_money_check',
      sql`${table.fee} >= 0 AND ${table.addOns} >= 0`,
    ),
  ],
);

export const transferInstallments = sqliteTable(
  'transfer_installments',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id, { onDelete: 'cascade' }),
    transferId: text('transfer_id').notNull(),
    amount: integer('amount').notNull(),
    dueOn: text('due_on'),
    dueSeasonId: text('due_season_id'),
    paid: integer('paid', { mode: 'boolean' }).notNull().default(false),
    notes: text('notes'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('transfer_installments_career_id_id_uq').on(
      table.careerId,
      table.id,
    ),
    index('transfer_installments_transfer_due_idx').on(
      table.transferId,
      table.dueOn,
    ),
    foreignKey({
      columns: [table.careerId, table.transferId],
      foreignColumns: [transfers.careerId, transfers.id],
      name: 'transfer_installments_transfer_fk',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.careerId, table.dueSeasonId],
      foreignColumns: [seasons.careerId, seasons.id],
      name: 'transfer_installments_due_season_fk',
    }),
    check('transfer_installments_amount_check', sql`${table.amount} >= 0`),
  ],
);

export const recruitmentTargets = sqliteTable(
  'recruitment_targets',
  {
    id: text('id').primaryKey(),
    careerId: text('career_id')
      .notNull()
      .references(() => careers.id, { onDelete: 'cascade' }),
    playerId: text('player_id').notNull(),
    currentClubId: text('current_club_id'),
    priority: text('priority', { enum: ['LOW', 'MEDIUM', 'HIGH'] })
      .notNull()
      .default('MEDIUM'),
    scoutingStatus: text('scouting_status', {
      enum: [
        'WATCHING',
        'SCOUTING',
        'SHORTLISTED',
        'NEGOTIATING',
        'SIGNED',
        'REJECTED',
        'ARCHIVED',
      ],
    })
      .notNull()
      .default('WATCHING'),
    targetSeasonId: text('target_season_id'),
    estimatedFeeLow: integer('estimated_fee_low'),
    estimatedFeeHigh: integer('estimated_fee_high'),
    estimatedWeeklyWage: integer('estimated_weekly_wage'),
    contractExpiresOn: text('contract_expires_on'),
    contractExpiryPrecision: text('contract_expiry_precision', {
      enum: ['EXACT', 'MONTH', 'SEASON', 'UNKNOWN'],
    })
      .notNull()
      .default('UNKNOWN'),
    notes: text('notes'),
    signedTransferId: text('signed_transfer_id'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('recruitment_targets_career_id_id_uq').on(
      table.careerId,
      table.id,
    ),
    uniqueIndex('recruitment_targets_player_uq').on(
      table.careerId,
      table.playerId,
    ),
    index('recruitment_targets_board_idx').on(
      table.careerId,
      table.updatedAt,
    ),
    foreignKey({
      columns: [table.careerId, table.playerId],
      foreignColumns: [players.careerId, players.id],
      name: 'recruitment_targets_player_fk',
    }).onDelete('restrict'),
    foreignKey({
      columns: [table.careerId, table.currentClubId],
      foreignColumns: [clubs.careerId, clubs.id],
      name: 'recruitment_targets_current_club_fk',
    }),
    foreignKey({
      columns: [table.careerId, table.targetSeasonId],
      foreignColumns: [seasons.careerId, seasons.id],
      name: 'recruitment_targets_target_season_fk',
    }),
    foreignKey({
      columns: [table.careerId, table.signedTransferId],
      foreignColumns: [transfers.careerId, transfers.id],
      name: 'recruitment_targets_signed_transfer_fk',
    }),
    check(
      'recruitment_targets_money_check',
      sql`(${table.estimatedFeeLow} IS NULL OR ${table.estimatedFeeLow} >= 0)
        AND (${table.estimatedFeeHigh} IS NULL OR ${table.estimatedFeeHigh} >= 0)
        AND (${table.estimatedWeeklyWage} IS NULL OR ${table.estimatedWeeklyWage} >= 0)
        AND (${table.estimatedFeeLow} IS NULL OR ${table.estimatedFeeHigh} IS NULL OR ${table.estimatedFeeHigh} >= ${table.estimatedFeeLow})`,
    ),
  ],
);

export const careerRelations = relations(careers, ({ many }) => ({
  clubs: many(clubs),
  seasons: many(seasons),
  competitions: many(competitions),
  formations: many(formations),
  players: many(players),
  matches: many(matches),
  transfers: many(transfers),
  recruitmentTargets: many(recruitmentTargets),
}));

export const seasonRelations = relations(seasons, ({ one, many }) => ({
  career: one(careers, {
    fields: [seasons.careerId],
    references: [careers.id],
  }),
  competitions: many(seasonCompetitions),
  snapshots: many(playerSnapshots),
  matches: many(matches),
  transfers: many(transfers),
}));

export const competitionRelations = relations(
  competitions,
  ({ one, many }) => ({
    career: one(careers, {
      fields: [competitions.careerId],
      references: [careers.id],
    }),
    seasons: many(seasonCompetitions),
  }),
);

export const seasonCompetitionRelations = relations(
  seasonCompetitions,
  ({ one, many }) => ({
    season: one(seasons, {
      fields: [seasonCompetitions.seasonId],
      references: [seasons.id],
    }),
    competition: one(competitions, {
      fields: [seasonCompetitions.competitionId],
      references: [competitions.id],
    }),
    matches: many(matches),
  }),
);

export const formationRelations = relations(formations, ({ one, many }) => ({
  career: one(careers, {
    fields: [formations.careerId],
    references: [careers.id],
  }),
  matches: many(matches),
}));

export const playerRelations = relations(players, ({ one, many }) => ({
  career: one(careers, {
    fields: [players.careerId],
    references: [careers.id],
  }),
  positions: many(playerPositions),
  tenures: many(clubTenures),
  contracts: many(playerContracts),
  snapshots: many(playerSnapshots),
  appearances: many(matchAppearances),
  transfers: many(transfers),
  recruitmentTarget: one(recruitmentTargets),
}));

export const playerPositionRelations = relations(
  playerPositions,
  ({ one }) => ({
    player: one(players, {
      fields: [playerPositions.playerId],
      references: [players.id],
    }),
  }),
);

export const tenureRelations = relations(clubTenures, ({ one, many }) => ({
  player: one(players, {
    fields: [clubTenures.playerId],
    references: [players.id],
  }),
  managedClub: one(clubs, {
    fields: [clubTenures.clubId],
    references: [clubs.id],
    relationName: 'managedClubTenure',
  }),
  contracts: many(playerContracts),
}));

export const contractRelations = relations(playerContracts, ({ one }) => ({
  player: one(players, {
    fields: [playerContracts.playerId],
    references: [players.id],
  }),
  tenure: one(clubTenures, {
    fields: [playerContracts.tenureId],
    references: [clubTenures.id],
  }),
}));

export const snapshotRelations = relations(playerSnapshots, ({ one }) => ({
  player: one(players, {
    fields: [playerSnapshots.playerId],
    references: [players.id],
  }),
  season: one(seasons, {
    fields: [playerSnapshots.seasonId],
    references: [seasons.id],
  }),
}));

export const matchRelations = relations(matches, ({ one, many }) => ({
  season: one(seasons, {
    fields: [matches.seasonId],
    references: [seasons.id],
  }),
  seasonCompetition: one(seasonCompetitions, {
    fields: [matches.seasonCompetitionId],
    references: [seasonCompetitions.id],
  }),
  opponent: one(clubs, {
    fields: [matches.opponentClubId],
    references: [clubs.id],
    relationName: 'matchOpponent',
  }),
  formation: one(formations, {
    fields: [matches.formationId],
    references: [formations.id],
  }),
  appearances: many(matchAppearances),
}));

export const appearanceRelations = relations(matchAppearances, ({ one }) => ({
  match: one(matches, {
    fields: [matchAppearances.matchId],
    references: [matches.id],
  }),
  player: one(players, {
    fields: [matchAppearances.playerId],
    references: [players.id],
  }),
}));

export const transferRelations = relations(transfers, ({ one, many }) => ({
  player: one(players, {
    fields: [transfers.playerId],
    references: [players.id],
  }),
  season: one(seasons, {
    fields: [transfers.seasonId],
    references: [seasons.id],
  }),
  installments: many(transferInstallments),
  signedTarget: one(recruitmentTargets),
}));

export const installmentRelations = relations(
  transferInstallments,
  ({ one }) => ({
    transfer: one(transfers, {
      fields: [transferInstallments.transferId],
      references: [transfers.id],
    }),
  }),
);

export const recruitmentTargetRelations = relations(
  recruitmentTargets,
  ({ one }) => ({
    player: one(players, {
      fields: [recruitmentTargets.playerId],
      references: [players.id],
    }),
    targetSeason: one(seasons, {
      fields: [recruitmentTargets.targetSeasonId],
      references: [seasons.id],
      relationName: 'targetSeason',
    }),
    signedTransfer: one(transfers, {
      fields: [recruitmentTargets.signedTransferId],
      references: [transfers.id],
    }),
  }),
);
