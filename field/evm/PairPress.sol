// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {PairRenderer,PlateBytes,IPairBirth} from "./PairRenderer.sol";

abstract contract BirthCollection is ERC721, IPairBirth {
    PairRenderer public immutable renderer;
    bytes32 public immutable rightsHash;
    mapping(uint256 => bytes32) public births;
    mapping(uint256 => address) public birthPlate;
    mapping(uint256 => uint256) public originPartner;
    event MetadataUpdate(uint256 _tokenId);

    constructor(string memory n,string memory symbol_,PairRenderer r,bytes32 rights) ERC721(n,symbol_) {
        renderer=r; rightsHash=rights;
    }
    function _birth(address to,uint256 id,uint256 partner,address partnerCollection,address plate) internal {
        birthPlate[id]=plate;
        originPartner[id]=partner;
        births[id]=keccak256(abi.encode("trenches/pair-study/1",block.chainid,address(this),id,
            partnerCollection,partner,plate.codehash,address(renderer).codehash,rightsHash));
        _safeMint(to,id);
    }
    function supportsInterface(bytes4 iid) public view virtual override returns(bool) {
        return iid==0x49064906 || iid==type(IPairBirth).interfaceId || super.supportsInterface(iid);
    }
}

contract Residents is BirthCollection {
    address public immutable press;
    event Locked(uint256 tokenId);
    event Unlocked(uint256 tokenId);
    constructor(PairRenderer r,bytes32 rights) BirthCollection("Trenches Residents - Study","RES-STUDY",r,rights) {press=msg.sender;}
    modifier onlyPress(){require(msg.sender==press,"press");_;}
    function issue(address to,uint256 id,uint256 trench,address plate) external onlyPress {
        _birth(to,id,trench,press,plate); emit Locked(id);
    }
    function refresh(uint256 id) external onlyPress {emit MetadataUpdate(id);}
    function locked(uint256 id) external view returns(bool){_requireOwned(id);return true;}
    function _update(address to,uint256 id,address auth) internal override returns(address) {
        require(_ownerOf(id)==address(0),"wallet-bound"); return super._update(to,id,auth);
    }
    function supportsInterface(bytes4 iid) public view override returns(bool){return iid==0xb45a3c0e || super.supportsInterface(iid);}
    function tokenURI(uint256 id) public view override returns(string memory) {
        _requireOwned(id); PairPress p=PairPress(press);
        return renderer.uri(birthPlate[id],originPartner[id],p.postedAt(id),p.authored(id),true,0,0);
    }
}

