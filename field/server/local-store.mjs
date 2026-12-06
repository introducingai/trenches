import { readFileSync } from 'node:fs';
import {reconcileSnapshot} from './ownership-projection.mjs';
import { checkpointStore } from './store.mjs';

export function localStore(db) {
  db.exec('PRAGMA busy_timeout = 5000');
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('BEGIN IMMEDIATE');
  try {
    const version = db.prepare('PRAGMA user_version').get().user_version;
    if (version > 4) throw new Error('This field archive needs a newer server.');
    if (version === 0) {
      db.exec(readFileSync(new URL('../drizzle/0000_field_archive.sql', import.meta.url), 'utf8'));
    }
    if (version < 2) {
      db.exec(readFileSync(new URL('../drizzle/0001_chamber_wall.sql', import.meta.url), 'utf8'));
      db.exec('PRAGMA user_version = 2');
    }
    if (version < 3) {
      db.exec(readFileSync(new URL('../drizzle/0002_strata_index.sql', import.meta.url), 'utf8'));
      db.exec('PRAGMA user_version = 3');
    }
    if (version < 4) {
      db.exec(readFileSync(new URL('../drizzle/0003_ownership_v2.sql', import.meta.url), 'utf8'));
      for (const row of db.prepare('SELECT * FROM strata_ownership_snapshot').all()) reconcileSnapshot(db,row);
      db.exec('PRAGMA user_version = 4');
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return checkpointStore({
    first: (sql, args) => db.prepare(sql).get(...args),
    run: (sql, args) => db.prepare(sql).run(...args),
    all: (sql, args) => db.prepare(sql).all(...args),
    atomicChanges(statements) {
      db.exec('BEGIN IMMEDIATE');
      try {
        let result;
        for (const [sql, args] of statements) result = db.prepare(sql).run(...args);
        db.exec('COMMIT');
        return result.changes;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }
  });
}
