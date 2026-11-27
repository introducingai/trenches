// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";
import {CutAccount} from "./CutAccount.sol";
import {PrintRenderer} from "./PrintRenderer.sol";

interface IAccountRegistry {
    function createAccount(address implementation,bytes32 salt,uint256 chain,address collection,uint256 id) external returns (address);
}

contract BoundResident is ERC721 {
    address public immutable trench;
    PrintRenderer public immutable renderer;
    event Locked(uint256 tokenId);
    constructor(PrintRenderer renderer_) ERC721("Trenches / Bound Resident Study", "CUT-RES") {
        trench=msg.sender; renderer=renderer_;
    }
    function seat(address desk) external {
        require(msg.sender==trench,"trench");
        _mint(desk,1);
        emit Locked(1);
    }
    function locked(uint256 id) external view returns (bool) { _requireOwned(id); return true; }
    function tokenURI(uint256 id) public view override returns (string memory) { _requireOwned(id); return renderer.residentURI(trench,ownerOf(id)); }
    function _update(address to,uint256 id,address auth) internal override returns (address) {
        require(_ownerOf(id)==address(0),"resident bound");
        return super._update(to,id,auth);
    }
    function supportsInterface(bytes4 id) public view override returns (bool) {
        return id==0xb45a3c0e || super.supportsInterface(id);
    }
}

interface ITrenchReplay {
    struct Impression {
        address maker;
        address authorizedBy;
        uint64 fieldRound;
        uint8 gesture;
        uint8 ink;
        uint256 nonce;
        uint256 deadline;
        bytes32 evidence;
        bytes32 previous;
        bytes32 commitment;
        bytes32 digest;
    }
    function stateCount(uint256 id) external view returns (uint256);
    function transition(uint256 id,uint256 version) external view returns (Impression memory);
    function render(uint256 id,uint256 version) external view returns (bytes memory);
}

