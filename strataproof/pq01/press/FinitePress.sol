// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

interface IStrataMLDSA65 {
    function verify(bytes calldata publicKey, bytes32 message, bytes calldata signature) external view returns (bool);
}

/// A zero-value research press for Robinhood testnet. Its numbered impressions have no redemption value.
contract FinitePress {
    address public constant VERIFIER = 0xB758993b30a4Ac00dDd45592551a6d35C33388d6;
    bytes32 public constant VERIFIER_CODE = 0xdb5761606475baf94709e61efef0892cb673ce9269261f5590dc213167de2b8f;
    bytes32 public constant RELEASE = keccak256("strata.pq01.expiring-press.v1");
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

    constructor(bytes32 editionId, uint16 limit, bytes memory key, uint48 validAfter, uint48 expiresAt, uint64 nonce, address recipient, bytes memory signature) {
        require(block.chainid == 46630, "research chain");
        require(editionId != 0 && limit >= 2 && recipient != address(0), "edition");
        edition = editionId;
        cap = limit;
        epoch = 1;
        controllerKeyHash = keccak256(key);

        bytes32 a = leaf(0,1,recipient);
        bytes32 b = leaf(1,2,recipient);
        Header memory h = Header(1,nonce,validAfter,expiresAt,2,node(a,b));
        _open(h,key,signature);
        bytes32[] memory proof = new bytes32[](1);
        proof[0] = b;
        _issue(1,nonce,0,1,recipient,proof);
        proof[0] = a;
        _issue(1,nonce,1,2,recipient,proof);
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

    function _authenticate(bytes memory key, bytes32 message, bytes memory signature) private view {
        require(key.length == 1952 && keccak256(key) == controllerKeyHash && signature.length == 3309, "key/signature shape");
        require(VERIFIER.codehash == VERIFIER_CODE, "verifier code");
        require(IStrataMLDSA65(VERIFIER).verify(key,message,signature), "ML-DSA-65");
    }
}
