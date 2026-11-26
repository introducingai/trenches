CREATE TABLE `battle_drafts` (
	`id` text PRIMARY KEY NOT NULL,
	`battle_id` text NOT NULL,
	`round_id` text NOT NULL,
	`user_id` text NOT NULL,
	`canvas_scene` text NOT NULL,
	`image_key` text NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`battle_id`) REFERENCES `battles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `battle_drafts_round_user_unique` ON `battle_drafts` (`battle_id`,`round_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `battle_drafts_round_idx` ON `battle_drafts` (`battle_id`,`round_id`);--> statement-breakpoint
CREATE TABLE `round_results` (
	`id` text PRIMARY KEY NOT NULL,
	`battle_id` text NOT NULL,
	`session_id` text NOT NULL,
	`round_id` text NOT NULL,
	`round_number` integer NOT NULL,
	`result_payload` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`battle_id`) REFERENCES `battles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `round_results_round_unique` ON `round_results` (`battle_id`,`round_id`);--> statement-breakpoint
CREATE INDEX `round_results_session_idx` ON `round_results` (`battle_id`,`session_id`);--> statement-breakpoint
ALTER TABLE `battles` ADD `session_id` text;--> statement-breakpoint
ALTER TABLE `battles` ADD `round_id` text;--> statement-breakpoint
ALTER TABLE `battles` ADD `round_number` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `battles` ADD `target_wins` integer DEFAULT 2 NOT NULL;--> statement-breakpoint
ALTER TABLE `battles` ADD `kit_snapshot` text;--> statement-breakpoint
ALTER TABLE `battle_players` ADD `seat_token_hash` text;--> statement-breakpoint
ALTER TABLE `battle_players` ADD `ready_at` text;--> statement-breakpoint
ALTER TABLE `submissions` ADD `round_id` text;--> statement-breakpoint
ALTER TABLE `votes` ADD `round_id` text;
