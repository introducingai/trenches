// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";

interface IPhotoFile {
    function fileInfo(uint256 tokenId) external view returns (
        string memory mimeType, uint256 width, uint256 height,
        uint256 length, bytes32 digest, uint256 pages
    );
    function pageAt(uint256 tokenId, uint256 index) external view returns (address);
    function readPage(uint256 tokenId, uint256 index) external view returns (bytes memory);
}

// The first byte is STOP so arbitrary payload bytes form valid EVM runtime code.
contract PhotoPage {
    constructor(bytes memory payload) {
        require(payload.length != 0 && payload.length <= 24_575);
        bytes memory code = bytes.concat(hex"00", payload);
        assembly ("memory-safe") { return(add(code, 32), mload(code)) }
    }
}

contract ArchivePhoto is ERC721, IPhotoFile {
    uint256 public constant TOKEN = 3001;
    uint256 private constant PAGE_BYTES = 24_575;
    uint256 private immutable pixelWidth;
    uint256 private immutable pixelHeight;
    uint256 private immutable fileLength;
    bytes32 private immutable fileDigest;
    address[] private dataPages;

    constructor(uint256 width, uint256 height, uint256 length, bytes32 digest, address[] memory pages)
        ERC721("Strata Full File Research", "SFFR") {
        require(width != 0 && height != 0 && length != 0);
        require(pages.length == (length + PAGE_BYTES - 1) / PAGE_BYTES);
        for (uint256 i; i < pages.length; ++i) {
            uint256 expected = i + 1 == pages.length ? length - PAGE_BYTES * i : PAGE_BYTES;
            require(pages[i].code.length == expected + 1);
            dataPages.push(pages[i]);
        }
        pixelWidth = width;
        pixelHeight = height;
        fileLength = length;
        fileDigest = digest;
        _mint(msg.sender, TOKEN);
    }

    function supportsInterface(bytes4 id) public view override returns (bool) {
        return id == type(IPhotoFile).interfaceId || super.supportsInterface(id);
    }

    function fileInfo(uint256 tokenId) external view returns (
        string memory, uint256, uint256, uint256, bytes32, uint256
    ) {
        _requireOwned(tokenId);
        return ("image/jpeg", pixelWidth, pixelHeight, fileLength, fileDigest, dataPages.length);
    }

    function pageAt(uint256 tokenId, uint256 index) public view returns (address) {
        _requireOwned(tokenId);
        return dataPages[index];
    }

    function readPage(uint256 tokenId, uint256 index) external view returns (bytes memory payload) {
        address page = pageAt(tokenId, index);
        uint256 size = page.code.length - 1;
        payload = new bytes(size);
        assembly ("memory-safe") { extcodecopy(page, add(payload, 32), 1, size) }
    }
}