/// Local, free reference. The public fixed seed makes the draw reproducible for tests.
/// A paid drop needs a separate allocation policy with unpredictable, non-selectable entropy.
contract PairPress is BirthCollection, EIP712, ReentrancyGuard {
    struct Receipt {
        bytes32 previous;
        bytes32 commitment;
        bytes32 digest;
        uint256 resident;
        address maker;
        address authorizedBy;
        uint256 nonce;
        uint256 deadline;
        bytes8 cells;
        uint8 ink;
        bytes32 contentHash; // SHA-256 of exact exhibition bytes, zero for a standalone mark.
    }
    bytes32 public constant MARK_TYPEHASH=keccak256("Hang(uint256 trench,uint256 resident,bytes32 previous,uint256 nonce,uint256 deadline,bytes8 cells,uint8 ink)");
    bytes32 public constant EXHIBITION_TYPEHASH=keccak256("HangWithContentHash(uint256 trench,uint256 resident,bytes32 previous,uint256 nonce,uint256 deadline,bytes8 cells,uint8 ink,bytes32 contentHash)");
    event ExhibitionPrint(uint256 indexed trench,uint256 indexed sequence,bytes32 indexed contentHash);
    address public immutable curator;
    Residents public immutable residents;
    uint256 public immutable capacity;
    bytes32 public immutable studySeed;
    uint256 public totalMinted;
    uint256 public loaded;
    mapping(bool=>mapping(uint256=>address)) public catalogue;
    mapping(bool=>mapping(uint256=>uint256)) private bags;
    mapping(uint256=>uint256) public invitation;
    mapping(uint256=>uint256) public occupant;
    mapping(uint256=>uint256) public postedAt;
    mapping(uint256=>uint256) public authored;
    mapping(uint256=>uint256) public nonces;
    mapping(uint256=>Receipt[]) private marks;
    event PairIssued(address indexed recipient,uint256 indexed trench,uint256 indexed resident);
    event Posting(uint256 indexed trench,uint256 indexed resident,bool active);
    event WallMark(uint256 indexed trench,uint256 indexed sequence,uint256 indexed resident,bytes32 commitment);

    constructor(uint256 cap,bytes32 seed,bytes32 rights)
        BirthCollection("The Trenches - Study","CUT-STUDY",new PairRenderer(),rights)
        EIP712("The Trenches Pair Study","1"){
        require(cap>0&&cap<=4000&&rights!=0,"profile");
        capacity=cap; studySeed=seed; curator=msg.sender;
        residents=new Residents(renderer,rights);
    }
    /// Plate IDs are 1-based, unique within each collection. A filled catalogue is immutable.
    function register(bool resident,uint256 id,string calldata prefix,string calldata svgStem) external {
        require(msg.sender==curator&&id>0&&id<=capacity,"catalogue");
        require(catalogue[resident][id]==address(0),"duplicate");
        bytes memory packet=abi.encode(prefix,svgStem);
        require(bytes(prefix).length>0&&bytes(svgStem).length>0&&packet.length<=24575,"plate size");
        catalogue[resident][id]=address(new PlateBytes(packet)); loaded++;
    }
    function _take(bool resident,uint256 remaining) private returns(uint256) {
        uint256 index=1+uint256(keccak256(abi.encode(studySeed,resident,remaining)))%remaining;
        uint256 value=bags[resident][index];
        uint256 tail=bags[resident][remaining];
        bags[resident][index]=tail==0?remaining:tail;
        return value==0?index:value;
    }
    function mintPair() external nonReentrant {
        require(loaded==2*capacity&&totalMinted<capacity,"unavailable");
        uint256 remaining=capacity-totalMinted++;
        uint256 trench=_take(false,remaining); uint256 resident=_take(true,remaining);
        _birth(msg.sender,trench,resident,address(residents),catalogue[false][trench]);
        residents.issue(msg.sender,resident,trench,catalogue[true][resident]);
        emit PairIssued(msg.sender,trench,resident);
    }
    function invite(uint256 trench,uint256 resident) external {
        require(ownerOf(trench)==msg.sender,"owner");
        if(resident!=0) residents.ownerOf(resident);
        invitation[trench]=resident;
    }
    function accept(uint256 trench,uint256 resident) external {
        require(residents.ownerOf(resident)==msg.sender&&invitation[trench]==resident,"invitation");
        require(occupant[trench]==0&&postedAt[resident]==0,"busy");
        delete invitation[trench];occupant[trench]=resident;postedAt[resident]=trench;nonces[trench]++;
        emit Posting(trench,resident,true);emit MetadataUpdate(trench);residents.refresh(resident);
    }
    function vacate(uint256 trench) external {
        uint256 resident=occupant[trench];
        require(resident!=0&&(msg.sender==ownerOf(trench)||msg.sender==residents.ownerOf(resident)),"posting");
        _clear(trench);
    }
    function evictResident(uint256 trenchId) external {
        require(ownerOf(trenchId)==msg.sender && occupant[trenchId]!=0,"trench owner");
        _clear(trenchId);
    }

    function vacateTrench(uint256 residentId) external {
        uint256 trenchId=postedAt[residentId];
        require(residents.ownerOf(residentId)==msg.sender && trenchId!=0,"resident holder");
        _clear(trenchId);
    }

    function _clear(uint256 trench) private {
        delete invitation[trench];nonces[trench]++;
        uint256 resident=occupant[trench];
        if(resident!=0){
            delete occupant[trench];delete postedAt[resident];
            emit Posting(trench,resident,false);emit MetadataUpdate(trench);residents.refresh(resident);
        }
    }
    function _update(address to,uint256 id,address auth) internal override returns(address from){
        from=super._update(to,id,auth);if(from!=address(0))_clear(id);
    }
    function head(uint256 trench) public view returns(bytes32){
        uint256 length=marks[trench].length;return length==0?births[trench]:marks[trench][length-1].commitment;
    }
    function receiptCount(uint256 trench) external view returns(uint256){return marks[trench].length;}
    function receipt(uint256 trench,uint256 index) external view returns(Receipt memory){return marks[trench][index];}
    function hang(uint256 trench,bytes32 previous,uint256 nonce,uint256 deadline,bytes8 cells,uint8 ink,bytes calldata signature) external {
        _hang(trench,previous,nonce,deadline,cells,ink,bytes32(0),signature);
    }

    function hangWithContentHash(uint256 trench,bytes32 previous,uint256 nonce,uint256 deadline,bytes8 cells,uint8 ink,bytes32 contentHash,bytes calldata signature) external {
        require(contentHash!=bytes32(0),"empty exhibition hash");
        _hang(trench,previous,nonce,deadline,cells,ink,contentHash,signature);
    }

    function _hang(uint256 trench,bytes32 previous,uint256 nonce,uint256 deadline,bytes8 cells,uint8 ink,bytes32 contentHash,bytes calldata signature) private {
        address owner=ownerOf(trench);uint256 resident=occupant[trench];
        require(resident!=0&&residents.ownerOf(resident)==msg.sender,"maker");
        require(previous==head(trench)&&nonce==nonces[trench]&&deadline>=block.timestamp,"stale");
        require(cells!=0&&ink<4,"recipe");
        bytes32 actionHash=contentHash==0
            ? keccak256(abi.encode(MARK_TYPEHASH,trench,resident,previous,nonce,deadline,cells,ink))
            : keccak256(abi.encode(EXHIBITION_TYPEHASH,trench,resident,previous,nonce,deadline,cells,ink,contentHash));
        bytes32 digest=_hashTypedDataV4(actionHash);
        require(SignatureChecker.isValidSignatureNow(owner,digest,signature),"authorization");
        uint256 seq=marks[trench].length+1;
        bytes32 commitment=keccak256(abi.encode(previous,seq,digest,owner,rightsHash));
        marks[trench].push(Receipt(previous,commitment,digest,resident,msg.sender,owner,nonce,deadline,cells,ink,contentHash));
        if (contentHash!=0) emit ExhibitionPrint(trench,seq,contentHash);
        nonces[trench]++;authored[resident]++;
        emit WallMark(trench,seq,resident,commitment);emit MetadataUpdate(trench);residents.refresh(resident);
    }
    function tokenURI(uint256 id) public view override returns(string memory){
        _requireOwned(id);uint256 count=marks[id].length;
        bytes8 cells;uint8 ink;
        if(count!=0){Receipt storage m=marks[id][count-1];cells=m.cells;ink=m.ink;}
        return renderer.uri(birthPlate[id],originPartner[id],occupant[id],count,false,cells,ink);
    }
}
