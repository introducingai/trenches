// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

import {ArtworkBytes} from "../../contracts/PrintRenderer.sol";

/// Both cabinets are write-once after sealing. Every registered page is inert runtime code.
contract TrenchesPngCatalogue {
    error InvalidSlice();

    address public curator = msg.sender;
    bool public frozen;
    bytes32 public catalogueHash = keccak256("trenches/png-catalogue/1");
    mapping(address => uint32) public pageLength;
    mapping(bytes32 => address) public pageByDigest;
    mapping(uint8 => uint16[]) private ids;
    struct Record { uint32 length; bytes32 digest; address[] pages; }
    mapping(uint8 => mapping(uint16 => Record)) private records;
    event PageStored(address indexed page, bytes32 indexed digest);
    event DesignStored(uint8 indexed kind, uint16 indexed design, bytes32 digest, uint32 length);
    event CatalogueSealed(bytes32 indexed digest, uint16 size);

    modifier packing() {
        require(msg.sender == curator && !frozen, "packing closed");
        _;
    }

    function addPage(bytes calldata payload) external packing returns (address page) {
        bytes32 digest = sha256(payload);
        page = pageByDigest[digest];
        if (page != address(0)) return page;
        page = address(new ArtworkBytes(payload));
        pageLength[page] = uint32(payload.length);
        pageByDigest[digest] = page;
        emit PageStored(page, digest);
    }

    function addDesign(uint8 kind, uint16 design, address[] calldata pages) external packing {
        require(kind < 2 && design != 0 && ids[kind].length < 4000, "design bounds");
        Record storage record = records[kind][design];
        require(record.length == 0 && pages.length != 0 && pages.length <= 64, "design pages");
        for (uint256 i; i < pages.length; ++i) {
            uint32 length = pageLength[pages[i]];
            require(length != 0, "unknown page");
            record.length += length;
            record.pages.push(pages[i]);
        }
        require(record.length >= 45 && record.length <= 262144, "image bounds");
        bytes memory png = _read(record, 0, record.length);
        require(bytes8(png) == hex"89504e470d0a1a0a", "PNG header");
        record.digest = sha256(png);
        ids[kind].push(design);
        catalogueHash = keccak256(abi.encode(catalogueHash, kind, design, record.length, record.digest));
        emit DesignStored(kind, design, record.digest, record.length);
    }

    function seal() external packing {
        require(ids[0].length == ids[1].length && ids[0].length != 0, "unequal cabinets");
        frozen = true;
        emit CatalogueSealed(catalogueHash, size());
    }
    function size() public view returns (uint16) { return uint16(ids[0].length); }
    function designAt(uint8 kind, uint16 ordinal) external view returns (uint16) { return ids[kind][ordinal]; }
    function digest(uint8 kind, uint16 design) external view returns (bytes32) { return records[kind][design].digest; }

    function image(uint8 kind, uint16 design) external view returns (bytes memory) {
        Record storage record = records[kind][design];
        return _read(record, 0, record.length);
    }
    function read(uint8 kind, uint16 design, uint32 offset, uint32 limit) external view returns (uint32, bytes memory) {
        Record storage record = records[kind][design];
        if (offset > record.length || limit == 0 || limit > 4096) revert InvalidSlice();
        return (record.length, _read(record, offset, limit));
    }
    function _read(Record storage record, uint32 offset, uint32 limit) private view returns (bytes memory out) {
        uint256 wanted = record.length - offset;
        if (wanted > limit) wanted = limit;
        out = new bytes(wanted);
        uint256 skip = offset;
        uint256 written;
        for (uint256 i; written < wanted; ++i) {
            address page = record.pages[i];
            uint256 sizeInPage = page.code.length - 1;
            if (skip >= sizeInPage) { skip -= sizeInPage; continue; }
            uint256 take = sizeInPage - skip;
            if (take > wanted - written) take = wanted - written;
            assembly ("memory-safe") { extcodecopy(page, add(add(out, 32), written), add(1, skip), take) }
            written += take;
            skip = 0;
        }
    }
}
