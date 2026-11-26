CREATE TABLE `battle_players` (
	`id` text PRIMARY KEY NOT NULL,
	`battle_id` text NOT NULL,
	`user_id` text NOT NULL,
	`display_name` text NOT NULL,
	`joined_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`battle_id`) REFERENCES `battles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `battle_players_battle_user_unique` ON `battle_players` (`battle_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `battle_players_battle_idx` ON `battle_players` (`battle_id`);--> statement-breakpoint
CREATE TABLE `battles` (
	`id` text PRIMARY KEY NOT NULL,
	`room_code` text NOT NULL,
	`title` text NOT NULL,
	`prompt` text NOT NULL,
	`duration_seconds` integer DEFAULT 180 NOT NULL,
	`voting_seconds` integer DEFAULT 60 NOT NULL,
	`max_players` integer DEFAULT 4 NOT NULL,
	`minimum_players` integer DEFAULT 2 NOT NULL,
	`kit_id` text NOT NULL,
	`host_user_id` text NOT NULL,
	`is_ranked` integer DEFAULT false NOT NULL,
	`is_wager` integer DEFAULT false NOT NULL,
	`test_mode` integer DEFAULT true NOT NULL,
	`status` text DEFAULT 'waiting' NOT NULL,
	`mutation_rule` text NOT NULL,
	`starts_at` text,
	`ends_at` text,
	`mutation_reveals_at` text,
	`voting_starts_at` text,
	`voting_ends_at` text,
	`reveal_at` text,
	`finished_at` text,
	`result_payload` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `battles_room_code_unique` ON `battles` (`room_code`);--> statement-breakpoint
CREATE INDEX `battles_status_idx` ON `battles` (`status`);--> statement-breakpoint
CREATE TABLE `submissions` (
	`id` text PRIMARY KEY NOT NULL,
	`battle_id` text NOT NULL,
	`user_id` text NOT NULL,
	`canvas_scene` text NOT NULL,
	`image_key` text NOT NULL,
	`submitted_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`battle_id`) REFERENCES `battles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `submissions_battle_user_unique` ON `submissions` (`battle_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `submissions_battle_idx` ON `submissions` (`battle_id`);--> statement-breakpoint
CREATE TABLE `votes` (
	`id` text PRIMARY KEY NOT NULL,
	`battle_id` text NOT NULL,
	`voter_id` text NOT NULL,
	`submission_id` text NOT NULL,
	`medal` text NOT NULL,
	`points` integer NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`battle_id`) REFERENCES `battles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `votes_battle_voter_medal_unique` ON `votes` (`battle_id`,`voter_id`,`medal`);--> statement-breakpoint
CREATE INDEX `votes_battle_idx` ON `votes` (`battle_id`);