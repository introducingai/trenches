CREATE TABLE chamber_wall_work (
  id INTEGER PRIMARY KEY NOT NULL,
  battle_id TEXT NOT NULL,
  room_code TEXT NOT NULL,
  round_id TEXT NOT NULL,
  record TEXT NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX chamber_wall_round ON chamber_wall_work (battle_id, round_id);
--> statement-breakpoint
CREATE INDEX chamber_wall_room ON chamber_wall_work (room_code, round_id);
--> statement-breakpoint
CREATE TABLE chamber_wall_piece (
  digest TEXT NOT NULL,
  part INTEGER NOT NULL,
  staged_at INTEGER,
  bytes BLOB NOT NULL,
  PRIMARY KEY (digest, part)
);
--> statement-breakpoint
CREATE INDEX chamber_wall_age ON chamber_wall_piece (staged_at);
