CREATE TABLE `battle_economies` (
	`battle_id` text PRIMARY KEY NOT NULL,
	`mode` text DEFAULT 'devnet_wager' NOT NULL,
	`entry_fee_lamports` integer NOT NULL,
	`rake_bps` integer DEFAULT 500 NOT NULL,
	`escrow_address` text NOT NULL,
	`settlement_status` text DEFAULT 'pending' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`battle_id`) REFERENCES `battles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `battle_settlements` (
	`id` text PRIMARY KEY NOT NULL,
	`battle_id` text NOT NULL,
	`tx_signature` text NOT NULL,
	`gross_lamports` integer NOT NULL,
	`rake_lamports` integer NOT NULL,
	`payout_lamports` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`battle_id`) REFERENCES `battles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `battle_settlements_battle_unique` ON `battle_settlements` (`battle_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `battle_settlements_signature_unique` ON `battle_settlements` (`tx_signature`);--> statement-breakpoint
CREATE TABLE `battle_stakes` (
	`id` text PRIMARY KEY NOT NULL,
	`battle_id` text NOT NULL,
	`user_id` text NOT NULL,
	`wallet_address` text NOT NULL,
	`amount_lamports` integer NOT NULL,
	`tx_signature` text NOT NULL,
	`status` text DEFAULT 'confirmed' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`battle_id`) REFERENCES `battles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `battle_stakes_battle_user_unique` ON `battle_stakes` (`battle_id`,`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `battle_stakes_signature_unique` ON `battle_stakes` (`tx_signature`);--> statement-breakpoint
CREATE INDEX `battle_stakes_battle_idx` ON `battle_stakes` (`battle_id`);