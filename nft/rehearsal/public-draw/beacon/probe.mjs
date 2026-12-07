import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Interface, concat} from 'ethers';
import solc from 'solc';

// The constructor executes the actual library in the target EVM, returns only its
// result, and needs neither a deployed probe nor RPC state-override support.
export function compileBeaconProbe() {
  const source = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import {Evmnet} from "./Evmnet.sol";
contract ProofReader {
    function verify(uint64 round, bytes calldata sig) external view returns (bytes32) {
        return Evmnet.verify(round, sig);
    }
}
contract Probe {
    constructor(uint64 round, bytes memory sig) {
        bytes32 result = (new ProofReader()).verify(round, sig);
        assembly ("memory-safe") { mstore(0, result) return(0, 32) }
    }
}`;
  const config = {language:'Solidity',sources:{'Probe.sol':{content:source}},settings:{
    optimizer:{enabled:true,runs:200},viaIR:true,evmVersion:'shanghai',
    outputSelection:{'Probe.sol':{Probe:['abi','evm.bytecode.object']}}
  }};
  const output = JSON.parse(solc.compile(JSON.stringify(config), {import:path=>({contents:readFileSync(new URL(path,import.meta.url),'utf8')})}));
  assert.deepEqual((output.errors ?? []).filter(e=>e.severity === 'error'), []);
  const artifact = output.contracts['Probe.sol'].Probe;
  const iface = new Interface(artifact.abi);
  return (round, signature) => concat(['0x'+artifact.evm.bytecode.object, iface.encodeDeploy([round,signature])]);
}
