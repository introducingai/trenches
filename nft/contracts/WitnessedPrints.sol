// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {FieldWitnesses} from "./FieldWitnesses.sol";

interface IWitnessedTrench {
    function ownerOf(uint256 tokenId) external view returns (address);
    function council() external view returns (FieldWitnesses);
}

/// Append-only exhibition receipts for one Trench collection. The NFT never calls this ledger.
contract WitnessedPrints is EIP712 {
    string public constant mediaMode = "witnessed";
    IWitnessedTrench public immutable trench;
    FieldWitnesses public immutable council;

    struct Mark {
        uint256 tokenId;
        address holder;
        bytes32 battleId;
        bytes32 roundId;
        bytes32 submissionId;
        bytes32 resultCommitment;
        bytes32 recipeSha256;
        bytes32 imageSha256;
        uint64 epoch;
    }

    bytes32 public constant MARK_TYPEHASH = keccak256(
        "Mark(uint256 tokenId,address holder,bytes32 battleId,bytes32 roundId,bytes32 submissionId,bytes32 resultCommitment,bytes32 recipeSha256,bytes32 imageSha256,uint64 epoch)"
    );
    mapping(bytes32 key => bytes32 signedDigest) public receipt;
    event Witnessed(uint256 indexed tokenId, bytes32 indexed key, bytes32 indexed digest, Mark mark, bytes recipe);

    constructor(IWitnessedTrench collection) EIP712("Strata Witnessed Print", "1") {
        trench = collection;
        council = collection.council();
        require(council.threshold() >= 2, "witness configuration");
    }

    function markDigest(Mark calldata mark) public view returns (bytes32) {
        return _hashTypedDataV4(keccak256(abi.encode(MARK_TYPEHASH, mark)));
    }

    function exhibit(Mark calldata mark, bytes calldata recipe, FieldWitnesses.Approval[] calldata approvals) external {
        require(msg.sender == mark.holder && trench.ownerOf(mark.tokenId) == msg.sender, "trench holder");
        require(recipe.length > 0 && sha256(recipe) == mark.recipeSha256, "layout digest");
        require(mark.imageSha256 != 0 && mark.resultCommitment != 0, "missing evidence");
        bytes32 key = keccak256(abi.encode(mark.tokenId, mark.battleId, mark.roundId, mark.submissionId));
        require(receipt[key] == 0, "already exhibited");
        bytes32 digest = markDigest(mark);
        council.verify(digest, mark.epoch, approvals);
        receipt[key] = digest;
        emit Witnessed(mark.tokenId, key, digest, mark, recipe);
    }
}
