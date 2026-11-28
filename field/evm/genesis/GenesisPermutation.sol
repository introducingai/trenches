// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

/// Allocation only. The caller verifies entropy provenance and fixes custody.
library GenesisPermutation {
    bytes32 private constant PROFILE = keccak256("The Trenches Genesis allocation v1");

    function allocationKey(
        uint256 chainId, address sale, bytes32 catalogueRoot, uint16 sold,
        bytes32 entropy, bool resident
    ) internal pure returns (bytes32) {
        require(sold > 0 && sold <= 4000, "sold");
        return keccak256(abi.encode(PROFILE, chainId, sale, catalogueRoot, sold, entropy, uint8(resident ? 1 : 0)));
    }

    function editionForSeat(uint16 seat, uint16 sold, bytes32 key) internal pure returns (uint16) {
        require(seat > 0 && seat <= sold && sold <= 4000, "seat");
        uint16 x = seat - 1;
        // Only 96 of 4096 values are outside the catalogue. Starting inside bounds
        // this walk to at most 97 evaluations of the 12-bit permutation.
        do {
            uint8 left = uint8(x >> 6);
            uint8 right = uint8(x & 63);
            for (uint8 r; r < 10; ++r) {
                uint8 f = uint8(uint256(keccak256(abi.encodePacked(key, r, right)))) & 63;
                (left, right) = (right, left ^ f);
            }
            x = (uint16(left) << 6) | uint16(right);
        } while (x >= 4000);
        return x + 1;
    }
}
