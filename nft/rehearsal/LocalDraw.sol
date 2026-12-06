// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;
import "../contracts/GenesisCustodyPrototype.sol";
import "../../field/evm/genesis/GenesisPermutation.sol";

/// One-seat, zero-price rehearsal with public fixture entropy.
contract LocalDraw {
    GenesisCustodyPrototype public immutable pair;
    bytes32 public immutable catalogue;
    address public recipient;
    uint16 public trenchDesign;
    uint16 public residentDesign;
    uint256 public token;
    bytes32 public birth;
    constructor(FieldWitnesses council, bytes32 root) {
        require(block.chainid == 31337);
        catalogue = root;
        pair = new GenesisCustodyPrototype(council);
    }
    function reserve() external {
        require(recipient == address(0));
        recipient = msg.sender;
    }
    function reveal() external {
        require(recipient != address(0) && trenchDesign == 0);
        bytes32 fixture = keccak256("public rehearsal word");
        trenchDesign = design(fixture, false);
        residentDesign = design(fixture, true);
    }
    function design(bytes32 fixture, bool resident) private view returns (uint16) {
        bytes32 key = GenesisPermutation.allocationKey(block.chainid,address(this),catalogue,1,fixture,resident);
        return GenesisPermutation.editionForSeat(1,1,key);
    }
    function claim() external {
        require(trenchDesign != 0 && token == 0);
        token = pair.openPair(recipient);
        birth = keccak256(abi.encode(block.chainid,address(pair),token,pair.resident(),catalogue,trenchDesign,residentDesign,pair.matrixHead(token)));
    }
}
