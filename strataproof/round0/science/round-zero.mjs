// The same five stages run in a browser, a Worker or the Kyun Node process.
const encode = new TextEncoder();
const decode = new TextDecoder();
const binaryHex = /^[0-9a-f]+$/;
const digestHex = /^[0-9a-f]{64}$/;
const headerHex = '020208';
const depth = 3;
const leaves = 1 << depth;
const allLeaves = (1 << leaves) - 1;
const fixturePath = 'https://github.com/introducingai/trenches/blob/d60ca50720eea7495117600bcb930369ff4e82e2/strata/winning-print-v2/spec/captionist-challenge.json';

export const problem = {
  id: 'strata/round-0/captionist-remix/1',
  title: 'Prove the Captionist’s remix',
  specimen: 'Captionist #0852 · Bridge Restored',
  question: 'Can a reader verify two rewritten captions and all six preserved layers while seeing only two unchanged-subtree hashes?',
  profile: 'trenches/press/winning-print/2',
  definitionSha256: '4a3ccc9612f16d143efa5003418f2a522145779ee016e7f12e564e03f5b5488a',
  originalRecipeHex: '020208020d03702c4141021a02702c4141022a00458945450107037d3f1e1e010902567210100314000811ba0f42524944474520524553544f524544030e0208d2c8174556454e205448452044454e5420434f53545320474153030d026a72610c2250415920414741494e2e22',
  originalRecipeSha256: 'f9dbe39632c5b8928f05d372e2aa1ff423f8d73d56406ba00838faa9ae75519a',
  originalSvgSha256: 'f7e0df99fd0605b57ea593a1b63e3c5ee561a28150259c60d892f9264cd03dab',
  source: fixturePath,
  edits: [
    {index: 6, layer: 'Footer caption', before: 'EVEN THE DENT COSTS GAS', after: 'THE DENT KEEPS THE SCORE'},
    {index: 7, layer: 'Speech caption', before: '"PAY AGAIN."', after: '"SHOW RECEIPT."'}
  ],
  scope: 'The original eight layers come from the published print recipe. The new captions and both tree commitments are a modeled research revision. The score counts auxiliary 32-byte SHA-256 digests only. The old and new root, changed records and their positions are public inputs. A reader can determine witness positions from the edit mask.',
  grammar: 'Fixed ordered binary tree; indices 0–7. A witness consists of subtree hashes partitioning the untouched leaves. Every witness subtree must contain only untouched leaves. Its digest must be used in both root reconstructions.'
};

function requireValue(ok, message) {
  if (!ok) throw Error(message);
}
function unhex(value) {
  requireValue(typeof value === 'string' && value.length % 2 === 0 && binaryHex.test(value), 'Invalid hex');
  return Uint8Array.from(value.match(/../g), byte => parseInt(byte, 16));
}
function hex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}
async function sha(...parts) {
  const size = parts.reduce((sum, part) => sum + part.length, 0);
  const input = new Uint8Array(size);
  let index = 0;
  for (const part of parts) {
    input.set(part, index);
    index += part.length;
  }
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', input)));
}
async function leafHash(index, record) {
  const bytes = unhex(record);
  requireValue(bytes.length <= 65535, 'Layer too large');
  return sha(Uint8Array.of(0), unhex(problem.definitionSha256), unhex(headerHex),
    Uint8Array.of(index, bytes.length >> 8, bytes.length & 255), bytes);
}
const branchHash = (left, right) => sha(Uint8Array.of(1), unhex(left), unhex(right));

function splitRecipe(recipe) {
  const bytes = unhex(recipe);
  requireValue(hex(bytes.slice(0, 3)) === headerHex, 'Unexpected recipe header');
  const records = [];
  let offset = 3;
  while (records.length < leaves) {
    requireValue(offset + 7 <= bytes.length, 'Missing layer header');
    const count = 7 + (bytes[offset] === 3 ? bytes[offset + 6] : 0);
    requireValue(offset + count <= bytes.length, 'Incomplete layer');
    records.push(hex(bytes.subarray(offset, offset + count)));
    offset += count;
  }
  requireValue(offset === bytes.length, 'Unexpected trailing record');
  return records;
}

