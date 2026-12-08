// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {IERC165} from "@openzeppelin/contracts/utils/introspection/IERC165.sol";
import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";

/// @dev Proposed opt-in discovery used by this pilot. ERC-721 does not require this method.
interface IStrataMediaSource {
    function strataMediaResolver() external view returns (address);
}

interface IStrataMediaResolver {
    function mediaOf(address collection, uint256 tokenId) external view returns (
        bytes32 profile, address reader, bytes32 runtimeKeccak256, bytes32 rgbaSha256
    );
}

/// @dev The standalone S1 reader stores its complete decoder and one packet in bytecode.
interface IS1MediaReader {
    function rgba() external view returns (bytes memory);
    function frame(uint256 frameIndex) external view returns (bytes memory);
    function packet() external view returns (bytes memory);
}

contract MediaAdapter is IERC165, IStrataMediaResolver {
    bytes32 public constant PROFILE = keccak256("strata.motion.s1.indexed/1");
    address public immutable collection;

    struct Reference {
        address reader;
        bytes32 runtimeKeccak256;
        bytes32 rgbaSha256;
    }

    mapping(uint256 tokenId => Reference) private references;

    error WrongCollection();
    error UnendorsedResolver();
    error UnregisteredToken();
    error ReaderMismatch();
    error InvalidReference();

    constructor(address issuer, uint256[3] memory tokenIds, Reference[3] memory media) {
        require(IERC165(issuer).supportsInterface(type(IERC721).interfaceId) &&
            IERC165(issuer).supportsInterface(type(IStrataMediaSource).interfaceId), "unsupported source");
        collection = issuer;
        for (uint256 i; i < 3; ++i) {
            uint256 tokenId = tokenIds[i];
            Reference memory ref = media[i];
            if (IERC721(issuer).ownerOf(tokenId) == address(0) || references[tokenId].reader != address(0) ||
                ref.rgbaSha256 == bytes32(0)) revert InvalidReference();
            if (ref.reader.code.length == 0 || ref.reader.codehash != ref.runtimeKeccak256) revert ReaderMismatch();
            references[tokenId] = ref;
        }
    }

    function supportsInterface(bytes4 interfaceId) external pure returns (bool) {
        return interfaceId == type(IERC165).interfaceId || interfaceId == type(IStrataMediaResolver).interfaceId;
    }

    function mediaOf(address source, uint256 tokenId) public view returns (
        bytes32 profile, address reader, bytes32 runtimeKeccak256, bytes32 rgbaSha256
    ) {
        if (source != collection) revert WrongCollection();
        if (IStrataMediaSource(source).strataMediaResolver() != address(this)) revert UnendorsedResolver();
        Reference memory ref = references[tokenId];
        if (ref.reader == address(0)) revert UnregisteredToken();
        if (ref.reader.codehash != ref.runtimeKeccak256) revert ReaderMismatch();
        return (PROFILE, ref.reader, ref.runtimeKeccak256, ref.rgbaSha256);
    }

    function rgbaOf(address source, uint256 tokenId) external view returns (bytes memory pixels) {
        (, address reader,, bytes32 expected) = mediaOf(source, tokenId);
        pixels = IS1MediaReader(reader).rgba();
        require(sha256(pixels) == expected, "RGBA digest mismatch");
    }
}
