// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

import {TrenchesPngCatalogue} from "./TrenchesPngCatalogue.sol";

contract PngIdentityPress {
    function render(bytes calldata recipe) external pure returns (bytes memory) { return recipe; }
}

/// Ground-only implementation of the published Strata reader 0.3 ABI.
abstract contract TrenchesGround {
    error UnknownToken(uint256 id);
    error GroundHasNoLayer();
    error UnknownDepth(uint64 depth);
    error UnknownPart(uint8 part);
    error InvalidSlice();

    struct Ground { bytes32 rightsHash; bytes32 policyHash; bytes32 pressHash; bytes32 recipeHash; bytes32 sectionHash; bytes32 commitment; }
    struct Maker { uint8 kind; bytes32 namespace; uint256 id; uint8 role; address wallet; }
    struct Layer { bytes32 parent; bytes32 commitment; bytes32 policyDigest; bytes32 pressHash; bytes32 recipeHash; bytes32 sectionHash; bytes32 evidenceHash; address authorizedBy; address postedBy; Maker maker; }
    struct Namespace { bytes32 id; string key; string idType; uint8 displayWidth; uint8[] roles; string[] labels; }

    TrenchesPngCatalogue public immutable catalogue;
    PngIdentityPress public immutable renderer;
    // solc 0.8.30, shared release settings. compile.mjs checks this pin independently.
    bytes32 public constant CATALOGUE_CODEHASH = 0xccb7e70662fdec94ba316b1394dafedc7fae06a36a9d34b63e14db742a71967c;
    bytes32 public immutable rightsHash;
    bytes32 public immutable pressHash;
    bytes private rights;
    bytes32 public constant readerRevision = keccak256("strata/reader/0.3");
    string private constant DEFINITION = "trenches/png-identity/1. Input: a complete PNG of 45 through 262144 octets. Output: copy every input octet in order, unchanged. MIME: image/png. Solidity: render(bytes) returns (bytes). No dependencies.";

    mapping(uint256 => uint16) public trenchDesign;
    mapping(uint256 => uint16) public residentDesign;
    mapping(uint256 => address) public beneficiary;
    mapping(uint256 => bytes32) public mintKeyCommitment;
    mapping(uint256 => address) public mintRecipient;

    constructor(TrenchesPngCatalogue cabinet, bytes memory rightsDocument) {
        require(address(cabinet).codehash == CATALOGUE_CODEHASH, "unexpected catalogue");
        require(cabinet.frozen() && rightsDocument.length > 0 && rightsDocument.length <= 2048, "unsealed catalogue or missing rights");
        catalogue = cabinet;
        renderer = new PngIdentityPress();
        rights = rightsDocument;
        rightsHash = sha256(rightsDocument);
        pressHash = sha256(_descriptor());
    }
    function _known(uint256 id) internal view {
        if (mintKeyCommitment[id] == bytes32(0)) revert UnknownToken(id);
    }
    function _manifest() private pure returns (bytes memory) { return abi.encode(new address[](0), new bytes32[](0)); }
    function _descriptor() private view returns (bytes memory) {
        return abi.encode("image/png", "trenches/png-identity/1", address(renderer), address(renderer).codehash,
            sha256(_manifest()), sha256(bytes(DEFINITION)));
    }
    function _policy(uint256 id) private view returns (bytes memory) {
        return abi.encode("trenches/genesis-ground/1", abi.encode(beneficiary[id], mintKeyCommitment[id],
            trenchDesign[id], residentDesign[id], catalogue.catalogueHash(), mintRecipient[id]), new Namespace[](0));
    }
    function groundOf(uint256 id) public view returns (Ground memory g) {
        _known(id);
        bytes32 media = catalogue.digest(0, trenchDesign[id]);
        g = Ground(rightsHash, sha256(_policy(id)), pressHash, media, media, bytes32(0));
        g.commitment = keccak256(abi.encode(keccak256("STRATA/1/GROUND"), block.chainid, address(this), id,
            g.rightsHash, g.policyHash, g.pressHash, g.recipeHash, g.sectionHash));
    }
    function stateHead(uint256 id) external view returns (uint64, bytes32) { return (0, groundOf(id).commitment); }
    function layerAt(uint256 id, uint64 depth) external view returns (Layer memory) {
        _known(id);
        if (depth == 0) revert GroundHasNoLayer();
        revert UnknownDepth(depth);
    }
    function partAt(uint256 id, uint64 depth, uint8 part, uint32 offset, uint32 limit)
        external view returns (uint32 total, bytes memory chunk) {
        _known(id);
        if (depth != 0) revert UnknownDepth(depth);
        if (part > 6) revert UnknownPart(part);
        if (limit == 0 || limit > 4096) revert InvalidSlice();
        if (part <= 1) return catalogue.read(0, trenchDesign[id], offset, limit);
        bytes memory data;
        if (part == 2) data = _descriptor();
        else if (part == 3) data = rights;
        else if (part == 4) data = _policy(id);
        else if (part == 5) data = _manifest();
        else data = bytes(DEFINITION);
        total = uint32(data.length);
        if (offset > total) revert InvalidSlice();
        uint32 count = total - offset;
        if (count > limit) count = limit;
        chunk = new bytes(count);
        for (uint256 i; i < count; ++i) chunk[i] = data[offset + i];
    }
}
