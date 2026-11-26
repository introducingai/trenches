CREATE TABLE `field_checkpoint` (
  `id` integer PRIMARY KEY NOT NULL,
  `revision` integer NOT NULL,
  `state` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `field_round` (
  `round` integer PRIMARY KEY NOT NULL,
  `record` text NOT NULL
);
