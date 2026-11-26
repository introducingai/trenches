// The checkpoint is a single compare-and-swap row. Closing rounds and consuming
// their inputs must commit together, including when two requests race the clock.
const loadSnapshot = 'SELECT revision, state FROM field_checkpoint WHERE id = 1';
const initSnapshot = 'INSERT INTO field_checkpoint (id, revision, state) VALUES (1, 0, ?) ON CONFLICT (id) DO NOTHING';
const addRounds = `INSERT INTO field_round (round, record)
  SELECT json_extract(value, '$.round'), value FROM json_each(?)
  WHERE EXISTS (SELECT 1 FROM field_checkpoint WHERE id = 1 AND revision = ?)`;
const updateSnapshot = 'UPDATE field_checkpoint SET revision = revision + 1, state = ? WHERE id = 1 AND revision = ?';
const readRounds = 'SELECT record FROM field_round WHERE round < ? ORDER BY round DESC LIMIT ?';

export function checkpointStore(driver) {
  return {
    async load(initialState) {
      let snapshot = await driver.first(loadSnapshot, []);
      if (!snapshot) {
        await driver.run(initSnapshot, [JSON.stringify(initialState)]);
        snapshot = await driver.first(loadSnapshot, []);
      }
      return { revision: snapshot.revision, state: JSON.parse(snapshot.state) };
    },

    async commit(revision, state, records) {
      const statements = [];
      if (records.length) {
        if (records.some(record => !Number.isSafeInteger(record.round) || record.round < 1)) {
          throw new RangeError('Finished rounds need a positive integer round number.');
        }
        statements.push([addRounds, [JSON.stringify(records), revision]]);
      }
      statements.push([updateSnapshot, [JSON.stringify(state), revision]]);
      return await driver.atomicChanges(statements) === 1;
    },

    async archive(before = null, limit = 20) {
      const upper = before == null || before === Infinity ? Number.MAX_SAFE_INTEGER : before;
      if (!Number.isSafeInteger(upper) || !Number.isSafeInteger(limit) || limit < 1) {
        throw new RangeError('Invalid archive window.');
      }
      const rows = await driver.all(readRounds, [upper, limit]);
      return rows.map(row => JSON.parse(row.record));
    }
  };
}

export function d1Store(binding) {
  const db = binding.withSession?.('first-primary') ?? binding;
  function prepare(sql, args) {
    const statement = db.prepare(sql);
    return args.length ? statement.bind(...args) : statement;
  }
  return checkpointStore({
    first: (sql, args) => prepare(sql, args).first(),
    run: (sql, args) => prepare(sql, args).run(),
    all: async (sql, args) => (await prepare(sql, args).all()).results,
    async atomicChanges(statements) {
      const result = await db.batch(statements.map(([sql, args]) => prepare(sql, args)));
      return result.at(-1).meta.changes;
    }
  });
}
