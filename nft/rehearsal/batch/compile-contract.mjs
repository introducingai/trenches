import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import solc from 'solc';

const require = createRequire(import.meta.url);
const sourceName = 'nft/rehearsal/batch/BatchArt.sol';

export function compileBatch() {
  const source = name => readFileSync(name.startsWith('@') ? require.resolve(name) : new URL('../../../' + name, import.meta.url), 'utf8');
  const compiled = JSON.parse(solc.compile(JSON.stringify({
    language: 'Solidity', sources: { [sourceName]: {content: source(sourceName)} },
    settings: { viaIR: true, evmVersion: 'shanghai', optimizer: {enabled: true, runs: 200},
      outputSelection: {'*': {'*': ['abi', 'evm.bytecode.object']}} }
  }), {import: name => ({contents: source(name)})}));
  assert.deepEqual((compiled.errors ?? []).filter(d => d.severity === 'error'), []);
  return {BatchArt: compiled.contracts[sourceName].BatchArt,
    BatchResident: compiled.contracts[sourceName].BatchResident,
    CutAccount: compiled.contracts['nft/contracts/CutAccount.sol'].CutAccount};
}
