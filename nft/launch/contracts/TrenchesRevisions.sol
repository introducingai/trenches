// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

import {ArtworkBytes} from "../../contracts/PrintRenderer.sol";

/// Append-only artwork revisions for Genesis designs. Revision 0 is the sealed birth image in the
/// catalogue and never changes. The steward (the studio's release key or Safe) can only add later
/// revisions, each pointing to the signed Strata release that adopted it. Nothing can be edited or
/// removed, so every revision a collector has seen stays readable forever.
contract TrenchesRevisions {
    error InvalidSlice();

    struct Revision { bytes32 digest; bytes32 release; uint32 length; bool svg; address[] pages; }

    address public immutable steward;
    mapping(address => uint32) public pageLength;
    mapping(bytes32 => address) public pageByDigest;
    mapping(uint8 => mapping(uint16 => Revision[])) private revisions;

    event PageStored(address indexed page, bytes32 indexed digest);
    event RevisionPublished(uint8 indexed kind, uint16 indexed design, uint16 number, bytes32 digest, bytes32 release, bool svg);

    constructor(address releaseSteward) {
        require(releaseSteward != address(0), "steward");
        steward = releaseSteward;
    }
    modifier onlySteward() { require(msg.sender == steward, "steward only"); _; }

    function addPage(bytes calldata payload) external onlySteward returns (address page) {
        bytes32 digest = sha256(payload);
        page = pageByDigest[digest];
        if (page != address(0)) return page;
        page = address(new ArtworkBytes(payload));
        pageLength[page] = uint32(payload.length);
        pageByDigest[digest] = page;
        emit PageStored(page, digest);
    }

    /// release: hash of the signed Strata release statement that adopted this revision.
    function publish(uint8 kind, uint16 design, address[] calldata pages, bool svg, bytes32 release)
        external onlySteward returns (uint16 number) {
        require(kind < 2 && design != 0 && release != bytes32(0), "revision target");
        require(pages.length != 0 && pages.length <= 64, "revision pages");
        Revision[] storage list = revisions[kind][design];
        require(list.length < type(uint16).max - 1, "revision count");
        Revision storage r = list.push();
        for (uint256 i; i < pages.length; ++i) {
            uint32 length = pageLength[pages[i]];
            require(length != 0, "unknown page");
            r.length += length;
            r.pages.push(pages[i]);
        }
        require(r.length >= 45 && r.length <= 262144, "image bounds");
        bytes memory art = _read(r, 0, r.length);
        if (svg) require(bytes5(art) == "<svg " || bytes5(art) == "<?xml", "SVG header");
        else require(bytes8(art) == hex"89504e470d0a1a0a", "PNG header");
        r.digest = sha256(art);
        r.release = release;
        r.svg = svg;
        number = uint16(list.length);
        emit RevisionPublished(kind, design, number, r.digest, release, svg);
    }

    /// Number of published revisions after the birth image.
    function count(uint8 kind, uint16 design) external view returns (uint16) {
        return uint16(revisions[kind][design].length);
    }
    function revisionAt(uint8 kind, uint16 design, uint16 number)
        public view returns (bytes32 digest, bytes32 release, uint32 length, bool svg) {
        require(number != 0 && number <= revisions[kind][design].length, "unknown revision");
        Revision storage r = revisions[kind][design][number - 1];
        return (r.digest, r.release, r.length, r.svg);
    }
    function image(uint8 kind, uint16 design, uint16 number) external view returns (bytes memory) {
        require(number != 0 && number <= revisions[kind][design].length, "unknown revision");
        Revision storage r = revisions[kind][design][number - 1];
        return _read(r, 0, r.length);
    }
    function read(uint8 kind, uint16 design, uint16 number, uint32 offset, uint32 limit)
        external view returns (uint32, bytes memory) {
        require(number != 0 && number <= revisions[kind][design].length, "unknown revision");
        Revision storage r = revisions[kind][design][number - 1];
        if (offset > r.length || limit == 0 || limit > 4096) revert InvalidSlice();
        return (r.length, _read(r, offset, limit));
    }
    function _read(Revision storage r, uint32 offset, uint32 limit) private view returns (bytes memory out) {
        uint256 wanted = r.length - offset;
        if (wanted > limit) wanted = limit;
        out = new bytes(wanted);
        uint256 skip = offset;
        uint256 written;
        for (uint256 i; written < wanted; ++i) {
            address page = r.pages[i];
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
