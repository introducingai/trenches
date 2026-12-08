// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {FinitePress} from "../../press/FinitePress.sol";

/// One-time setup of a new research edition with the published FinitePress runtime.
/// The build checks each initial field against FinitePress's compiler storage layout.
contract RecurringPressSetup {
    bytes32 private edition;
    bytes32 private controllerKeyHash;
    uint16 private cap;
    uint16 private issued;
    uint64 private epoch;

    constructor(bytes32 editionId, bytes32 keyCommitment, uint16 limit) {
        require(block.chainid == 46630, "research chain");
        require(editionId != bytes32(0) && keyCommitment != bytes32(0) && limit != 0, "edition");
        edition = editionId;
        controllerKeyHash = keyCommitment;
        cap = limit;
        epoch = 1;

        bytes memory publishedRuntime = type(FinitePress).runtimeCode;
        assembly ("memory-safe") {
            return(add(publishedRuntime, 0x20), mload(publishedRuntime))
        }
    }
}
