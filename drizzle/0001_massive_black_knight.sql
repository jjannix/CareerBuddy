PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_player_snapshots` (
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
	`goalkeeper_diving` integer,
	`goalkeeper_handling` integer,
	`goalkeeper_kicking` integer,
	`goalkeeper_reflexes` integer,
	`goalkeeper_speed` integer,
	`goalkeeper_positioning` integer,
	`recorded_age` integer,
	`market_value` integer,
	`entry_source` text DEFAULT 'MANUAL' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`career_id`) REFERENCES `careers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`career_id`,`player_id`) REFERENCES `players`(`career_id`,`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`career_id`,`season_id`) REFERENCES `seasons`(`career_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "player_snapshots_overall_check" CHECK("__new_player_snapshots"."overall" BETWEEN 1 AND 99),
	CONSTRAINT "player_snapshots_attributes_check" CHECK(("__new_player_snapshots"."pace" IS NULL OR "__new_player_snapshots"."pace" BETWEEN 1 AND 99)
        AND ("__new_player_snapshots"."shooting" IS NULL OR "__new_player_snapshots"."shooting" BETWEEN 1 AND 99)
        AND ("__new_player_snapshots"."passing" IS NULL OR "__new_player_snapshots"."passing" BETWEEN 1 AND 99)
        AND ("__new_player_snapshots"."dribbling" IS NULL OR "__new_player_snapshots"."dribbling" BETWEEN 1 AND 99)
        AND ("__new_player_snapshots"."defending" IS NULL OR "__new_player_snapshots"."defending" BETWEEN 1 AND 99)
        AND ("__new_player_snapshots"."physical" IS NULL OR "__new_player_snapshots"."physical" BETWEEN 1 AND 99)
        AND ("__new_player_snapshots"."goalkeeper_diving" IS NULL OR "__new_player_snapshots"."goalkeeper_diving" BETWEEN 1 AND 99)
        AND ("__new_player_snapshots"."goalkeeper_handling" IS NULL OR "__new_player_snapshots"."goalkeeper_handling" BETWEEN 1 AND 99)
        AND ("__new_player_snapshots"."goalkeeper_kicking" IS NULL OR "__new_player_snapshots"."goalkeeper_kicking" BETWEEN 1 AND 99)
        AND ("__new_player_snapshots"."goalkeeper_reflexes" IS NULL OR "__new_player_snapshots"."goalkeeper_reflexes" BETWEEN 1 AND 99)
        AND ("__new_player_snapshots"."goalkeeper_speed" IS NULL OR "__new_player_snapshots"."goalkeeper_speed" BETWEEN 1 AND 99)
        AND ("__new_player_snapshots"."goalkeeper_positioning" IS NULL OR "__new_player_snapshots"."goalkeeper_positioning" BETWEEN 1 AND 99)),
	CONSTRAINT "player_snapshots_age_check" CHECK("__new_player_snapshots"."recorded_age" IS NULL OR "__new_player_snapshots"."recorded_age" >= 0),
	CONSTRAINT "player_snapshots_value_check" CHECK("__new_player_snapshots"."market_value" IS NULL OR "__new_player_snapshots"."market_value" >= 0)
);
--> statement-breakpoint
INSERT INTO `__new_player_snapshots`("id", "career_id", "player_id", "season_id", "recorded_on", "overall", "pace", "shooting", "passing", "dribbling", "defending", "physical", "goalkeeper_diving", "goalkeeper_handling", "goalkeeper_kicking", "goalkeeper_reflexes", "goalkeeper_speed", "goalkeeper_positioning", "recorded_age", "market_value", "entry_source", "created_at", "updated_at") SELECT "id", "career_id", "player_id", "season_id", "recorded_on", "overall", "pace", "shooting", "passing", "dribbling", "defending", "physical", NULL, NULL, NULL, NULL, NULL, NULL, "recorded_age", "market_value", "entry_source", "created_at", "updated_at" FROM `player_snapshots`;--> statement-breakpoint
DROP TABLE `player_snapshots`;--> statement-breakpoint
ALTER TABLE `__new_player_snapshots` RENAME TO `player_snapshots`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `player_snapshots_career_id_id_uq` ON `player_snapshots` (`career_id`,`id`);--> statement-breakpoint
CREATE INDEX `player_snapshots_latest_idx` ON `player_snapshots` (`player_id`,`recorded_on`,`created_at`);--> statement-breakpoint
ALTER TABLE `players` DROP COLUMN `birth_date`;
