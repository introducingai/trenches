// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

interface IPreparedMLDSA65 {
    function verifyPrepared(bytes32 publicKeySha256, bytes32 message, bytes calldata signature) external view returns (bool);
}

/// A zero-value research press for Robinhood testnet. Its numbered impressions have no redemption value.
contract PreparedFinitePress {
    // Published ZKNox ML-DSA-65, via the same Strata raw-key adapter as PQ-03.
    // Each address and hash is pinned to an observed Robinhood testnet deployment.
    address public constant VERIFIER = 0xAc6d446337C1251bC71D8798a4687C4cD9AC0B29;
    bytes32 public constant VERIFIER_CODE = 0x469a6145b2189b9af4302770a6157635385a2ecee2313a076104246bca1ee37a;
    address public constant UPSTREAM = 0xf0aeadf7fA86e80F4628f16FD2B8bEd268778ABb;
    bytes32 public constant UPSTREAM_CODE = 0x597c6cd9948aba90166d3958ed42692ace736181cbc11de11968975e7f26f772;
    address public constant KECCAK_HELPER = 0x57F9AA79b410ce950184C581A482518C319D1f0D;
    bytes32 public constant HELPER_CODE = 0x4afb4435879cdf8e50474c7aab2bc3a679caed432550ad6dba64f509309a817b;
    bytes32 public constant RELEASE = keccak256("strata.pq01.expiring-press.zknox.v2");
    bytes32 constant OPEN = keccak256("StrataPressOpenV1");
    bytes32 constant REVOKE = keccak256("StrataPressRevokeEpochV1");
    bytes32 constant ISSUE = keccak256("StrataPressIssueV1");
    bytes32 constant NODE = keccak256("StrataPressNodeV1");
    uint48 public constant MAX_WINDOW = 7 days;

    struct Header {
        uint64 epoch;
        uint64 nonce;
        uint48 validAfter;
        uint48 expiresAt;
        uint8 count;
        bytes32 root;
    }

    struct Batch {
        bytes32 root;
        uint48 validAfter;
        uint48 expiresAt;
        uint8 count;
        uint32 used;
    }

    bytes32 public edition;
    bytes32 public controllerKeyHash;
    uint16 public cap;
    uint16 public issued;
    uint64 public epoch;
    mapping(uint64 => mapping(uint64 => Batch)) public batches;
    mapping(uint16 => address) public recipientOf;

    event Opened(uint64 indexed epoch, uint64 indexed nonce, bytes32 indexed root, bytes32 signedDigest, uint48 validAfter, uint48 expiresAt, uint8 count);
    event Impression(uint64 indexed epoch, uint64 indexed nonce, uint16 indexed number, uint8 index, address recipient);
    event Revoked(uint64 indexed oldEpoch, uint64 indexed newEpoch, bytes32 signedDigest);

    constructor(bytes32 editionId, bytes32 keyCommitment, uint16 limit) {
        require(block.chainid == 46630, "research chain");
        require(editionId != bytes32(0) && keyCommitment != bytes32(0) && limit != 0, "edition");
        _checkVerifierCode();
        edition = editionId;
        controllerKeyHash = keyCommitment;
        cap = limit;
        epoch = 1;
    }

    function leaf(uint8 index, uint16 number, address recipient) public pure returns (bytes32) {
        return keccak256(abi.encode(ISSUE,index,number,recipient));
    }

    function node(bytes32 left, bytes32 right) public pure returns (bytes32) {
        return keccak256(abi.encode(NODE,left,right));
    }

    function openingDigest(Header memory h) public view returns (bytes32) {
        return keccak256(abi.encode(OPEN, RELEASE, block.chainid, address(this), edition, controllerKeyHash, cap, h));
    }

    function revocationDigest(uint64 oldEpoch, uint48 expiresAt) public view returns (bytes32) {
        return keccak256(abi.encode(REVOKE, RELEASE, block.chainid, address(this), edition, controllerKeyHash, cap, oldEpoch, expiresAt));
    }

    function open(Header calldata h, bytes calldata key, bytes calldata signature) external {
        _open(h,key,signature);
    }

    function _open(Header memory h, bytes memory key, bytes memory signature) private {
        require(h.epoch == epoch && h.nonce != 0, "epoch/nonce");
        require(h.count != 0 && h.count <= 32 && h.root != 0, "shape");
        require(h.expiresAt > h.validAfter && h.expiresAt - h.validAfter <= MAX_WINDOW, "window");
        _live(h.validAfter,h.expiresAt);
        Batch storage b = batches[h.epoch][h.nonce];
        require(b.count == 0, "nonce used");
        bytes32 message = openingDigest(h);
        _authenticate(key,message,signature);
        b.root=h.root; b.validAfter=h.validAfter; b.expiresAt=h.expiresAt; b.count=h.count;
        emit Opened(epoch,h.nonce,h.root,message,h.validAfter,h.expiresAt,h.count);
    }

    function revokeEpoch(uint64 oldEpoch, uint48 expiresAt, bytes calldata key, bytes calldata signature) external {
        require(epoch == oldEpoch && block.timestamp < expiresAt, "stale revocation");
        bytes32 message = revocationDigest(oldEpoch,expiresAt);
        _authenticate(key,message,signature);
        epoch = oldEpoch + 1;
        emit Revoked(oldEpoch,epoch,message);
    }

    function issue(uint64 e, uint64 nonce, uint8 index, uint16 number, address recipient, bytes32[] calldata path) external {
        _issue(e,nonce,index,number,recipient,path);
    }

    function _issue(uint64 e, uint64 nonce, uint8 index, uint16 number, address recipient, bytes32[] memory path) private {
        require(e == epoch, "epoch");
        Batch storage b = batches[e][nonce];
        require(index < b.count, "position");
        _live(b.validAfter,b.expiresAt);
        uint32 mask = uint32(1) << index;
        require((b.used & mask) == 0, "claimed");
        require(number != 0 && number <= cap && recipient != address(0) && recipientOf[number] == address(0), "impression");
        uint256 width=1;
        uint256 depth;
        while (width < b.count) { width *= 2; ++depth; }
        require(path.length == depth, "depth");
        bytes32 value = leaf(index,number,recipient);
        uint256 position = index;
        for (uint256 i=0; i<depth; ++i) {
            value = (position & 1) == 0 ? node(value,path[i]) : node(path[i],value);
            position >>= 1;
        }
        require(value == b.root, "membership");
        b.used |= mask;
        recipientOf[number] = recipient;
        ++issued;
        emit Impression(e,nonce,number,index,recipient);
    }

    function _live(uint48 starts, uint48 ends) private view {
        require(block.timestamp >= starts && block.timestamp < ends, "inactive");
    }

    function _checkVerifierCode() private view {
        require(VERIFIER.codehash == VERIFIER_CODE, "verifier code");
        require(UPSTREAM.codehash == UPSTREAM_CODE, "upstream code");
        require(KECCAK_HELPER.codehash == HELPER_CODE, "helper code");
    }

    function _authenticate(bytes memory key, bytes32 message, bytes memory signature) private view {
        require(key.length == 1952 && keccak256(key) == controllerKeyHash && signature.length == 3309, "key/signature shape");
        _checkVerifierCode();
        require(IPreparedMLDSA65(VERIFIER).verifyPrepared(sha256(key),message,signature), "ML-DSA-65");
    }
}
