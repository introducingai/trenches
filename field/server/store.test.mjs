import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { localStore } from './local-store.mjs';
import { d1Store } from './store.mjs';

const migration = readFileSync(new URL('../drizzle/0000_field_archive.sql', import.meta.url), 'utf8');

// Exercise the exact D1 SQL with SQLite and D1-shaped transactional results.
function d1ForTest(database) {
  database.exec(migration);
  function prepare(sql, args = []) {
    const prepared = database.prepare(sql);
    return {
      bind: (...values) => prepare(sql, values),
      first: () => prepared.get(...args) ?? null,
      run: () => ({ meta: { changes: prepared.run(...args).changes } }),
      all: () => ({ results: prepared.all(...args) })
    };
  }
  return d1Store({
    prepare,
    batch(statements) {
      database.exec('BEGIN');
      try {
        const results = statements.map(statement => statement.run());
        database.exec('COMMIT');
        return results;
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    }
  });
}

for (const [name, factory] of [['local', localStore], ['D1 SQL', d1ForTest]]) {
  test(`${name} shares initialization and permits just one settlement per revision`, async () => {
    const database = new DatabaseSync(':memory:');
    try {
      const store = factory(database);
      const [a, b] = await Promise.all([store.load({ round: 1 }), store.load({ round: 999 })]);
      assert.deepEqual(a, b);
      assert.deepEqual(a, { revision: 0, state: { round: 1 } });
      const results = await Promise.all([
        store.commit(0, { round: 3 }, [{ round: 1, mark: 'bowl' }, { round: 2, mark: 'chair' }]),
        store.commit(0, { round: 5 }, [{ round: 1, mark: 'banner' }, { round: 4 }])
      ]);
      assert.deepEqual(results, [true, false]);
      assert.deepEqual(await store.archive(), [{ round: 2, mark: 'chair' }, { round: 1, mark: 'bowl' }]);
      assert.deepEqual(await store.archive(2, 1), [{ round: 1, mark: 'bowl' }]);
      assert.deepEqual(await store.archive(1, 1), []);
      assert.deepEqual((await store.load({})).state, { round: 3 });
      assert.equal(await store.commit(1, { round: 3, next: 'lobo' }, []), true);
      assert.equal((await store.load({})).revision, 2);
    } finally {
      database.close();
    }
  });

  test(`${name} rolls back the full settlement if archive insertion fails`, async () => {
    const database = new DatabaseSync(':memory:');
    try {
      const store = factory(database);
      await store.load({ round: 1 });
      await assert.rejects(store.commit(0, { round: 2 }, [{ round: 1 }, { round: 1 }]));
      assert.deepEqual(await store.load({}), { revision: 0, state: { round: 1 } });
      assert.deepEqual(await store.archive(), []);
    } finally {
      database.close();
    }
  });
}

test('a reopened local database restores the last settlement and archive', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'trenches-checkpoint-'));
  const file = join(directory, 'field.sqlite');
  let db = new DatabaseSync(file);
  try {
    const store = localStore(db);
    await store.load({ round: 1 });
    await store.commit(0, { round: 2 }, [{ round: 1, mark: 'radio' }]);
    db.close();
    db = new DatabaseSync(file);
    const restored = localStore(db);
    assert.deepEqual(await restored.load({}), { revision: 1, state: { round: 2 } });
    assert.deepEqual(await restored.archive(), [{ round: 1, mark: 'radio' }]);
  } finally {
    db.close();
    rmSync(directory, { recursive: true, force: true });
  }
});