function rewriteCaption(record, edit) {
  const raw = unhex(record);
  const next = encode.encode(edit.after);
  requireValue(raw[0] === 3 && decode.decode(raw.subarray(7)) === edit.before, 'Original caption differs');
  requireValue(next.length >= 1 && next.length <= 40 && next.every(b => b >= 32 && b <= 126 && ![38,60,62].includes(b)), 'Invalid replacement caption');
  requireValue(5 * raw[5] >= 2 * raw[1] * next.length, 'Replacement exceeds its print box');
  return hex(raw.subarray(0, 6)) + hex(Uint8Array.of(next.length)) + hex(next);
}
async function fullTree(records) {
  const tree = Array(2 * leaves).fill(null);
  await Promise.all(records.map(async (record, pos) => { tree[leaves + pos] = await leafHash(pos, record); }));
  for (let i = leaves - 1; i > 0; i--) tree[i] = await branchHash(tree[2*i], tree[2*i+1]);
  return tree;
}
async function archive() {
  const original = splitRecipe(problem.originalRecipeHex);
  requireValue(await sha(unhex(problem.originalRecipeHex)) === problem.originalRecipeSha256, 'Source recipe digest mismatch');
  const revised = original.slice();
  for (const edit of problem.edits) revised[edit.index] = rewriteCaption(original[edit.index], edit);
  const [oldTree, newTree] = await Promise.all([fullTree(original), fullTree(revised)]);
  return {layers: leaves, changed: problem.edits.map(e => e.index), oldRoot: oldTree[1], newRoot: newTree[1],
    oldRecipeSha256: problem.originalRecipeSha256, newRecipeSha256: await sha(unhex(headerHex + revised.join(''))),
    oldTree, records: problem.edits.map(({index}) => ({index, before:original[index], after:revised[index]}))};
}

// Enumerate the partitions by splitting binary subtrees. Every untouched subtree may be disclosed
// once or split; changed leaves contribute no witness. The order is deterministic.
function enumerate(node, start, width, mask) {
  if (width === 1) return mask & (1 << start) ? [[]] : [[node]];
  const half = width / 2;
  const left = enumerate(2*node, start, half, mask);
  const right = enumerate(2*node+1, start+half, half, mask);
  const partitions = left.flatMap(a => right.map(b => [...a, ...b]));
  const interval = ((1 << width) - 1) << start;
  if ((mask & interval) === 0) partitions.push([node]);
  return partitions;
}
const editedMask = problem.edits.reduce((m, e) => m | (1 << e.index), 0);

// Independent lower bound: start from disclosed leaf positions and walk upward. At each level
// every missing sibling of a known path represents one disjoint, irreducible witness obligation.
function requiredSiblings(mask) {
  let known = new Set();
  for (let i=0; i<leaves; i++) if (mask & (1<<i)) known.add(leaves+i);
  const boundary = [];
  for (let level=0; level<depth; level++) {
    const next = new Set();
    for (const node of known) {
      if (!known.has(node ^ 1)) boundary.push(node ^ 1);
      next.add(node >> 1);
    }
    known = next;
  }
  return boundary.sort((a,b)=>a-b);
}

function makeProof(data, nodes) {
  return {edits: data.records, witness: nodes.map(node => ({node, digest: data.oldTree[node]}))};
}

// A reader needs the two public commitments, edited positions and witness only.
// No undeclared layers or archive tree can be accessed by this verifier.
export async function verifyProof(proof, roots, indices = problem.edits.map(e => e.index)) {
  requireValue(digestHex.test(roots.oldRoot) && digestHex.test(roots.newRoot), 'Bad root encoding');
  requireValue(Array.isArray(proof.edits) && Array.isArray(proof.witness) &&
    proof.edits.length === indices.length && proof.witness.length <= leaves && indices.length > 0 && indices.length <= leaves, 'Wrong proof sizes');
  let mask=0;
  const slots = new Map();
  for (const [i, edit] of proof.edits.entries()) {
    const index = edit.index;
    requireValue(index === indices[i] && Number.isInteger(index) && index >= 0 && index < leaves &&
      !(mask & (1<<index)), 'Wrong or repeated edit position');
    requireValue(edit.before !== edit.after && typeof edit.before === 'string' && typeof edit.after === 'string' &&
      edit.before.length <= 94 && edit.after.length <= 94, 'Invalid changed record');
    const [before, after] = await Promise.all([leafHash(index,edit.before),leafHash(index,edit.after)]);
    slots.set(leaves+index, [before,after]); mask |= 1<<index;
  }
  for (const {node,digest} of proof.witness) {
    requireValue(Number.isInteger(node) && node > 1 && node < 2*leaves && digestHex.test(digest) && !slots.has(node),'Bad witness node');
    slots.set(node,[digest,digest]);
  }
  for (let node=leaves-1; node > 0; node--) {
    const left=slots.get(2*node), right=slots.get(2*node+1);
    if (left || right) {
      requireValue(left && right && !slots.has(node), 'Witness is incomplete or overlapping');
      slots.set(node,await Promise.all([branchHash(left[0],right[0]),branchHash(left[1],right[1])]));
    }
  }
  const root=slots.get(1);
  requireValue(root && root[0] === roots.oldRoot && root[1] === roots.newRoot, 'Root mismatch');
  return true;
}

