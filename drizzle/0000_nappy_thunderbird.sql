CREATE TABLE `careers` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`manager_name` text,
	`currency_code` text NOT NULL,
	`notes` text,
	`archived_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "careers_currency_code_check" CHECK(length("careers"."currency_code") = 3)
);
--> statement-breakpoint
CREATE TABLE `club_tenures` (
	`id` text PRIMARY KEY NOT NULL,
	`career_id` text NOT NULL,
	`player_id` text NOT NULL,
	`club_id` text NOT NULL,
	`joined_on` text,
	`left_on` text,
	`joined_season_id` text NOT NULL,
	`left_season_id` text,
	`previous_club_id` text,
	`acquisition_type` text DEFAULT 'EXISTING' NOT NULL,
	`acquisition_fee` integer DEFAULT 0 NOT NULL,
	`squad_role` text NOT NULL,
	`roster_status` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`career_id`) REFERENCES `careers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`career_id`,`player_id`) REFERENCES `players`(`career_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`career_id`,`club_id`) REFERENCES `clubs`(`career_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`career_id`,`joined_season_id`) REFERENCES `seasons`(`career_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`career_id`,`left_season_id`) REFERENCES `seasons`(`career_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`career_id`,`previous_club_id`) REFERENCES `clubs`(`career_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "club_tenures_fee_check" CHECK("club_tenures"."acquisition_fee" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `club_tenures_career_id_id_uq` ON `club_tenures` (`career_id`,`id`);--> statement-breakpoint
CREATE INDEX `club_tenures_open_idx` ON `club_tenures` (`career_id`,`club_id`,`left_on`);--> statement-breakpoint
CREATE TABLE `clubs` (
	`id` text PRIMARY KEY NOT NULL,
	`career_id` text NOT NULL,
	`name` text NOT NULL,
	`normalized_name` text NOT NULL,
	`is_managed` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`career_id`) REFERENCES `careers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `clubs_career_id_id_uq` ON `clubs` (`career_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `clubs_career_name_uq` ON `clubs` (`career_id`,`normalized_name`);--> statement-breakpoint
CREATE UNIQUE INDEX `clubs_one_managed_per_career_uq` ON `clubs` (`career_id`) WHERE "clubs"."is_managed" = 1;--> statement-breakpoint
CREATE TABLE `competitions` (
	`id` text PRIMARY KEY NOT NULL,
	`career_id` text NOT NULL,
	`name` text NOT NULL,
	`normalized_name` text NOT NULL,
	`type` text DEFAULT 'LEAGUE' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`career_id`) REFERENCES `careers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `competitions_career_id_id_uq` ON `competitions` (`career_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `competitions_career_name_uq` ON `competitions` (`career_id`,`normalized_name`);--> statement-breakpoint
CREATE TABLE `formations` (
	`id` text PRIMARY KEY NOT NULL,
	`career_id` text NOT NULL,
	`label` text NOT NULL,
	`normalized_label` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`career_id`) REFERENCES `careers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `formations_career_id_id_uq` ON `formations` (`career_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `formations_career_label_uq` ON `formations` (`career_id`,`normalized_label`);--> statement-breakpoint
CREATE TABLE `match_appearances` (
	`id` text PRIMARY KEY NOT NULL,
	`career_id` text NOT NULL,
	`match_id` text NOT NULL,
	`player_id` text NOT NULL,
	`started` integer DEFAULT false NOT NULL,
	`minutes` integer,
	`position_code` text,
	`rating` real,
	`goals` integer DEFAULT 0 NOT NULL,
	`assists` integer DEFAULT 0 NOT NULL,
	`yellow_cards` integer DEFAULT 0 NOT NULL,
	`red_cards` integer DEFAULT 0 NOT NULL,
	`clean_sheet` integer DEFAULT false NOT NULL,
	`injury_note` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`career_id`) REFERENCES `careers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`career_id`,`match_id`) REFERENCES `matches`(`career_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`career_id`,`player_id`) REFERENCES `players`(`career_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "match_appearances_numbers_check" CHECK(("match_appearances"."minutes" IS NULL OR "match_appearances"."minutes" >= 0)
        AND ("match_appearances"."rating" IS NULL OR "match_appearances"."rating" BETWEEN 0 AND 10)
        AND "match_appearances"."goals" >= 0
        AND "match_appearances"."assists" >= 0
        AND "match_appearances"."yellow_cards" >= 0
        AND "match_appearances"."red_cards" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `match_appearances_career_id_id_uq` ON `match_appearances` (`career_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `match_appearances_match_player_uq` ON `match_appearances` (`match_id`,`player_id`);--> statement-breakpoint
CREATE TABLE `matches` (
	`id` text PRIMARY KEY NOT NULL,
	`career_id` text NOT NULL,
	`season_id` text NOT NULL,
	`season_competition_id` text NOT NULL,
	`opponent_club_id` text NOT NULL,
	`played_on` text NOT NULL,
	`venue` text NOT NULL,
	`goals_for` integer NOT NULL,
	`goals_against` integer NOT NULL,
	`formation_id` text NOT NULL,
	`possession` real,
	`shots` integer,
	`chances` integer,
	`expected_goals` real,
	`notes` text,
	`entry_source` text DEFAULT 'MANUAL' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`career_id`) REFERENCES `careers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`career_id`,`season_id`) REFERENCES `seasons`(`career_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`career_id`,`season_competition_id`) REFERENCES `season_competitions`(`career_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`career_id`,`opponent_club_id`) REFERENCES `clubs`(`career_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`career_id`,`formation_id`) REFERENCES `formations`(`career_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "matches_score_check" CHECK("matches"."goals_for" >= 0 AND "matches"."goals_against" >= 0),
	CONSTRAINT "matches_possession_check" CHECK("matches"."possession" IS NULL OR "matches"."possession" BETWEEN 0 AND 100),
	CONSTRAINT "matches_metrics_check" CHECK(("matches"."shots" IS NULL OR "matches"."shots" >= 0)
        AND ("matches"."chances" IS NULL OR "matches"."chances" >= 0)
        AND ("matches"."expected_goals" IS NULL OR "matches"."expected_goals" >= 0))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `matches_career_id_id_uq` ON `matches` (`career_id`,`id`);--> statement-breakpoint
CREATE INDEX `matches_season_date_idx` ON `matches` (`season_id`,`played_on`);--> statement-breakpoint
CREATE TABLE `player_contracts` (
	`id` text PRIMARY KEY NOT NULL,
	`career_id` text NOT NULL,
	`player_id` text NOT NULL,
	`tenure_id` text NOT NULL,
	`starts_on` text,
	`expires_on` text,
	`expiry_precision` text DEFAULT 'UNKNOWN' NOT NULL,
	`weekly_wage` integer,
	`status` text DEFAULT 'ACTIVE' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`career_id`) REFERENCES `careers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`career_id`,`player_id`) REFERENCES `players`(`career_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`career_id`,`tenure_id`) REFERENCES `club_tenures`(`career_id`,`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "player_contracts_wage_check" CHECK("player_contracts"."weekly_wage" IS NULL OR "player_contracts"."weekly_wage" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `player_contracts_career_id_id_uq` ON `player_contracts` (`career_id`,`id`);--> statement-breakpoint
CREATE TABLE `player_positions` (
	`career_id` text NOT NULL,
	`player_id` text NOT NULL,
	`position_code` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`player_id`, `position_code`),
	FOREIGN KEY (`career_id`) REFERENCES `careers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`career_id`,`player_id`) REFERENCES `players`(`career_id`,`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "player_positions_order_check" CHECK("player_positions"."sort_order" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `player_positions_player_order_uq` ON `player_positions` (`player_id`,`sort_order`);--> statement-breakpoint
CREATE TABLE `player_snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`career_id` text NOT NULL,
	`player_id` text NOT NULL,
	`season_id` text NOT NULL,
	`recorded_on` text NOT NULL,
	`overall` integer NOT NULL,
	`pace` integer,
	`shooting` integer,
	`passing` integer,
	`dribbling` integer,
	`defending` integer,
	`physical` integer,
	`recorded_age` integer,
	`market_value` integer,
	`entry_source` text DEFAULT 'MANUAL' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`career_id`) REFERENCES `careers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`career_id`,`player_id`) REFERENCES `players`(`career_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`career_id`,`season_id`) REFERENCES `seasons`(`career_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "player_snapshots_overall_check" CHECK("player_snapshots"."overall" BETWEEN 1 AND 99),
	CONSTRAINT "player_snapshots_attributes_check" CHECK(("player_snapshots"."pace" IS NULL OR "player_snapshots"."pace" BETWEEN 1 AND 99)
        AND ("player_snapshots"."shooting" IS NULL OR "player_snapshots"."shooting" BETWEEN 1 AND 99)
        AND ("player_snapshots"."passing" IS NULL OR "player_snapshots"."passing" BETWEEN 1 AND 99)
        AND ("player_snapshots"."dribbling" IS NULL OR "player_snapshots"."dribbling" BETWEEN 1 AND 99)
        AND ("player_snapshots"."defending" IS NULL OR "player_snapshots"."defending" BETWEEN 1 AND 99)
        AND ("player_snapshots"."physical" IS NULL OR "player_snapshots"."physical" BETWEEN 1 AND 99)),
	CONSTRAINT "player_snapshots_age_check" CHECK("player_snapshots"."recorded_age" IS NULL OR "player_snapshots"."recorded_age" >= 0),
	CONSTRAINT "player_snapshots_value_check" CHECK("player_snapshots"."market_value" IS NULL OR "player_snapshots"."market_value" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `player_snapshots_career_id_id_uq` ON `player_snapshots` (`career_id`,`id`);--> statement-breakpoint
CREATE INDEX `player_snapshots_latest_idx` ON `player_snapshots` (`player_id`,`recorded_on`,`created_at`);--> statement-breakpoint
CREATE TABLE `players` (
	`id` text PRIMARY KEY NOT NULL,
	`career_id` text NOT NULL,
	`name` text NOT NULL,
	`nationality` text,
	`birth_date` text,
	`preferred_foot` text,
	`notes` text,
	`archived_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`career_id`) REFERENCES `careers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `players_career_id_id_uq` ON `players` (`career_id`,`id`);--> statement-breakpoint
CREATE INDEX `players_career_name_idx` ON `players` (`career_id`,`name`);--> statement-breakpoint
CREATE TABLE `recruitment_targets` (
	`id` text PRIMARY KEY NOT NULL,
	`career_id` text NOT NULL,
	`player_id` text NOT NULL,
	`current_club_id` text,
	`priority` text DEFAULT 'MEDIUM' NOT NULL,
	`scouting_status` text DEFAULT 'WATCHING' NOT NULL,
	`target_season_id` text,
	`estimated_fee_low` integer,
	`estimated_fee_high` integer,
	`estimated_weekly_wage` integer,
	`contract_expires_on` text,
	`contract_expiry_precision` text DEFAULT 'UNKNOWN' NOT NULL,
	`notes` text,
	`signed_transfer_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`career_id`) REFERENCES `careers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`career_id`,`player_id`) REFERENCES `players`(`career_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`career_id`,`current_club_id`) REFERENCES `clubs`(`career_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`career_id`,`target_season_id`) REFERENCES `seasons`(`career_id`,`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`career_id`,`signed_transfer_id`) REFERENCES `transfers`(`career_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "recruitment_targets_money_check" CHECK(("recruitment_targets"."estimated_fee_low" IS NULL OR "recruitment_targets"."estimated_fee_low" >= 0)
        AND ("recruitment_targets"."estimated_fee_high" IS NULL OR "recruitment_targets"."estimated_fee_high" >= 0)
        AND ("recruitment_targets"."estimated_weekly_wage" IS NULL OR "recruitment_targets"."estimated_weekly_wage" >= 0)
        AND ("recruitment_targets"."estimated_fee_low" IS NULL OR "recruitment_targets"."estimated_fee_high" IS NULL OR "recruitment_targets"."estimated_fee_high" >= "recruitment_targets"."estimated_fee_low"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `recruitment_targets_career_id_id_uq` ON `recruitment_targets` (`career_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `recruitment_targets_player_uq` ON `recruitment_targets` (`career_id`,`player_id`);--> statement-breakpoint
CREATE TABLE `season_competitions` (
	`id` text PRIMARY KEY NOT NULL,
	`career_id` text NOT NULL,
	`season_id` text NOT NULL,
	`competition_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`career_id`) REFERENCES `careers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`career_id`,`season_id`) REFERENCES `seasons`(`career_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`career_id`,`competition_id`) REFERENCES `competitions`(`career_id`,`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `season_competitions_career_id_id_uq` ON `season_competitions` (`career_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `season_competitions_season_competition_uq` ON `season_competitions` (`season_id`,`competition_id`);--> statement-breakpoint
CREATE TABLE `seasons` (
	`id` text PRIMARY KEY NOT NULL,
	`career_id` text NOT NULL,
	`label` text NOT NULL,
	`start_year` integer NOT NULL,
	`end_year` integer NOT NULL,
	`starts_on` text,
	`ends_on` text,
	`status` text NOT NULL,
	`opening_transfer_budget` integer DEFAULT 0 NOT NULL,
	`current_transfer_budget` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`career_id`) REFERENCES `careers`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "seasons_years_check" CHECK("seasons"."end_year" >= "seasons"."start_year"),
	CONSTRAINT "seasons_budget_check" CHECK("seasons"."opening_transfer_budget" >= 0 AND "seasons"."current_transfer_budget" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `seasons_career_id_id_uq` ON `seasons` (`career_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `seasons_career_label_uq` ON `seasons` (`career_id`,`label`);--> statement-breakpoint
CREATE UNIQUE INDEX `seasons_one_current_per_career_uq` ON `seasons` (`career_id`) WHERE "seasons"."status" = 'CURRENT';--> statement-breakpoint
CREATE TABLE `transfer_installments` (
	`id` text PRIMARY KEY NOT NULL,
	`career_id` text NOT NULL,
	`transfer_id` text NOT NULL,
	`amount` integer NOT NULL,
	`due_on` text,
	`due_season_id` text,
	`paid` integer DEFAULT false NOT NULL,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`career_id`) REFERENCES `careers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`career_id`,`transfer_id`) REFERENCES `transfers`(`career_id`,`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`career_id`,`due_season_id`) REFERENCES `seasons`(`career_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "transfer_installments_amount_check" CHECK("transfer_installments"."amount" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `transfer_installments_career_id_id_uq` ON `transfer_installments` (`career_id`,`id`);--> statement-breakpoint
CREATE TABLE `transfers` (
	`id` text PRIMARY KEY NOT NULL,
	`career_id` text NOT NULL,
	`player_id` text NOT NULL,
	`season_id` text NOT NULL,
	`transferred_on` text NOT NULL,
	`direction` text NOT NULL,
	`type` text NOT NULL,
	`counterparty_club_id` text,
	`fee` integer DEFAULT 0 NOT NULL,
	`add_ons` integer DEFAULT 0 NOT NULL,
	`notes` text,
	`entry_source` text DEFAULT 'MANUAL' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`career_id`) REFERENCES `careers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`career_id`,`player_id`) REFERENCES `players`(`career_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`career_id`,`season_id`) REFERENCES `seasons`(`career_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`career_id`,`counterparty_club_id`) REFERENCES `clubs`(`career_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "transfers_money_check" CHECK("transfers"."fee" >= 0 AND "transfers"."add_ons" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `transfers_career_id_id_uq` ON `transfers` (`career_id`,`id`);--> statement-breakpoint
CREATE INDEX `transfers_season_date_idx` ON `transfers` (`season_id`,`transferred_on`);