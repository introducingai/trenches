// SPDX-License-Identifier: CC0-1.0
pragma solidity ^0.8.24;

/// @notice Proposed PQ-02 extension for collection-integrated, safe PQ transfers.
interface IStrataOwnershipHatch {
    struct TransferRequest {
        uint256 tokenId;
        address from;
        address to;
        uint256 nonce;
        uint256 deadlineBlock;
        bytes receiverData;
        bytes currentPublicKey;
        bytes recipientPublicKey;
        bytes currentSignature;
        bytes recipientSignature;
    }

    event RecipientRegistered(address indexed recipient, bytes32 commitment);
    event OwnershipKeyChanged(uint256 indexed tokenId, bytes32 commitment, uint256 nonce);

    function activationBlock() external view returns (uint256);
    function recipientKey(address account) external view returns (bytes32);
    function pqState(uint256 tokenId) external view returns (bytes32 commitment, uint256 nonce);
    function registerRecipient(bytes calldata publicKey, bytes calldata possession) external;
    function arm(uint256 tokenId, bytes calldata publicKey, bytes calldata possession) external;
    function safeTransferPQ(TransferRequest calldata request) external;
}
