// SPDX-License-Identifier: MIT
// Portions Copyright (c) 2026 Fireblocks Ltd. — MIT
// Port of the 136-byte absorb block from ZKNox ZKNOX_shake_fast.sol (4c370bb).
pragma solidity ^0.8.24;

library ShakeAbsorb {
    uint256 constant _M64_170 = 0xffffffffffffffff;

    /// @dev XOR one 136-byte rate block at memory `ptr` into the sponge state (lanes 0..16).
    function xorRate(uint256 st, uint256 ptr) internal pure {
        assembly ("memory-safe") {
            function grev(w) -> v {
                let a := and(w, 0xff00ff00ff00ff00ff00ff00ff00ff00ff00ff00ff00ff00ff00ff00ff00ff00)
                v := or(shr(8, a), shl(8, xor(w, a)))
                a := and(v, 0xffff0000ffff0000ffff0000ffff0000ffff0000ffff0000ffff0000ffff0000)
                v := or(shr(16, a), shl(16, xor(v, a)))
                a := and(v, 0xffffffff00000000ffffffff00000000ffffffff00000000ffffffff00000000)
                v := or(shr(32, a), shl(32, xor(v, a)))
            }
            let v := grev(mload(ptr))
            mstore(st, xor(mload(st), shr(192, v)))
            mstore(add(st, 32), xor(mload(add(st, 32)), and(shr(128, v), _M64_170)))
            mstore(add(st, 64), xor(mload(add(st, 64)), and(shr(64, v), _M64_170)))
            mstore(add(st, 96), xor(mload(add(st, 96)), and(v, _M64_170)))
            v := grev(mload(add(ptr, 32)))
            mstore(add(st, 128), xor(mload(add(st, 128)), shr(192, v)))
            mstore(add(st, 160), xor(mload(add(st, 160)), and(shr(128, v), _M64_170)))
            mstore(add(st, 192), xor(mload(add(st, 192)), and(shr(64, v), _M64_170)))
            mstore(add(st, 224), xor(mload(add(st, 224)), and(v, _M64_170)))
            v := grev(mload(add(ptr, 64)))
            mstore(add(st, 256), xor(mload(add(st, 256)), shr(192, v)))
            mstore(add(st, 288), xor(mload(add(st, 288)), and(shr(128, v), _M64_170)))
            mstore(add(st, 320), xor(mload(add(st, 320)), and(shr(64, v), _M64_170)))
            mstore(add(st, 352), xor(mload(add(st, 352)), and(v, _M64_170)))
            v := grev(mload(add(ptr, 96)))
            mstore(add(st, 384), xor(mload(add(st, 384)), shr(192, v)))
            mstore(add(st, 416), xor(mload(add(st, 416)), and(shr(128, v), _M64_170)))
            mstore(add(st, 448), xor(mload(add(st, 448)), and(shr(64, v), _M64_170)))
            mstore(add(st, 480), xor(mload(add(st, 480)), and(v, _M64_170)))
            v := grev(mload(add(ptr, 104)))
            mstore(add(st, 512), xor(mload(add(st, 512)), and(v, _M64_170)))
        }
    }
}
