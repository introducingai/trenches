// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {MLDSA} from "./vendor/skale/MLDSA.sol";
import {ML_DSA_65} from "./vendor/skale/IMLDSAVerifier.sol";

/// @notice Cold-key ML-DSA-65 verification over the original message and context.
/// @dev The build specializes single-stream SHAKE-256 while retaining the upstream paired/matrix permutation.
contract StudioShake65 {
    function verifyRaw(bytes calldata publicKey, bytes calldata message, bytes calldata context, bytes calldata signature)
        external view returns (bool)
    {
        return MLDSA.verifyWithContext(ML_DSA_65, publicKey, context, message, signature);
    }

    function verify(bytes calldata publicKey, bytes32 message, bytes calldata signature)
        external view returns (bool)
    {
        return MLDSA.verify(ML_DSA_65, publicKey, abi.encodePacked(message), signature);
    }
}
