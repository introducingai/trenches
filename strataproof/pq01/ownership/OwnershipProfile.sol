// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";

interface IResearchMLDSA65 {
    function verify(bytes calldata publicKey, bytes32 message, bytes calldata signature) external view returns (bool);
}

/// @notice Disposable conformance collection. A production legacy deployment must authenticate
/// the pre-upgrade owner and import the original ERC-721 state without issuing a second title.
contract OwnershipProfile is ERC721 {
    enum Profile { Trenches, Legacy }
    enum Phase { LegacyGrace, Active, BuyerClaim }
    enum BuyerMode { Prebound, MayEnrollAfterPurchase }
    struct Pair { bytes32 active; bytes32 recovery; }
    struct Position { Pair keys; uint256 nonce; Phase phase; }
    struct Permit { address operator; address to; uint256 lastBlock; BuyerMode mode; }
    struct Recovery { Pair next; uint256 readyAt; }
    bytes32 private constant DOMAIN = keccak256("strata.pq02.ownership/0.2");
    IResearchMLDSA65 private immutable verifier;
    Profile public immutable profile;
    address public immutable issuer;
    uint256 public immutable graceEnd;
    uint256 public immutable recoveryDelay;
    mapping(address holder => Pair keys) public buyerKeys;
    mapping(address holder => bytes32 commitment) public legacyRecovery;
    mapping(uint256 id => Position state) private positions;
    mapping(uint256 id => Permit delivery) public permits;
    mapping(uint256 id => Recovery pending) public recoveries;

    event Enrolled(uint256 indexed id, address indexed owner, bytes32 active, bytes32 recovery);
    event BuyerClaimPending(uint256 indexed id, address indexed buyer, bool prebound);
    event RecoveryQueued(uint256 indexed id, address indexed owner, uint256 readyAt);
    event RecoveryCancelled(uint256 indexed id, uint256 nonce);
    event DeliveryAuthorized(uint256 indexed id, address indexed operator, address to, uint256 lastBlock, BuyerMode mode);
    event DeliveryCancelled(uint256 indexed id, uint256 nonce);
    event BuyerRegistered(address indexed buyer, bytes32 active, bytes32 recovery);
    event LegacyRecoveryCommitted(address indexed holder, bytes32 recovery);

    constructor(Profile p, uint256 end, uint256 delay, address verification)
        ERC721("Strata PQ-02 research", "PQ02") {
        require(delay > 0 && verification.code.length > 0, "configuration");
        require(p == Profile.Trenches ? end == 0 : end > block.number, "grace configuration");
        profile = p; graceEnd = end; recoveryDelay = delay; issuer = msg.sender;
        verifier = IResearchMLDSA65(verification);
    }

    function position(uint256 id) external view returns (Position memory) {
        ownerOf(id);
        return positions[id];
    }

    // Each permitted action has a fixed tag and typed scope. Clients show the corresponding
    // values before signing. Pure ML-DSA-65 signs the resulting 32 bytes, empty context.
    function digest(uint8 tag, address owner, uint256 id, uint256 nonce, bytes32 payload) public view returns (bytes32) {
        return sha256(abi.encode(DOMAIN, tag, block.chainid, address(this), owner, id, nonce, payload));
    }

    function registerBuyer(bytes calldata primary, bytes32 recovery, bytes calldata sig) external {
        require(buyerKeys[msg.sender].active == bytes32(0), "registered");
        Pair memory pair = Pair(sha256(primary), recovery);
        validPair(pair);
        proof(pair.active, primary, sig, digest(1, msg.sender, 0, 0, pairHash(pair)));
        buyerKeys[msg.sender] = pair;
        emit BuyerRegistered(msg.sender, pair.active, pair.recovery);
    }

    function precommitLegacyRecovery(bytes32 recovery) external {
        require(profile == Profile.Legacy && block.number < graceEnd, "outside grace");
        require(recovery != bytes32(0) && legacyRecovery[msg.sender] == bytes32(0), "commitment");
        legacyRecovery[msg.sender] = recovery;
        emit LegacyRecoveryCommitted(msg.sender, recovery);
    }

    function issue(address to, uint256 id) external {
        require(msg.sender == issuer, "issuer");
        if (profile == Profile.Trenches) {
            Pair memory keys = buyerKeys[to];
            validPair(keys);
            positions[id] = Position(keys, 1, Phase.Active);
            emit Enrolled(id, to, keys.active, keys.recovery);
        } else {
            bytes32 recovery = legacyRecovery[to];
            require(block.number < graceEnd && recovery != bytes32(0), "holder recovery required");
            positions[id] = Position(Pair(bytes32(0), recovery), 1, Phase.LegacyGrace);
        }
        _safeMint(to, id);
    }

    function enrollDuringGrace(uint256 id) external {
        address owner = ownerOf(id);
        Position storage s = positions[id];
        require(msg.sender == owner && s.phase == Phase.LegacyGrace && block.number < graceEnd, "outside grace");
        require(recoveries[id].readyAt == 0, "recovering");
        Pair memory keys = buyerKeys[owner];
        validPair(keys);
        require(keys.recovery == s.keys.recovery, "precommitted recovery");
        activate(id, owner, keys);
    }

    function authorizeDelivery(uint256 id, address operator, address to, uint256 lastBlock, BuyerMode mode,
        bytes calldata primary, bytes calldata sig) external {
        address owner = ownerOf(id);
        Position storage s = positions[id];
        require(s.phase == Phase.Active && recoveries[id].readyAt == 0, "not active");
        require(operator != address(0) && block.number <= lastBlock, "delivery scope");
        proof(s.keys.active, primary, sig, digest(2, owner, id, s.nonce, keccak256(abi.encode(operator, to, lastBlock, mode))));
        ++s.nonce;
        permits[id] = Permit(operator, to, lastBlock, mode);
        emit DeliveryAuthorized(id, operator, to, lastBlock, mode);
    }

    /// A holder who loses the classical wallet can still deliver using the active
    /// PQ key, including a replacement obtained through delayed recovery.
    function directDelivery(uint256 id, address to, uint256 lastBlock, BuyerMode mode,
        bytes calldata data, bytes calldata primary, bytes calldata sig) external {
        address owner = ownerOf(id);
        Position storage s = positions[id];
        require(s.phase == Phase.Active && recoveries[id].readyAt == 0, "not active");
        require(to != address(0) && block.number <= lastBlock, "delivery scope");
        bytes32 payload = keccak256(abi.encode(to, lastBlock, mode, sha256(data)));
        proof(s.keys.active, primary, sig, digest(8, owner, id, s.nonce, payload));
        permits[id] = Permit(address(0), to, lastBlock, mode);
        _safeTransfer(owner, to, id, data);
    }

    function cancelDelivery(uint256 id, bytes calldata primary, bytes calldata sig) external {
        Position storage s = positions[id];
        require(permits[id].operator != address(0), "no permit");
        proof(s.keys.active, primary, sig, digest(3, ownerOf(id), id, s.nonce, bytes32(0)));
        ++s.nonce;
        delete permits[id];
        emit DeliveryCancelled(id, s.nonce);
    }

    function _update(address to, uint256 id, address auth) internal override returns (address) {
        address from = _ownerOf(id);
        if (from != address(0)) {
            require(to != address(0) && recoveries[id].readyAt == 0, "delivery unavailable");
            Position storage s = positions[id];
            Pair memory incoming = buyerKeys[to];
            bool withinLegacyGrace = s.phase == Phase.LegacyGrace && block.number < graceEnd;
            if (!withinLegacyGrace) {
                require(s.phase == Phase.Active, "enroll, recover or claim");
                Permit memory p = permits[id];
                require(p.operator == auth && (p.to == address(0) || p.to == to) && block.number <= p.lastBlock, "missing permit");
                require(p.mode == BuyerMode.MayEnrollAfterPurchase || incoming.active != bytes32(0), "prebound buyer required");
            }
            delete permits[id];
            s.phase = Phase.BuyerClaim;
            ++s.nonce;
            s.keys = incoming; // Both old seller credentials and prior approvals cease to authorize this token.
            if (incoming.active == bytes32(0)) s.keys.recovery = legacyRecovery[to];
            emit BuyerClaimPending(id, to, incoming.active != bytes32(0));
        }
        // ERC-721 approval check, owner/balance changes, approval clearing, and Transfer event.
        return super._update(to, id, auth);
    }

    function claim(uint256 id, bytes calldata primary, bytes calldata sig) external {
        address buyer = ownerOf(id);
        Position storage s = positions[id];
        require(s.phase == Phase.BuyerClaim && recoveries[id].readyAt == 0, "not claimable");
        Pair memory keys = s.keys;
        if (keys.active == bytes32(0)) {
            require(msg.sender == buyer, "buyer wallet must bootstrap");
            keys = buyerKeys[buyer];
            require(s.keys.recovery == bytes32(0) || s.keys.recovery == keys.recovery, "precommitted recovery");
        }
        validPair(keys);
        proof(keys.active, primary, sig, digest(4, buyer, id, s.nonce, pairHash(keys)));
        activate(id, buyer, keys);
    }

    function startRecovery(uint256 id, Pair calldata next, uint256 lastBlock,
        bytes calldata backup, bytes calldata sig) external {
        address owner = ownerOf(id);
        Position storage s = positions[id];
        require(block.number <= lastBlock && recoveries[id].readyAt == 0, "recovery unavailable");
        validPair(next);
        proof(s.keys.recovery, backup, sig, digest(5, owner, id, s.nonce, keccak256(abi.encode(next.active, next.recovery, lastBlock))));
        ++s.nonce;
        delete permits[id];
        uint256 ready = block.number + recoveryDelay;
        recoveries[id] = Recovery(next, ready);
        emit RecoveryQueued(id, owner, ready);
    }

    function cancelRecovery(uint256 id, bytes calldata key, bytes calldata sig) external {
        Position storage s = positions[id];
        require(recoveries[id].readyAt != 0, "no recovery");
        bytes32 k = sha256(key);
        require(k == s.keys.active || k == s.keys.recovery, "recovery controller");
        proof(k, key, sig, digest(6, ownerOf(id), id, s.nonce, bytes32(0)));
        ++s.nonce;
        delete recoveries[id];
        emit RecoveryCancelled(id, s.nonce);
    }

    function finishRecovery(uint256 id, bytes calldata primary, bytes calldata sig) external {
        address owner = ownerOf(id);
        Recovery memory pending = recoveries[id];
        require(pending.readyAt != 0 && block.number >= pending.readyAt, "recovery delay");
        proof(pending.next.active, primary, sig, digest(7, owner, id, positions[id].nonce, pairHash(pending.next)));
        delete recoveries[id];
        activate(id, owner, pending.next);
    }

    function activate(uint256 id, address owner, Pair memory keys) private {
        Position storage s = positions[id];
        ++s.nonce; s.phase = Phase.Active; s.keys = keys;
        delete permits[id];
        emit Enrolled(id, owner, keys.active, keys.recovery);
    }
    function validPair(Pair memory keys) private pure {
        require(keys.active != bytes32(0) && keys.recovery != bytes32(0) && keys.active != keys.recovery, "distinct keys required");
    }
    function pairHash(Pair memory keys) private pure returns (bytes32) {
        return keccak256(abi.encode(keys.active, keys.recovery));
    }
    function proof(bytes32 expected, bytes calldata key, bytes calldata sig, bytes32 message) private view {
        require(expected != bytes32(0) && key.length == 1952 && sha256(key) == expected && sig.length == 3309, "key");
        require(verifier.verify(key, message, sig), "signature");
    }
}
