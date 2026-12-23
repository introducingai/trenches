// This factory contains only portable code and is also embedded into the Worker.
export function createEngine(cryptoImpl) {
  const controllers = ['host', 'studio', 'guest'];
  const strategies = ['per-action', 'merkle'];
  const domain = 'strata.pq-01.research.v0';
  const encoder = new TextEncoder();
  const hex = data => Array.from(data, byte => byte.toString(16).padStart(2, '0')).join('');
  function unhex(value, bytes) {
    if (typeof value !== 'string' || value.length !== 2 * bytes || !/^[a-f0-9]+$/.test(value)) throw Error('Invalid fixed-width hexadecimal data');
    return Uint8Array.from(value.match(/../g), pair => parseInt(pair, 16));
  }
  function digest(...parts) {
    const blocks = parts.map(part => typeof part === 'string' ? encoder.encode(part) : part);
    const joined = new Uint8Array(blocks.reduce((sum, block) => sum + block.length, 0));
    let start = 0;
    for (const block of blocks) {
      joined.set(block, start);
      start += block.length;
    }
    return cryptoImpl.hash(joined);
  }
  function keypair(seed, controller) {
    if (!controllers.includes(controller)) throw Error('Unknown research controller');
    return cryptoImpl.keygen(digest('strata.pq01.hosted.key.v1/', unhex(seed, 32), '/', controller));
  }
  function generateActions(seed) {
    const bytes = unhex(seed, 32);
    const count = 48 + (digest('strata.pq01.hosted.length.v1/', bytes)[0] % 16);
    const seq = Object.fromEntries(controllers.map(name => [name, 0]));
    const actions = [];
    for (let n = 0; n < count; n++) {
      const draw = digest('strata.pq01.hosted.action.v1/', bytes, '/', String(n));
      const bucket = draw[0] % 10;
      const controller = n < 3 ? controllers[n] : controllers[bucket < 5 ? 0 : bucket < 8 ? 1 : 2];
      const kind = controller !== 'guest' && draw[1] < 51 ? 'delegate' : 'issue';
      const action = {n, controller, seq:seq[controller]++, kind, output:hex(draw.subarray(2, 10))};
      if (kind === 'delegate') {
        action.to = controller === 'host' ? 'studio' : 'guest';
        action.qty = 1 + draw[10] % 3;
      }
      actions.push(action);
    }
    return actions;
  }
  function createSpec(seed) {
    return {seed, domain, actions:generateActions(seed),
      publicKeys:Object.fromEntries(controllers.map(c => [c, hex(keypair(seed, c).publicKey)]))};
  }
  function leaf(action) {
    return digest('\x00leaf', domain, JSON.stringify(action, Object.keys(action).sort()));
  }
  function node(left, right) { return digest('\x01node', left, right); }
  function levels(actions) {
    const rows = [actions.map(leaf)];
    while (rows.at(-1).length > 1) {
      const current = rows.at(-1), next = [];
      for (let i = 0; i < current.length; i += 2) next.push(node(current[i], current[i+1] ?? current[i]));
      rows.push(next);
    }
    return rows;
  }
  function plan(spec, cursor) {
    const count = spec.actions.length;
    if (!Number.isSafeInteger(cursor) || cursor < 0 || cursor >= count + controllers.length) throw Error('Cursor outside match');
    const merkle = cursor >= count;
    const signer = merkle ? controllers[cursor-count] : spec.actions[cursor].controller;
    const actions = merkle ? spec.actions.filter(a => a.controller === signer) : [spec.actions[cursor]];
    const rows = levels(actions);
    const items = actions.map((action, index) => {
      if (!merkle) return {n:action.n, path:[]};
      let position = index;
      const path = [];
      for (const row of rows.slice(0,-1)) {
        path.push(hex(row[position ^ 1] ?? row[position]));
        position >>>= 1;
      }
      return {n:action.n, index, path};
    });
    return {signer, root:hex(rows.at(-1)[0]), items};
  }
  function signPlan(spec, cursor) {
    const batch = plan(spec, cursor);
    const {secretKey} = keypair(spec.seed, batch.signer);
    try {
      const sig = cryptoImpl.sign(unhex(batch.root, 32), secretKey);
      return {...batch, sig:hex(sig)};
    } finally { secretKey.fill(0); }
  }
  function checkBatch(spec, batch) {
    if (!controllers.includes(batch.signer) || !Array.isArray(batch.items) || !batch.items.length) throw Error('Unknown or empty batch');
    const root = unhex(batch.root, 32), pk = unhex(spec.publicKeys[batch.signer], 1952);
    if (!cryptoImpl.verify(unhex(batch.sig, 3309), root, pk)) throw Error('Invalid ML-DSA signature');
    const seen = new Set();
    let cost = 3309 + 32 + 1;
    for (const item of batch.items) {
      const a = spec.actions[item.n];
      if (!Number.isSafeInteger(item.n) || !a || a.n !== item.n || seen.has(a.n) || a.controller !== batch.signer) throw Error('Unknown, duplicate or unauthorized action');
      if (!Array.isArray(item.path) || item.path.length > 6) throw Error('Invalid path length');
      let index = item.index ?? 0;
      if (!Number.isSafeInteger(index) || index < 0 || index >= 2 ** item.path.length) throw Error('Invalid path index');
      let computed = leaf(a);
      for (const sibling of item.path) {
        const other = unhex(sibling, 32);
        computed = index % 2 ? node(other, computed) : node(computed, other);
        index >>>= 1;
      }
      if (hex(computed) !== batch.root) throw Error('Action differs from signed root');
      seen.add(a.n);
      cost += 2 + 32 * item.path.length;
    }
    return cost;
  }
  function scoreCoverage(spec, batches) {
    const seen = new Set();
    let evidenceBytes = 0;
    for (const batch of batches) {
      evidenceBytes += 3342;
      for (const item of batch.items) {
        if (!Number.isSafeInteger(item.n) || !spec.actions[item.n] || seen.has(item.n)) throw Error('Unknown or duplicate action');
        seen.add(item.n);
        evidenceBytes += 2 + 32 * item.path.length;
      }
    }
    if (seen.size !== spec.actions.length) throw Error('Missing action');
    return {mldsaVerifications:batches.length, evidenceBytes};
  }
  function checkEntry(spec, entry) {
    for (const batch of entry.batches) checkBatch(spec, batch);
    return scoreCoverage(spec, entry.batches);
  }
  function negativeChecks(spec, entry) {
    const batches = entry.batches;
    const first = batches.find(b => b.items.some(it => it.n === 0));
    const last = batches.find(b => b.items.some(it => it.n === spec.actions.length - 1));
    const changed = (n, delta) => ({...spec, actions:spec.actions.map(a => a.n === n ? {...a, ...delta} : a)});
    const firstOut = spec.actions[0].output;
    const tests = [
      ['altered output', () => checkBatch(changed(0, {output:(firstOut[0] === '0' ? '1' : '0') + firstOut.slice(1)}), first)],
      ['altered last action', () => checkBatch(changed(spec.actions.length-1, {seq:-1}), last)],
      ['wrong signer', () => checkBatch(spec, {...first,signer:controllers.find(c => c !== first.signer)})],
      ['dropped action', () => scoreCoverage(spec, batches.map(b => b === last ? {...b,items:b.items.filter(i => i.n !== spec.actions.length-1)} : b))]
    ];
    for (const [name, test] of tests) {
      let rejected = false;
      try { test(); } catch { rejected = true; }
      if (!rejected) throw Error('Negative control accepted: ' + name);
    }
    return tests.map(([name]) => name);
  }
  return {controllers, strategies, createSpec, signPlan, plan, checkBatch, checkEntry, negativeChecks, scoreCoverage};
}