/// A free, single-pair conformance specimen. One fixed birth, no sale, randomizer or fungible issuance.
contract TrenchPair is ERC721, EIP712, ReentrancyGuard, ITrenchReplay {
    address public constant REGISTRY = 0x000000006551c19487814612e58FE06813775758;
    string public constant rightsStatement = "Pilot records maker consent and provenance. Copyright is not transferred.";
    bytes32 public constant ACTION_TYPEHASH = keccak256(
        "Hang(uint256 tokenId,uint256 policyVersion,bytes32 previous,uint256 nonce,uint256 deadline,address maker,uint64 fieldRound,uint8 gesture,uint8 ink,bytes32 evidence)"
    );
    uint256 public constant STUDY_EDITION = 3;
    address public immutable opener;
    CutAccount public immutable implementation;
    PrintRenderer public immutable renderer;
    BoundResident public immutable resident;
    address public immutable desk;
    bytes32 public immutable engineHash;
    bytes32 public immutable rightsHash;
    bytes32 public birth;
    uint256 public nonce;
    Impression[] internal prints;
    struct Action {
        uint256 tokenId; uint256 policyVersion; bytes32 previous; uint256 nonce; uint256 deadline;
        address maker; uint64 fieldRound; uint8 gesture; uint8 ink; bytes32 evidence;
    }
    event Opened(uint256 indexed tokenId,address indexed resident,address indexed desk,bytes32 birth);
    event Hung(uint256 indexed tokenId,uint256 indexed version,address indexed maker,bytes32 commitment);
    event MetadataUpdate(uint256 tokenId);

    constructor(bytes memory plan,bytes memory portrait,bytes memory placeTraits,bytes memory characterTraits)
        ERC721("The Trenches / Paired Study","CUT-TEST") EIP712("CSC Trench Wall","1") {
        require(block.chainid == 46630 || block.chainid == 31337,"test network");
        opener=msg.sender;
        renderer=new PrintRenderer(plan,portrait,placeTraits,characterTraits);
        engineHash=sha256(abi.encode(address(renderer).codehash, renderer.packageHash()));
        rightsHash=sha256(bytes(rightsStatement));
        resident=new BoundResident(renderer);
        implementation=new CutAccount();
        desk=IAccountRegistry(REGISTRY).createAccount(address(implementation),bytes32(0),block.chainid,address(this),1);
    }
    function openCut() external nonReentrant {
        require(msg.sender==opener && _ownerOf(1)==address(0),"one rehearsal pair");
        birth=birthCommitment();
        resident.seat(desk);
        _safeMint(msg.sender,1);
        emit Opened(1,address(resident),desk,birth);
    }
    function birthCommitment() internal view virtual returns(bytes32) {
        return keccak256(abi.encode("csc-trenches/1",block.chainid,address(this),uint256(1),STUDY_EDITION,address(resident),desk,engineHash,rightsHash));
    }
    function stateCount(uint256 id) public view virtual returns (uint256) { _requireOwned(id); return prints.length+1; }
    function transition(uint256 id,uint256 version) public view virtual returns (Impression memory) {
        _requireOwned(id);
        require(version>0 && version<=prints.length,"impression");
        return prints[version-1];
    }
    function render(uint256 id,uint256 version) external view virtual returns (bytes memory) {
        require(version<stateCount(id),"version");
        if(version==0) return renderer.render(0,0,0);
        Impression storage p=prints[version-1];
        return renderer.render(version,p.gesture,p.ink);
    }
    function tokenURI(uint256 id) public view virtual override returns (string memory) {
        _requireOwned(id);
        if(prints.length==0) return renderer.trenchURI(0,0,0,address(resident),desk);
        Impression storage p=prints[prints.length-1];
        return renderer.trenchURI(prints.length,p.gesture,p.ink,address(resident),desk);
    }
    function head() public view virtual returns (bytes32) { return prints.length==0 ? birth : prints[prints.length-1].commitment; }
    function actionDigest(Action calldata a) public view returns (bytes32) {
        return _hashTypedDataV4(keccak256(abi.encode(ACTION_TYPEHASH,a)));
    }
    function hang(Action calldata a,bytes calldata ownerSig,bytes calldata makerSig) external virtual nonReentrant {
        address holder=ownerOf(a.tokenId);
        require(a.policyVersion==1 && a.previous==head() && a.nonce==nonce,"stale policy or state");
        require(block.timestamp<=a.deadline && a.maker!=address(0) && a.evidence!=0,"print receipt");
        require(a.gesture>0 && a.gesture<=3 && a.ink<3,"print recipe");
        require(a.fieldRound>(prints.length==0 ? 0 : prints[prints.length-1].fieldRound),"round order");
        bytes32 digest=actionDigest(a);
        require(SignatureChecker.isValidSignatureNow(holder,digest,ownerSig),"owner consent");
        if(a.maker!=holder) require(SignatureChecker.isValidSignatureNow(a.maker,digest,makerSig),"maker consent");
        uint256 version=prints.length+1;
        bytes32 commitment=keccak256(abi.encode(a.previous,version,digest,holder,a.maker,engineHash,rightsHash));
        prints.push(Impression(a.maker,holder,a.fieldRound,a.gesture,a.ink,a.nonce,a.deadline,a.evidence,a.previous,commitment,digest));
        ++nonce;
        emit Hung(a.tokenId,version,a.maker,commitment);
        emit MetadataUpdate(a.tokenId);
    }
    function _update(address to,uint256 id,address auth) internal virtual override returns (address from) {
        require(to!=desk && to!=address(this) && to!=address(resident),"cannot own own trench");
        from=super._update(to,id,auth);
        if(from!=address(0)) ++nonce;
    }
    function supportsInterface(bytes4 id) public view virtual override returns (bool) {
        return id==type(ITrenchReplay).interfaceId || id==0x49064906 || super.supportsInterface(id);
    }
}
