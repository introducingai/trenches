// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {BLS} from "./vendor/BLS.sol";

/// Verify the League of Entropy evmnet signature on exactly one uint64 round.
/// Public key and hash-to-curve domain follow randa-mu/bls-solidity EvmnetRegistry.
library Evmnet {
    error InvalidEvmnetProof();

    bytes internal constant DOMAIN = "BLS_SIG_BN254G1_XMD:KECCAK-256_SVDW_RO_NUL_";

    function verify(uint64 round, bytes calldata signature) internal view returns (bytes32) {
        if (round == 0 || signature.length != 64) revert InvalidEvmnetProof();
        BLS.PointG2 memory publicKey = BLS.PointG2(
            [
                uint256(0x0557ec32c2ad488e4d4f6008f89a346f18492092ccc0d594610de2732c8b808f),
                uint256(0x07e1d1d335df83fa98462005690372c643340060d205306a9aa8106b6bd0b382)
            ],
            [
                uint256(0x297d3a4f9749b33eb2d904c9d9ebf17224150ddd7abd7567a9bec6c74480ee0b),
                uint256(0x0095685ae3a85ba243747b1b2f426049010f6b73a0cf1d389351d5aaaa1047f6)
            ]
        );

        bytes memory roundDigest = abi.encodePacked(keccak256(abi.encodePacked(round)));
        (bool valid, bool callSucceeded) = BLS.verifySingle(
            BLS.g1Unmarshal(signature), publicKey, BLS.hashToPoint(DOMAIN, roundDigest)
        );
        if (!callSucceeded || !valid) revert InvalidEvmnetProof();
        return sha256(signature);
    }
}
