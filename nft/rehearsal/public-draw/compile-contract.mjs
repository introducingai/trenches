import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import solc from 'solc';

const require = createRequire(import.meta.url);
const entry = 'nft/rehearsal/public-draw/PublicDraw.sol';

export function compilePublicDraw() {
  const read = name => readFileSync(name.startsWith('@') ? require.resolve(name) : new URL('../../../' + name, import.meta.url), 'utf8');
  const compiled = JSON.parse(solc.compile(JSON.stringify({
    language: 'Solidity',
    sources: {[entry]: {content: read(entry)}},
    settings: {viaIR: true, evmVersion: 'shanghai', optimizer: {enabled: true, runs: 200},
      outputSelection: {'*': {'*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object', 'evm.deployedBytecode.immutableReferences']}}}
  }), {import: name => ({contents: read(name)})}));
  const errors = (compiled.errors || []).filter(e => e.severity === 'error');
  if (errors.length) throw Error(errors.map(e => e.formattedMessage).join('\n'));
  return {
    PublicDraw: compiled.contracts[entry].PublicDraw,
    PublicDrawBeacon: compiled.contracts[entry].PublicDrawBeacon,
    BatchResident: compiled.contracts['nft/rehearsal/batch/BatchArt.sol'].BatchResident,
    CutAccount: compiled.contracts['nft/contracts/CutAccount.sol'].CutAccount
  };
}
