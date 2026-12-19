// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {f1600Fast170, shake256Any} from "src/ZKNOX_shake_fast.sol";
import {nttFwMont} from "src/ZKNOX_NTT_dilithium_mont.sol";

interface IUpstream65 {
    function f1600Helper() external view returns (address);
    function setKey(bytes calldata expanded) external returns (bytes memory);
    function verify(bytes calldata key, bytes calldata message, bytes calldata signature, bytes calldata context)
        external view returns (bool);
    function verify(bytes calldata key, bytes32 message, bytes calldata signature) external view returns (bytes4);
}

/// Strata compatibility adapter for ZKNox ETHDILITHIUM 4c370bb.
/// The unmodified upstream verifier accepts expanded SSTORE2 keys. PQ-03 supplies
/// raw FIPS 204 keys. This adapter performs the js/mldsa65.js expansion on chain,
/// pays for both SSTORE2 writes, and binds the returned pointers to SHA-256(pk).
contract PriorArt65 {
    IUpstream65 public immutable upstream;
    address public immutable helper;
    mapping(bytes32 => bytes) private keys;

    constructor(IUpstream65 verifier) {
        upstream = verifier;
        helper = verifier.f1600Helper();
        require(helper.codehash == 0x4afb4435879cdf8e50474c7aab2bc3a679caed432550ad6dba64f509309a817b);
    }

    function prepareKey(bytes calldata pk) external returns (bytes32 handle) {
        require(pk.length == 1952);
        handle = sha256(pk);
        if (keys[handle].length != 0) return handle;
        bytes memory tr = shake256Any(pk, 64, helper);
        bytes memory blob = bytes.concat(keyHalf(pk, tr, 0), keyHalf(pk, tr, 3));
        keys[handle] = upstream.setKey(blob);
    }

    function verifyRaw(bytes calldata pk, bytes calldata message, bytes calldata context, bytes calldata signature)
        external view returns (bool)
    {
        bytes memory pointers = keys[sha256(pk)];
        if (pointers.length == 0) return false;
        return upstream.verify(pointers, message, signature, context);
    }

    function verifyPrepared(bytes32 handle, bytes32 message, bytes calldata signature) external view returns (bool) {
        bytes memory pointers = keys[handle];
        if (pointers.length == 0) return false;
        return upstream.verify(pointers, message, signature) == bytes4(keccak256("verify(bytes,bytes32,bytes)"));
    }

    function keyHalf(bytes calldata pk, bytes memory tr, uint256 firstRow) private view returns (bytes memory) {
        uint256[][][] memory aHat = new uint256[][][](3);
        uint256[][] memory t1 = new uint256[][](3);
        for (uint256 i; i < 3; ++i) {
            uint256 row = firstRow + i;
            aHat[i] = new uint256[][](5);
            for (uint256 col; col < 5; ++col) aHat[i][col] = matrixPoly(pk, row, col);
            t1[i] = t1Poly(pk, row);
        }
        return abi.encode(abi.encode(aHat), tr, abi.encode(t1));
    }

    // FIPS 204 RejNTTPoly. SHAKE128 absorbs rho || col || row. Its 168-byte
    // rate is an exact multiple of the three-byte little-endian candidates.
    // Store eight canonical coefficients in each upstream little-endian word.
    function matrixPoly(bytes calldata pk, uint256 row, uint256 col) private view returns (uint256[] memory packed) {
        uint256[25] memory state;
        for (uint256 i; i < 32; ++i) state[i / 8] |= uint256(uint8(pk[i])) << ((i % 8) * 8);
        state[4] = col | (row << 8) | (0x1f << 16);
        state[20] = 0x8000000000000000;
        packed = new uint256[](32);
        uint256 found;
        while (found < 256) {
            f1600Fast170(state, helper);
            assembly ("memory-safe") {
                function laneByte(st, pos) -> b {
                    let lane := mload(add(st, shl(5, shr(3, pos))))
                    b := and(shr(shl(3, and(pos, 7)), lane), 255)
                }
                for { let pos := 0 } and(lt(pos, 168), lt(found, 256)) { pos := add(pos, 3) } {
                    let value := or(laneByte(state, pos), shl(8, laneByte(state, add(pos, 1))))
                    value := or(value, shl(16, and(laneByte(state, add(pos, 2)), 127)))
                    if lt(value, 8380417) {
                        let slot := add(add(packed, 32), shl(5, shr(3, found)))
                        mstore(slot, or(mload(slot), shl(shl(5, and(found, 7)), value)))
                        found := add(found, 1)
                    }
                }
            }
        }
    }

    // FIPS 204 pkDecode and the 2^13 shift, followed by the upstream forward NTT.
    function t1Poly(bytes calldata pk, uint256 row) private pure returns (uint256[] memory packed) {
        uint256[] memory coefficients = new uint256[](256);
        assembly ("memory-safe") {
            let start := add(pk.offset, add(32, mul(row, 320)))
            for { let i := 0 } lt(i, 256) { i := add(i, 1) } {
                let bitPos := mul(i, 10)
                let data := calldataload(add(start, shr(3, bitPos)))
                let pair := or(byte(0, data), shl(8, byte(1, data)))
                let value := and(shr(and(bitPos, 7), pair), 1023)
                mstore(add(add(coefficients, 32), shl(5, i)), shl(13, value))
            }
        }
        nttFwMont(coefficients);
        packed = new uint256[](32);
        assembly ("memory-safe") {
            for { let i := 0 } lt(i, 256) { i := add(i, 1) } {
                let value := mload(add(add(coefficients, 32), shl(5, i)))
                let slot := add(add(packed, 32), shl(5, shr(3, i)))
                mstore(slot, or(mload(slot), shl(shl(5, and(i, 7)), value)))
            }
        }
    }
}
