CREATE INDEX `club_tenures_player_history_idx` ON `club_tenures` (`career_id`,`player_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `player_contracts_player_history_idx` ON `player_contracts` (`career_id`,`player_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `player_snapshots_season_date_idx` ON `player_snapshots` (`career_id`,`season_id`,`recorded_on`);--> statement-breakpoint
CREATE INDEX `recruitment_targets_board_idx` ON `recruitment_targets` (`career_id`,`updated_at`);--> statement-breakpoint
CREATE INDEX `transfer_installments_transfer_due_idx` ON `transfer_installments` (`transfer_id`,`due_on`);--> statement-breakpoint
CREATE INDEX `transfers_player_date_idx` ON `transfers` (`career_id`,`player_id`,`transferred_on`);