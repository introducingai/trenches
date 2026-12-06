// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";
import {GenesisBoundResident, IGenesisAccountRegistry} from "../../contracts/GenesisCustodyPrototype.sol";
import {CutAccount} from "../../contracts/CutAccount.sol";

/// Inert data page. The leading STOP byte keeps even arbitrary media bytes non-executable.
contract CanaryPage {
    constructor(bytes memory part) {
        bytes memory runtime = bytes.concat(hex"00", part);
        assembly ("memory-safe") { return(add(runtime, 32), mload(runtime)) }
    }
}

interface ICanaryTrench {
    function residentURI() external view returns (string memory);
    function pairArt() external view returns (uint16, uint16, uint8, uint8, bytes32, bytes32);
}

contract CanaryResident is GenesisBoundResident {
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        return ICanaryTrench(trench).residentURI();
    }
    function pairArt() external view returns (uint16, uint16, uint8, uint8, bytes32, bytes32) {
        return ICanaryTrench(trench).pairArt();
    }
}

/// One fixed pair for zero-price artwork recovery and controller-transfer testing.
contract PairArtCanary is ERC721, ICanaryTrench {
    address public constant REGISTRY = 0x000000006551c19487814612e58FE06813775758;
    uint256 public constant PAGE_SIZE = 16_000;
    address public immutable issuer;
    address public immutable desk;
    CanaryResident public immutable resident;
    uint16 private immutable place;
    uint16 private immutable character;
    bytes32[2] public metadataHash;
    uint32[2] public metadataSize;
    mapping(uint8 => address[]) public pages;

    constructor(uint16 t, uint16 r, bytes32[2] memory hashes, uint32[2] memory sizes)
        ERC721("Trenches Artwork Canary", "TCAN")
    {
        require(block.chainid == 31337 || block.chainid == 46630, "testnet only");
        require(t > 0 && t <= 4000 && r > 0 && r <= 4000, "catalogue range");
        require(sizes[0] > 0 && sizes[1] > 0 && sizes[0] <= 256_000 && sizes[1] <= 256_000, "size");
        issuer = msg.sender;
        place = t;
        character = r;
        metadataHash = hashes;
        metadataSize = sizes;
        resident = new CanaryResident();
        desk = IGenesisAccountRegistry(REGISTRY).createAccount(
            address(new CutAccount()), bytes32(0), block.chainid, address(this), 1
        );
    }

    function pairArt() public view returns (uint16, uint16, uint8, uint8, bytes32, bytes32) {
        return (place, character, 3, 2, metadataHash[0], metadataHash[1]);
    }

    function pageCount(uint8 cabinet) external view returns (uint256) { return pages[cabinet].length; }

    function append(uint8 cabinet, uint256 index, bytes calldata data) external {
        require(msg.sender == issuer && cabinet < 2, "issuer/cabinet");
        require(index == pages[cabinet].length && index * PAGE_SIZE < metadataSize[cabinet], "index");
        uint256 left = metadataSize[cabinet] - index * PAGE_SIZE;
        require(data.length == (left < PAGE_SIZE ? left : PAGE_SIZE), "page length");
        pages[cabinet].push(address(new CanaryPage(data)));
    }

    function metadata(uint8 cabinet) internal view returns (bytes memory output) {
        uint256 size = metadataSize[cabinet];
        require(pages[cabinet].length == (size + PAGE_SIZE - 1) / PAGE_SIZE, "incomplete");
        output = new bytes(size);
        for (uint256 i; i < pages[cabinet].length; ++i) {
            address page = pages[cabinet][i];
            uint256 offset = i * PAGE_SIZE;
            assembly ("memory-safe") {
                extcodecopy(page, add(add(output, 32), offset), 1, sub(extcodesize(page), 1))
            }
        }
    }

    function mint() external {
        require(msg.sender == issuer && _ownerOf(1) == address(0), "mint");
        for (uint8 i; i < 2; ++i) require(sha256(metadata(i)) == metadataHash[i], "record hash");
        resident.seat(1, desk);
        _mint(issuer, 1);
        require(CutAccount(payable(desk)).owner() == issuer, "controller");
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        return string.concat("data:application/json;base64,", Base64.encode(metadata(0)));
    }
    function residentURI() external view returns (string memory) {
        _requireOwned(1);
        return string.concat("data:application/json;base64,", Base64.encode(metadata(1)));
    }

    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        require(to != address(0) && to.code.length == 0, "canary recipient");
        return super._update(to, tokenId, auth);
    }
}
