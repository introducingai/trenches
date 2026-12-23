import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const required = [
  'nft/package.json', 'nft/package-lock.json', 'nft/scripts/check.mjs', 'nft/test/strata-text.mjs',
  'nft/test/checkpoint.mjs', 'nft/test/market-game-v4.mjs', 'nft/traits/traits.test.mjs',
  'field/package-lock.json', 'strata/winning-print-v2/package.json',
  'strata/winning-print-v2/package-lock.json', 'strata/winning-print-v2/requirements.txt',
  'strata/winning-print-v2/tests/check_reader.py', 'strata/winning-print-v2/tests/check-evm.mjs',
  'strata/winning-print-v2/readers/winning_press.py', 'strata/winning-print-v2/vectors/original-110.json',
  'strata/winning-print-v2/vectors/probes-2.json', 'strata/winning-print-v2/vectors/legacy/captionist-0852.svg',
];
export const fleetRequired = [
  'package.json', 'scripts/check.mjs', 'scripts/build.mjs', 'engine/runner.test.mjs',
  'round0/science/round-zero.test.mjs', 'round1/science/round-one.test.mjs', 'round2/codec/codec.test.mjs',
  'pq01/kyun/shell-isolation.test.mjs', 'pq01/kyun/pq65-key.test.mjs',
  'pq01/ownership/marketplace.test.mjs', 'pq01/recurring/runner/execute.test.mjs',
  'pq01/adoption/conformance/local.mjs', 'pq01/adoption/release/steward.test.mjs',
  'pq03/corpus/check.mjs', 'pq03/match.test.mjs', 'pq03/zknox/local-check.cjs',
].map(path => 'strataproof/' + path);

export function inventory(paths, {baseHadFleet = false, branch = ''} = {}) {
  const tracked = new Set(paths);
  const hasFleet = paths.some(path => path.startsWith('strataproof/'));
  const fleet = hasFleet || baseHadFleet || branch === 'research/strataproof-fleet-v01';
  for (const file of [...required, ...(fleet ? fleetRequired : [])]) {
    if (!tracked.has(file)) throw Error('Missing conformance input: ' + file);
  }
  return {fleet};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = execFileSync('git', ['ls-files', '-z'], {encoding:'utf8'}).split('\0').filter(Boolean);
  const base = process.env.BASE_SHA || '';
  if (base && !/^[0-9a-f]{40}$/.test(base)) throw Error('Invalid event base SHA');
  const baseHadFleet = base && !/^0+$/.test(base) &&
    execFileSync('git', ['ls-tree', '--name-only', base, '--', 'strataproof'], {encoding:'utf8'}).trim() === 'strataproof';
  const {fleet} = inventory(files, {baseHadFleet, branch:process.env.HEAD_BRANCH});
  console.log('NFT and Winning Print conformance are required.');
  console.log(fleet ? 'StrataProof conformance is required.' : 'StrataProof is absent on this ref and its base. Its suite is skipped.');
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'fleet=' + fleet + '\n');
}