export const stageIds = ['archive','baseline','solve','verify','certify'];
export async function runProofStage(stage, previousOutputs = {}, runMeta = {}) {
  if (stage === 'archive') {
    const output = await archive();
    return {output,worker:'archivist',kind:'started',summary:'Matched the published 109-byte Captionist recipe and committed eight ordered layers before and after the two caption edits.'};
  }
  const source = previousOutputs.archive;
  requireValue(source?.layers === leaves, 'Archive stage required');
  if (stage === 'baseline') {
    const frontier = [];
    for (let i=0; i<leaves; i++) if (!(editedMask & (1<<i))) frontier.push(leaves+i);
    await verifyProof(makeProof(source,frontier),source);
    return {output:{bytes:frontier.length*32,nodes:frontier.length,frontier},worker:'solver',kind:'baseline',summary:'Reconstructed both roots using one digest per untouched layer: six digests, 192 witness bytes.'};
  }
  if (stage === 'solve') {
    const partitions = enumerate(1,0,leaves,editedMask);
    requireValue(previousOutputs.baseline?.bytes === 192, 'Verified baseline required');
    const frontier = partitions.reduce((best, candidate) => candidate.length < best.length ? candidate : best);
    const frontierSizes = {};
    for (const group of partitions) frontierSizes[group.length] = (frontierSizes[group.length] || 0) + 1;
    return {output:{bytes:32*frontier.length,nodes:frontier.length,frontier,feasibleFrontiers:partitions.length,frontierSizes},
      worker:'solver',kind:'candidate',summary:'Enumerated all ten allowed partitions. Combining original layers 1–4 and 5–6 produced a two-digest candidate.'};
  }
  if (stage === 'verify') {
    const solution = previousOutputs.solve;
    requireValue(Array.isArray(solution?.frontier),'Candidate required');
    const proof = makeProof(source,solution.frontier);
    await verifyProof(proof,source);
    const lowerBound = requiredSiblings(editedMask);
    requireValue(lowerBound.length === solution.frontier.length,'Candidate does not attain independent bound');
    let masksChecked=0;
    for (let mask=1; mask<=allLeaves; mask++) {
      const min = Math.min(...enumerate(1,0,leaves,mask).map(v=>v.length));
      requireValue(requiredSiblings(mask).length === min,'Independent count disagrees');
      masksChecked++;
    }
    return {output:{masksChecked,optimalNodes:lowerBound.length,requiredNodes:lowerBound,proof},worker:'verifier',
      kind:'check',summary:'Rebuilt both committed roots with only the disclosed records and witness. An independent boundary count agreed with exhaustive search for all 255 nonempty edit masks.'};
  }
  if (stage === 'certify') {
    const {baseline,solve,verify} = previousOutputs;
    requireValue(verify?.masksChecked === allLeaves, 'Independent verification required');
    await verifyProof(verify.proof,source);
    const receipt = {schema:'strata.remix-witness.receipt/1',problemId:problem.id,
      originalRecipeSha256:source.oldRecipeSha256,modeledRecipeSha256:source.newRecipeSha256,oldRoot:source.oldRoot,newRoot:source.newRoot,
      baselineBytes:baseline.bytes,bestBytes:solve.bytes,savedBytes:baseline.bytes-solve.bytes,optimalNodes:verify.optimalNodes,
      masksChecked:verify.masksChecked,feasibleFrontiers:solve.feasibleFrontiers,frontier:solve.frontier,proof:verify.proof};
    const receiptSha256=await sha(encode.encode(JSON.stringify(receipt)));
    return {output:{...receipt,receiptSha256},worker:'verifier',kind:'sealed',summary:'Sealed a 64-byte auxiliary witness. The same two subtree digests preserve the six untouched layers under both roots.'};
  }
  throw Error('Unknown stage: '+stage);
}

// executeStage can run the same jobs in separate processes. The default runs locally.
export async function runRound({onEvent,executeStage=runProofStage,runId=crypto.randomUUID()}={}) {
  const outputs={},events=[];
  const startedAt=new Date().toISOString();
  for (const stage of stageIds) {
    const {output,worker,kind,summary} = await executeStage(stage,outputs);
    outputs[stage] = output;
    const data = stage === 'archive' ? {layers:output.layers,changed:output.changed,oldRoot:output.oldRoot,newRoot:output.newRoot}
      : stage === 'verify' ? {masksChecked:output.masksChecked,optimalNodes:output.optimalNodes}
      : stage === 'certify' ? {receiptSha256:output.receiptSha256,bestBytes:output.bestBytes} : output;
    const seq = events.length+1;
    const event = {id:seq,seq,at:new Date().toISOString(),role:worker,worker,kind,stage,message:summary,summary,data};
    events.push(event);
    if (onEvent) await onEvent(event);
  }
  return {schema:'strata.proof.round-zero.run/1',runId,problemId:problem.id,status:'sealed',startedAt,
    finishedAt:events.at(-1).at,events,result:outputs.certify};
}
