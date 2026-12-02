// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

/// Collection profile, distinct from the single-pair rehearsal ABI.
/// All reads must revert for nonexistent trench IDs.
interface IGenesisCustody {
    function resident() external view returns (address);
    function deskOf(uint256 trenchId) external view returns (address);
    function residentIdOf(uint256 trenchId) external view returns (uint256);
    function stateCount(uint256 trenchId) external view returns (uint256);
    function matrixHead(uint256 trenchId) external view returns (bytes32);
}
