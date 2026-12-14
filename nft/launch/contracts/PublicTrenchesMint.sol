// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IGenesisCustody} from "../../contracts/IGenesisCustody.sol";
import {TrenchDesk} from "./TrenchDesk.sol";
import {TrenchesRevisions} from "./TrenchesRevisions.sol";
import {GenesisBoundResident, IGenesisAccountRegistry} from "../../contracts/GenesisCustodyPrototype.sol";
import {PublicDrawBeacon} from "../../rehearsal/public-draw/PublicDraw.sol";
import {TrenchesPngCatalogue} from "./TrenchesPngCatalogue.sol";
import {TrenchesGround} from "./TrenchesGround.sol";

interface IResidentPicture { function residentURI(uint256 id) external view returns (string memory); }

contract TrenchesResident is GenesisBoundResident {
    function name() public pure override returns (string memory) { return "The Trenches Residents"; }
    function symbol() public pure override returns (string memory) { return "TR-RES"; }
    function tokenURI(uint256 id) public view override returns (string memory) {
        _requireOwned(id);
        return IResidentPicture(trench).residentURI(id);
    }
}

/// The payer reserves a seat before the draw. Attaching a birth key is optional.
/// The birth image is sealed forever (revision 0). Later revisions come only from the append-only
/// revision book, and each holder can follow the latest or pin any revision, including the birth.
contract PublicTrenchesMint is ERC721, TrenchesGround, ReentrancyGuard {
    using Strings for uint256;
    address public constant REGISTRY = 0x000000006551c19487814612e58FE06813775758;
    uint256 private constant BEACON_GENESIS = 1727521075;
    uint256 private constant PERIOD = 3;
    uint256 private constant MIN_LEAD = 300;
    // solc 0.8.30, shared release settings. compile.mjs checks this pin independently.
    bytes32 public constant DESK_CODEHASH = 0xf64cfe5ccf3710ca4d254742cc91f6e88128edd3dfed6071f00d6e904eea8e5e;

    TrenchesResident public immutable resident;
    TrenchDesk public immutable implementation;
    TrenchesRevisions public immutable revisionBook;
    PublicDrawBeacon public immutable beacon;
    address payable public immutable treasury;
    uint96 public immutable price;
    uint48 public immutable closesAt;
    uint48 public immutable refundAt;
    uint64 public immutable targetRound;
    uint256 public immutable roundTime;
    uint16 public immutable capacity;
    uint16 public reserved;
    uint16 public assigned;
    uint16 public minted;
    bool public revealed;
    bytes32 public seed;
    uint256 public proceeds;

    mapping(uint256 => bytes32) public reservedKeyCommitment;
    mapping(uint256 => bytes32) public currentKeyCommitment;
    mapping(uint256 => bool) public refunded;
    mapping(uint256 => address) public nominatedDelivery;
    mapping(uint256 => address) private desks;
    mapping(address => bool) public isDesk;
    mapping(uint8 => mapping(uint16 => uint16)) private permutation;
    /// 0 follows the latest revision; n shows revision n - 1 (so 1 is the birth image).
    mapping(uint256 => mapping(uint8 => uint16)) public pinnedRevision;

    event Reserved(uint256 indexed id, address indexed recipient, bytes32 keyCommitment);
    event DrawRevealed(uint64 indexed round, bytes32 randomness, bytes32 seed);
    event Assigned(uint256 indexed id, uint16 trenchDesign, uint16 residentDesign);
    event DeliveryNominated(uint256 indexed id, address indexed recipient);
    event PairMinted(uint256 indexed id, address indexed recipient, address desk, bytes32 mintKeyCommitment);
    event CurrentKeyChanged(uint256 indexed id, address indexed owner, bytes32 commitment);
    event Refunded(uint256 indexed id, address indexed recipient, uint96 value);
    event Withdrawn(address indexed treasury, uint256 value);
    event RevisionPinned(uint256 indexed id, uint8 indexed kind, uint16 choice);

    constructor(TrenchesPngCatalogue cabinet, bytes memory rightsDocument, uint96 priceWei,
        address payable proceedsAddress, uint48 reservationClose, uint48 refundDeadline,
        TrenchDesk deskImplementation, TrenchesRevisions revisions)
        ERC721("The Trenches", "TRENCH") TrenchesGround(cabinet, rightsDocument) {
        require(REGISTRY.codehash == 0xda1d5b06e579f9e42e59b00fbc22939896ecb38dc8830d40de0a2508fecd6735, "unexpected registry");
        require(address(deskImplementation).codehash == DESK_CODEHASH && address(revisions).code.length != 0, "desk or revisions");
        require(proceedsAddress != address(0) && reservationClose > block.timestamp && reservationClose >= BEACON_GENESIS, "sale parameters");
        targetRound = uint64(1 + (uint256(reservationClose) + MIN_LEAD - BEACON_GENESIS + PERIOD - 1) / PERIOD);
        roundTime = BEACON_GENESIS + (uint256(targetRound) - 1) * PERIOD;
        require(refundDeadline > roundTime, "reveal window");
        refundAt = refundDeadline;
        closesAt = reservationClose;
        treasury = proceedsAddress;
        price = priceWei;
        capacity = cabinet.size();
        implementation = deskImplementation;
        revisionBook = revisions;
        resident = new TrenchesResident();
        beacon = new PublicDrawBeacon();
    }
    function supportsInterface(bytes4 interfaceId) public view override returns (bool) {
        return interfaceId == type(IGenesisCustody).interfaceId || interfaceId == 0x1474acd6 || super.supportsInterface(interfaceId);
    }

    function _commitKey(bytes calldata publicKey) private pure returns (bytes32) {
        require(publicKey.length == 1952, "ML-DSA-65 raw public key length");
        bytes32 commitment = sha256(publicKey);
        require(commitment != bytes32(0), "empty commitment");
        return commitment;
    }
    function _optionalCommitment(bytes calldata publicKey) private pure returns (bytes32) {
        return publicKey.length == 0 ? bytes32(0) : _commitKey(publicKey);
    }
    function reserve() external payable returns (uint256 id) { return _reserve(bytes32(0)); }
    function reserve(bytes calldata publicKey) external payable returns (uint256 id) {
        return _reserve(_optionalCommitment(publicKey));
    }
    function _reserve(bytes32 commitment) private returns (uint256 id) {
        require(block.timestamp < closesAt && reserved < capacity && msg.value == price, "reservation unavailable");
        require(!isDesk[msg.sender], "desk recipient");
        id = ++reserved;
        beneficiary[id] = msg.sender;
        reservedKeyCommitment[id] = commitment;
        emit Reserved(id, msg.sender, commitment);
    }
    function reveal(bytes calldata signature) external {
        require(!revealed && reserved != 0 && block.timestamp >= roundTime && block.timestamp < refundAt, "outside reveal window");
        bytes32 randomness = beacon.verify(targetRound, signature);
        seed = keccak256(abi.encode(block.chainid, address(this), catalogue.catalogueHash(), reserved, randomness));
        revealed = true;
        emit DrawRevealed(targetRound, randomness, seed);
    }
    function _pick(uint8 kind, uint16 index) private returns (uint16) {
        uint256 width = capacity - index;
        // Reject the short range at the start of the uint256 space before reduction.
        uint256 floor = addmod(type(uint256).max, 1, width);
        uint256 valueHash = uint256(keccak256(abi.encode(seed, kind, index)));
        for (uint256 attempt = 1; valueHash < floor; ++attempt)
            valueHash = uint256(keccak256(abi.encode(seed, kind, index, attempt)));
        uint16 selected = index + uint16(valueHash % width);
        uint16 value = permutation[kind][selected];
        uint16 displaced = permutation[kind][index];
        permutation[kind][selected] = displaced == 0 ? index + 1 : displaced;
        return catalogue.designAt(kind, value == 0 ? selected : value - 1);
    }
    function assign(uint16 count) external {
        require(revealed && count != 0 && count <= 64 && assigned < reserved, "assignment unavailable");
        uint256 end = uint256(assigned) + count;
        if (end > reserved) end = reserved;
        while (assigned < end) {
            uint16 index = assigned++;
            uint256 id = uint256(index) + 1;
            trenchDesign[id] = _pick(0, index);
            residentDesign[id] = _pick(1, index);
            emit Assigned(id, trenchDesign[id], residentDesign[id]);
        }
    }
    function mint(uint256 id) external nonReentrant {
        require(nominatedDelivery[id] == address(0), "nominee pending");
        _deliver(id, beneficiary[id], reservedKeyCommitment[id]);
    }
    /// The reserving wallet can recover from an incompatible receiver. The nominated
    /// wallet must personally accept delivery and may supply its own public key.
    function nominateDelivery(uint256 id, address candidate) external {
        require(msg.sender == beneficiary[id] && !refunded[id] && _ownerOf(id) == address(0), "reservation owner only");
        nominatedDelivery[id] = candidate;
        emit DeliveryNominated(id, candidate);
    }
    function acceptDelivery(uint256 id) external nonReentrant { _acceptDelivery(id, bytes32(0)); }
    function acceptDelivery(uint256 id, bytes calldata publicKey) external nonReentrant {
        _acceptDelivery(id, _optionalCommitment(publicKey));
    }
    function _acceptDelivery(uint256 id, bytes32 commitment) private {
        require(nominatedDelivery[id] == msg.sender, "nominee only");
        _deliver(id, msg.sender, commitment);
    }
    function _deliver(uint256 id, address recipient, bytes32 key) private {
        require(id != 0 && id <= assigned && _ownerOf(id) == address(0), "mint unavailable");
        address desk = IGenesisAccountRegistry(REGISTRY).createAccount(address(implementation), bytes32(0), block.chainid, address(this), id);
        (uint256 chain, address collection, uint256 boundId) = TrenchDesk(payable(desk)).token();
        require(chain == block.chainid && collection == address(this) && boundId == id, "invalid desk");
        isDesk[desk] = true;
        desks[id] = desk;
        mintRecipient[id] = recipient;
        mintKeyCommitment[id] = key;
        currentKeyCommitment[id] = key;
        ++minted;
        proceeds += price;
        resident.seat(id, desk);
        emit PairMinted(id, recipient, desk, key);
        emit CurrentKeyChanged(id, recipient, key);
        // All pair fields and the locked Resident exist before the receiver callback;
        // a rejecting wallet rolls back registration, child mint and proceeds together.
        _safeMint(recipient, id);
        require(TrenchDesk(payable(desk)).owner() == ownerOf(id), "desk controller");
    }
    function deskOf(uint256 id) external view returns (address) { _requireOwned(id); return desks[id]; }
    function residentIdOf(uint256 id) external view returns (uint256) { _requireOwned(id); return id; }
    function stateCount(uint256 id) external view returns (uint256) { _requireOwned(id); return 1; }
    function matrixHead(uint256 id) external view returns (bytes32) { return groundOf(id).commitment; }
    function enrollCurrentKey(uint256 id, bytes calldata publicKey) external {
        require(ownerOf(id) == msg.sender, "owner only");
        bytes32 key = _commitKey(publicKey);
        currentKeyCommitment[id] = key;
        emit CurrentKeyChanged(id, msg.sender, key);
    }
    function _update(address to, uint256 id, address auth) internal override returns (address from) {
        require(to != address(this) && to != address(resident) && !isDesk[to], "custody sink");
        from = super._update(to, id, auth);
        if (from != address(0) && from != to) {
            delete currentKeyCommitment[id];
            emit CurrentKeyChanged(id, to, bytes32(0));
        }
    }
    function refund(uint256 id, address payable receiver) external nonReentrant {
        require(!revealed && block.timestamp >= refundAt && beneficiary[id] == msg.sender && !refunded[id] && receiver != address(0), "refund unavailable");
        refunded[id] = true;
        if (price != 0) {
            (bool ok,) = receiver.call{value: price}("");
            require(ok, "refund payment");
        }
        emit Refunded(id, receiver, price);
    }
    function withdraw() external nonReentrant {
        require(revealed && proceeds != 0, "proceeds unavailable");
        uint256 value = proceeds;
        proceeds = 0;
        (bool ok,) = treasury.call{value: value}("");
        require(ok, "treasury payment");
        emit Withdrawn(treasury, value);
    }

    function pinRevision(uint256 id, uint8 kind, uint16 choice) external {
        require(ownerOf(id) == msg.sender && kind < 2, "owner only");
        uint16 design = kind == 0 ? trenchDesign[id] : residentDesign[id];
        require(choice == 0 || choice - 1 <= revisionBook.count(kind, design), "unknown revision");
        pinnedRevision[id][kind] = choice;
        emit RevisionPinned(id, kind, choice);
    }
    function revisionShown(uint256 id, uint8 kind) public view returns (uint16) {
        uint16 choice = pinnedRevision[id][kind];
        if (choice != 0) return choice - 1;
        return revisionBook.count(kind, kind == 0 ? trenchDesign[id] : residentDesign[id]);
    }
    function _image(uint8 kind, uint16 design, uint16 shown) private view returns (string memory) {
        if (shown == 0) return string.concat("data:image/png;base64,", Base64.encode(catalogue.image(kind, design)));
        (,,, bool svg) = revisionBook.revisionAt(kind, design, shown);
        return string.concat(svg ? "data:image/svg+xml;base64," : "data:image/png;base64,",
            Base64.encode(revisionBook.image(kind, design, shown)));
    }
    function _uri(uint8 kind, uint256 id) private view returns (string memory) {
        _requireOwned(id);
        uint16 design = kind == 0 ? trenchDesign[id] : residentDesign[id];
        uint16 shown = revisionShown(id, kind);
        string memory head = string.concat('{"name":"', kind == 0 ? "Trench #" : "Resident #", id.toString(),
            '","attributes":[{"trait_type":"Field design","value":', uint256(design).toString());
        // "Below" is reserved for Season 2: each Trench's underground starts sealed. Its seed is derived
        // off chain as keccak256(abi.encode(seed, "trenches/underground/v1", id)); nothing extra is stored.
        string memory body = string.concat(head, '},{"trait_type":"Revision","value":', uint256(shown).toString(),
            kind == 0 ? '},{"trait_type":"Below","value":"Sealed"}],"image":"' : '}],"image":"',
            _image(kind, design, shown), '"}');
        return string.concat("data:application/json;base64,", Base64.encode(bytes(body)));
    }
    function tokenURI(uint256 id) public view override returns (string memory) { return _uri(0, id); }
    function residentURI(uint256 id) external view returns (string memory) { return _uri(1, id); }
}
