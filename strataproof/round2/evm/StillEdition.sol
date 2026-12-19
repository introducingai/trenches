// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";

interface IPressSignatureVerifier {
    function verify(bytes calldata key, bytes32 message, bytes calldata signature) external view returns (bool);
}

interface IStrataStillV1 {
    struct Record {
        bytes32 statement;
        bytes32 parent;
        bytes32 pixels;
        bytes32 packet;
        bytes32 reader;
        bytes32 signature;
        uint256 width;
        uint256 height;
        uint256 encodedBytes;
    }

    function representationHead(uint256 tokenId) external view returns (uint256 revision, bytes32 statement);
    function representation(uint256 tokenId, uint256 revision) external view returns (Record memory);
    function blob(bytes32 digest) external view returns (bytes memory);
}

contract BytePage {
    constructor(bytes memory chunk) {
        // One leading STOP permits arbitrary image bytes, including those starting in 0xef.
        bytes memory runtime = bytes.concat(hex"00", chunk);
        assembly ("memory-safe") { return(add(runtime, 32), mload(runtime)) }
    }
}

contract StillEdition is ERC721, IStrataStillV1 {
    error BadRevision();
    error ChangedImage();
    error ChangedReader();
    error NoImprovement();
    error BadSignature();
    error BadBlob();
    error UnknownRevision();

    struct Claim {
        uint256 tokenId;
        uint256 revision;
        bytes32 parent;
        uint256 width;
        uint256 height;
        bytes32 pixelSha256;
    }

    struct PageList {
        uint256 length;
        address[] pages;
    }

    bytes32 public constant PURPOSE = sha256("strata.still.representation-issuer.v1");
    uint256 public constant MAX_BLOB_BYTES = 128 * 1024;
    uint256 private constant PAGE_BYTES = 24_575;
    bytes32 private constant VERIFIER_CODEHASH = 0xdb5761606475baf94709e61efef0892cb673ce9269261f5590dc213167de2b8f;
    IPressSignatureVerifier public immutable verifier;
    bytes32 public immutable keyId;
    address public immutable foundingHolder;

    mapping(bytes32 => PageList) private blobs;
    mapping(uint256 => mapping(uint256 => Record)) private history;
    mapping(uint256 => uint256) private latest;
    event RepresentationAccepted(uint256 indexed tokenId, uint256 indexed revision, bytes32 statement, bytes32 parent);

    constructor(address verifierAddress, bytes memory key) ERC721("Strata research photographs", "STILL") {
        if (verifierAddress.codehash != VERIFIER_CODEHASH || key.length != 1952) revert BadSignature();
        verifier = IPressSignatureVerifier(verifierAddress);
        keyId = sha256(key);
        foundingHolder = msg.sender;
        save(keyId, key);
    }

    function supportsInterface(bytes4 interfaceId) public view override(ERC721) returns (bool) {
        return interfaceId == type(IStrataStillV1).interfaceId || super.supportsInterface(interfaceId);
    }

    function representationHead(uint256 id) external view returns (uint256 revision, bytes32 statement) {
        _requireOwned(id);
        revision = latest[id];
        statement = history[id][revision].statement;
    }

    function representation(uint256 id, uint256 revision) external view returns (Record memory) {
        _requireOwned(id);
        if (revision > latest[id]) revert UnknownRevision();
        return history[id][revision];
    }

    function save(bytes32 digest, bytes memory content) private {
        if (content.length == 0 || content.length > MAX_BLOB_BYTES) revert BadBlob();
        PageList storage entry = blobs[digest];
        if (entry.length != 0) return;
        entry.length = content.length;
        for (uint256 offset; offset < content.length; offset += PAGE_BYTES) {
            uint256 count = content.length - offset;
            if (count > PAGE_BYTES) count = PAGE_BYTES;
            bytes memory chunk = new bytes(count);
            assembly ("memory-safe") {
                mcopy(add(chunk, 32), add(add(content, 32), offset), count)
            }
            entry.pages.push(address(new BytePage(chunk)));
        }
    }

    // Storing content never alters NFT ownership, representations or signing authority.
    function stage(bytes calldata content) external returns (bytes32 digest) {
        digest = sha256(content);
        save(digest, content);
    }

    function blob(bytes32 digest) public view returns (bytes memory data) {
        PageList storage entry = blobs[digest];
        if (entry.length == 0) revert BadBlob();
        data = new bytes(entry.length);
        uint256 offset;
        for (uint256 n; n < entry.pages.length; ++n) {
            address page = entry.pages[n];
            uint256 count = page.code.length - 1;
            assembly ("memory-safe") {
                extcodecopy(page, add(add(data, 32), offset), 1, count)
            }
            offset += count;
        }
    }

    function adopt(Claim calldata c, bytes calldata packet, bytes calldata reader, bytes calldata signature) external {
        bool genesis = _ownerOf(c.tokenId) == address(0);
        uint256 encodedBytes = packet.length + reader.length;
        bytes32 readerHash = sha256(reader);
        if (genesis) {
            if (c.revision != 0 || c.parent != bytes32(0) || c.width == 0 || c.height == 0) revert BadRevision();
        } else {
            Record storage prior = history[c.tokenId][latest[c.tokenId]];
            if (c.revision != latest[c.tokenId] + 1 || c.parent != prior.statement) revert BadRevision();
            if (c.width != prior.width || c.height != prior.height || c.pixelSha256 != prior.pixels) revert ChangedImage();
            if (readerHash != prior.reader) revert ChangedReader();
            if (encodedBytes >= prior.encodedBytes) revert NoImprovement();
        }

        bytes32 packetHash = sha256(packet);
        bytes32 statement = sha256(abi.encode(
            PURPOSE, block.chainid, address(this), c.tokenId, c.revision, c.parent, c.width, c.height,
            c.pixelSha256, packetHash, packet.length, readerHash, reader.length, keyId
        ));
        if (signature.length != 3309 || !verifier.verify(blob(keyId), statement, signature)) revert BadSignature();
        save(packetHash, packet);
        save(readerHash, reader);
        bytes32 signatureHash = sha256(signature);
        save(signatureHash, signature);
        history[c.tokenId][c.revision] = Record(statement, c.parent, c.pixelSha256, packetHash, readerHash,
            signatureHash, c.width, c.height, encodedBytes);
        latest[c.tokenId] = c.revision;
        if (genesis) _mint(foundingHolder, c.tokenId);
        emit RepresentationAccepted(c.tokenId, c.revision, statement, c.parent);
    }
}
