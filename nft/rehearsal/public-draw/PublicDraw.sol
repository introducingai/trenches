// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";
import {IGenesisAccountRegistry} from "../../contracts/GenesisCustodyPrototype.sol";
import {CutAccount} from "../../contracts/CutAccount.sol";
import {BatchResident, IBatchResidentArt} from "../batch/BatchArt.sol";
import {CanaryPage} from "../testnet/PairArtCanary.sol";
import {Evmnet} from "./beacon/Evmnet.sol";

/// Immutable verifier created by PublicDraw. Separating the curve arithmetic from the
/// paired token keeps the deployed code and the registry interface independently readable.
contract PublicDrawBeacon {
    function verify(uint64 round, bytes calldata signature) external view returns (bytes32) {
        return Evmnet.verify(round, signature);
    }
}

/// Free testnet draw. The last reservation commits every seat to the same future
/// drand evmnet round. Its authenticated signature remains usable indefinitely.
contract PublicDraw is ERC721, IBatchResidentArt, ReentrancyGuard {
    address public constant REGISTRY = 0x000000006551c19487814612e58FE06813775758;
    bytes32 public constant BEACON_CHAIN_HASH = 0x04f1e9062b8a81f848fded9c12306733282b2727ecced50032187751166ec8c3;
    uint256 public constant BEACON_GENESIS = 1727521075;
    uint256 public constant BEACON_PERIOD = 3;
    uint256 public constant MIN_LEAD = 5 minutes;
    address public immutable curator;
    uint8 public immutable size;
    CutAccount public immutable implementation;
    BatchResident public immutable resident;
    PublicDrawBeacon public immutable beacon;
    struct Span {
        address page;
        uint16 offset;
        uint16 length;
    }
    struct Record {
        uint16 design;
        uint32 prefixLength;
        uint32 svgLength;
        uint32 suffixLength;
        bytes prefix;
        bytes svg;
        bytes suffix;
        bytes32 metadataHash;
        bytes32 imageHash;
    }

    struct RecipeInput {
        uint8 kind;
        uint16 design;
        bytes prefix;
        bytes svg;
        bytes suffix;
        bytes32 metadataHash;
        bytes32 imageHash;
    }

    Span[] private fragments;
    mapping(bytes32 => bool) private knownFragment;
    mapping(uint8 => Record[]) private catalogue;
    mapping(uint8 => mapping(uint16 => bool)) private registered;
    bytes32 public catalogueHash;
    bytes32[] public pageHash;
    bool public frozen;
    bool public revealed;
    uint8 public reserved;
    uint8 public minted;
    uint64 public targetRound;
    uint256 public closedAt;
    bytes32 public randomness;
    bytes32 public seed;
    mapping(uint256 => address) public holders;
    mapping(uint8 => bytes) private drawOrder;
    mapping(uint256 => address) public deskOf;

    event CatalogueSealed(bytes32 indexed digest, uint8 size);
    event Reserved(uint256 indexed tokenId, address indexed recipient);
    event RoundCommitted(uint64 indexed round, uint256 indexed releaseTime, bytes32 indexed catalogue);
    event Revealed(uint64 indexed round, bytes32 randomness, bytes32 seed);
    event PairMinted(uint256 indexed tokenId, address indexed recipient, address desk,
        uint16 trenchDesign, uint16 residentDesign);

    constructor(uint8 poolSize) ERC721("Trenches Gen 0 Testnet Draw", "TGD") {
        require(block.chainid == 46630, "Robinhood testnet only");
        require(poolSize >= 2 && poolSize <= 32, "pool size");
        require(REGISTRY.codehash == 0xda1d5b06e579f9e42e59b00fbc22939896ecb38dc8830d40de0a2508fecd6735, "unexpected registry");
        size = poolSize;
        curator = msg.sender;
        resident = new BatchResident();
        implementation = new CutAccount();
        beacon = new PublicDrawBeacon();
        // Deliberately identical to the v1 cabinet commitment used by the local study.
        catalogueHash = keccak256(abi.encode("trenches/batch-art/1", poolSize));
    }

    modifier whilePacking() {
        require(msg.sender == curator && !frozen, "packing closed");
        _;
    }

    function fragmentCount() external view returns (uint256) { return fragments.length; }

    /// Hashes include fragment boundaries. A resumed uploader can check every page.
    function pageCount() external view returns (uint256) { return pageHash.length; }

    function recordCount(uint8 kind) external view returns (uint256) {
        require(kind < 2, "cabinet");
        return catalogue[kind].length;
    }

    /// The STOP byte at page offset zero makes code-backed media inert. A span always
    /// lies in one page. IDs are assigned in upload order starting at zero.
    function addPage(uint16[] calldata lengths, bytes calldata packed) external whilePacking {
        _addPage(lengths, packed);
    }

    function addPages(uint16[][] calldata lengths, bytes[] calldata packed) external whilePacking {
        require(lengths.length == packed.length && packed.length >= 1 && packed.length <= 3, "page group");
        for (uint256 i; i < packed.length; ++i) _addPage(lengths[i], packed[i]);
    }

    function _addPage(uint16[] calldata lengths, bytes calldata packed) private {
        require(packed.length > 0 && packed.length <= 20_000, "page bounds");
        require(fragments.length + lengths.length <= 65_536, "atlas full");
        address page = address(new CanaryPage(packed));
        uint256 cursor;
        for (uint256 i; i < lengths.length; ++i) {
            uint256 next = cursor + lengths[i];
            require(lengths[i] != 0 && lengths[i] <= 16_000 && next <= packed.length, "fragment bounds");
            bytes32 digest = keccak256(packed[cursor:next]);
            require(!knownFragment[digest], "duplicate fragment");
            knownFragment[digest] = true;
            fragments.push(Span(page, uint16(cursor + 1), lengths[i]));
            cursor = next;
        }
        require(cursor == packed.length, "unreferenced page bytes");
        pageHash.push(keccak256(abi.encode(lengths, packed)));
    }

    function _ref(bytes memory ids, uint256 at) private pure returns (uint16) {
        return uint16(uint8(ids[at])) << 8 | uint16(uint8(ids[at + 1]));
    }

    function _lengthOf(bytes memory ids) private view returns (uint32) {
        require(ids.length != 0 && ids.length % 2 == 0, "packed references");
        uint256 sizeInBytes;
        for (uint256 at; at < ids.length; at += 2) {
            uint16 index = _ref(ids, at);
            require(index < fragments.length, "unknown fragment");
            sizeInBytes += fragments[index].length;
        }
        require(sizeInBytes <= 256_000, "artwork bounds");
        return uint32(sizeInBytes);
    }

    function _expand(bytes memory ids, uint32 byteLength) private view returns (bytes memory out) {
        out = new bytes(byteLength);
        uint256 cursor;
        for (uint256 at; at < ids.length; at += 2) {
            Span memory span = fragments[_ref(ids, at)];
            address page = span.page;
            uint256 offset = span.offset;
            uint256 length = span.length;
            assembly ("memory-safe") {
                extcodecopy(page, add(add(out, 32), cursor), offset, length)
            }
            cursor += length;
        }
    }

    function _metadata(Record memory r, bytes memory image) private view returns (bytes memory) {
        return bytes.concat(_expand(r.prefix, r.prefixLength), bytes(Base64.encode(image)), _expand(r.suffix, r.suffixLength));
    }

    /// Curator supplies the two expected SHA-256 digests from the cabinet. Admission
    /// proves the recipe decodes to those exact SVG and JSON bytes before a seat opens.
    function addRecord(uint8 kind, uint16 design, bytes calldata prefix, bytes calldata svg,
        bytes calldata suffix, bytes32 metadataHash, bytes32 imageHash) external whilePacking {
        _addRecord(kind, design, prefix, svg, suffix, metadataHash, imageHash);
    }

    function addRecords(RecipeInput[] calldata inputs) external whilePacking {
        require(inputs.length >= 1 && inputs.length <= 2, "recipe group");
        for (uint256 i; i < inputs.length; ++i) {
            RecipeInput calldata r = inputs[i];
            _addRecord(r.kind, r.design, r.prefix, r.svg, r.suffix, r.metadataHash, r.imageHash);
        }
    }

    function _addRecord(uint8 kind, uint16 design, bytes calldata prefix, bytes calldata svg,
        bytes calldata suffix, bytes32 metadataHash, bytes32 imageHash) private {
        require(kind < 2 && catalogue[kind].length < size, "catalogue full");
        require(design > 0 && design <= 4000 && !registered[kind][design], "design");
        Record memory r = Record(design, _lengthOf(prefix), _lengthOf(svg), _lengthOf(suffix),
            prefix, svg, suffix, metadataHash, imageHash);
        bytes memory image = _expand(r.svg, r.svgLength);
        require(sha256(image) == imageHash, "SVG digest");
        require(sha256(_metadata(r, image)) == metadataHash, "metadata digest");
        catalogue[kind].push(r);
        registered[kind][design] = true;
        catalogueHash = keccak256(abi.encode(catalogueHash, kind, design, metadataHash, imageHash));
    }

    function seal() external {
        require(!frozen && catalogue[0].length == size && catalogue[1].length == size, "incomplete or sealed");
        frozen = true;
        emit CatalogueSealed(catalogueHash, size);
    }

    function roundTime() public view returns (uint256) {
        if (targetRound == 0) return 0;
        return BEACON_GENESIS + (uint256(targetRound) - 1) * BEACON_PERIOD;
    }

    function reserveMany(uint8 count) external {
        require(frozen && count != 0 && count <= size - reserved, "seats unavailable");
        require(msg.sender.code.length == 0, "testnet EOA recipient");
        uint256 end = uint256(reserved) + count;
        for (uint256 seat = uint256(reserved) + 1; seat <= end; ++seat) {
            holders[seat] = msg.sender;
            emit Reserved(seat, msg.sender);
        }
        reserved = uint8(end);
        if (end == size) {
            // Round 1 occurs at genesis. Round *up* to the first release at or
            // after close + MIN_LEAD, including an exactly aligned release.
            closedAt = block.timestamp;
            uint256 elapsed = closedAt + MIN_LEAD - BEACON_GENESIS;
            targetRound = uint64(1 + (elapsed + BEACON_PERIOD - 1) / BEACON_PERIOD);
            emit RoundCommitted(targetRound, roundTime(), catalogueHash);
        }
    }

    /// There is deliberately no upper time bound, callback, cancellation or replacement round.
    /// The authentic drand signature for this round is public and any account may relay it.
    function reveal(bytes calldata signature) external {
        uint64 round = targetRound;
        require(!revealed && round != 0 && block.timestamp >= roundTime(), "draw not ready");
        randomness = beacon.verify(round, signature);
        seed = keccak256(abi.encode(block.chainid, address(this), catalogueHash, round, randomness));
        for (uint8 kind; kind < 2; ++kind) {
            bytes memory order = new bytes(size);
            for (uint8 i; i < size; ++i) order[i] = bytes1(i);
            for (uint256 upper = size - 1; upper > 0; --upper) {
                uint256 j = uint256(keccak256(abi.encode(seed, kind, upper))) % (upper + 1);
                (order[upper], order[j]) = (order[j], order[upper]);
            }
            drawOrder[kind] = order;
        }
        revealed = true;
        emit Revealed(round, randomness, seed);
    }

    function _record(uint8 kind, uint256 tokenId) private view returns (Record storage) {
        require(revealed && tokenId > 0 && tokenId <= size, "unassigned seat");
        return catalogue[kind][uint8(drawOrder[kind][tokenId - 1])];
    }

    function designIds(uint256 tokenId) public view returns (uint16, uint16) {
        return (_record(0, tokenId).design, _record(1, tokenId).design);
    }

    function artHashes(uint8 kind, uint256 tokenId) external view returns (bytes32, bytes32) {
        require(kind < 2, "cabinet");
        Record storage r = _record(kind, tokenId);
        return (r.metadataHash, r.imageHash);
    }

    function mint(uint256 tokenId) external nonReentrant {
        _mintSeat(tokenId);
    }

    /// A third party may finish every outstanding seat in one transaction.
    /// Each recipient and design remains the one recorded for that seat.
    function mintRemaining() external nonReentrant {
        require(revealed && minted < size, "no mint available");
        for (uint256 tokenId = 1; tokenId <= size; ++tokenId) {
            if (_ownerOf(tokenId) == address(0)) _mintSeat(tokenId);
        }
    }

    function _mintSeat(uint256 tokenId) private {
        (uint16 t, uint16 r) = designIds(tokenId);
        require(_ownerOf(tokenId) == address(0), "already minted");
        address recipient = holders[tokenId];
        address desk = IGenesisAccountRegistry(REGISTRY).createAccount(
            address(implementation), bytes32(0), block.chainid, address(this), tokenId);
        (uint256 chain, address collection, uint256 boundId) = CutAccount(payable(desk)).token();
        require(chain == block.chainid && collection == address(this) && boundId == tokenId, "account binding");
        deskOf[tokenId] = desk;
        resident.seat(tokenId, desk);
        _mint(recipient, tokenId);
        require(CutAccount(payable(desk)).owner() == recipient, "account controller");
        ++minted;
        emit PairMinted(tokenId, recipient, desk, t, r);
    }

    function _uri(uint8 kind, uint256 tokenId) private view returns (string memory) {
        _requireOwned(tokenId);
        Record memory r = _record(kind, tokenId);
        bytes memory image = _expand(r.svg, r.svgLength);
        return string.concat("data:application/json;base64,", Base64.encode(_metadata(r, image)));
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        return _uri(0, tokenId);
    }

    function residentURI(uint256 tokenId) external view returns (string memory) {
        return _uri(1, tokenId);
    }

    function _update(address to, uint256 id, address auth) internal override returns (address) {
        require(to != address(0) && to.code.length == 0, "testnet EOA recipient");
        return super._update(to, id, auth);
    }
}
