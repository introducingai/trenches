// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

interface IArchivedFile {
    function ownerOf(uint256 tokenId) external view returns (address);
    function fileInfo(uint256 tokenId) external view returns (string memory, uint256, uint256, uint256, bytes32, uint256);
    function pageAt(uint256 tokenId, uint256 i) external view returns (address);
}
interface IPressVerifier {
    function verify(bytes calldata publicKey, bytes32 message, bytes calldata signature) external view returns (bool);
}

contract ArchiveWitness {
    error InvalidSignature();
    error InvalidArchive();
    error AlreadyRecorded();
    bytes32 constant PURPOSE = sha256("strata.archive-file-witness.v1");
    bytes32 constant PRESS_CODE = 0xdb5761606475baf94709e61efef0892cb673ce9269261f5590dc213167de2b8f;
    IArchivedFile public immutable collection;
    IPressVerifier public immutable verifier;
    bytes32 public immutable witnessKey;
    mapping(uint256 => bytes32) public endorsement;
    event FileEndorsed(uint256 indexed tokenId, bytes32 indexed message, bytes32 fileDigest, uint256 bytesChecked);

    constructor(address archive, address press, bytes32 keyId) {
        if (archive.code.length == 0 || press.codehash != PRESS_CODE || keyId == bytes32(0)) revert InvalidArchive();
        collection = IArchivedFile(archive);
        verifier = IPressVerifier(press);
        witnessKey = keyId;
    }

    function endorse(uint256 tokenId, bytes calldata rawKey, bytes calldata signature) external {
        if (endorsement[tokenId] != bytes32(0)) revert AlreadyRecorded();
        if (rawKey.length != 1952 || signature.length != 3309 || sha256(rawKey) != witnessKey) revert InvalidSignature();
        (string memory media, uint256 w, uint256 h, uint256 size, bytes32 expected, uint256 pages) = collection.fileInfo(tokenId);
        // The bounds limit memory expansion and bound the loop for this experimental profile.
        if (size == 0 || size > 1024 * 1024 || pages == 0 || pages > 64 || collection.ownerOf(tokenId) == address(0)) revert InvalidArchive();
        bytes memory contents = new bytes(size);
        bytes memory addresses = new bytes(pages * 32);
        uint256 cursor;
        for (uint256 i; i < pages; ++i) {
            address page = collection.pageAt(tokenId, i);
            uint256 runtimeSize = page.code.length;
            if (runtimeSize <= 1 || runtimeSize > 24_576 || cursor + runtimeSize - 1 > size) revert InvalidArchive();
            uint256 length = runtimeSize - 1;
            assembly ("memory-safe") {
                mstore(add(add(addresses, 32), mul(32, i)), and(page, 0xffffffffffffffffffffffffffffffffffffffff))
                extcodecopy(page, add(add(contents, 32), cursor), 1, length)
            }
            cursor += length;
        }
        bytes32 actual = sha256(contents);
        if (cursor != size || actual != expected) revert InvalidArchive();
        bytes32 statement = sha256(abi.encode(PURPOSE, block.chainid, address(collection), tokenId,
            sha256(bytes(media)), w, h, size, actual, pages, sha256(addresses), witnessKey));
        if (!verifier.verify(rawKey, statement, signature)) revert InvalidSignature();
        endorsement[tokenId] = statement;
        emit FileEndorsed(tokenId, statement, actual, size);
    }
}
