// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {CutAccount} from "./CutAccount.sol";
import {IGenesisCustody} from "./IGenesisCustody.sol";

interface IGenesisAccountRegistry {
    function createAccount(address implementation, bytes32 salt, uint256 chain, address collection, uint256 id) external returns(address);
}

contract GenesisBoundResident is ERC721 {
    address public immutable trench;
    event Locked(uint256 tokenId);
    constructor() ERC721("Genesis Resident Prototype","GEN-R") { trench=msg.sender; }
    function seat(uint256 id,address desk) external {
        require(msg.sender==trench,"trench only");
        _mint(desk,id);
        emit Locked(id);
    }
    function locked(uint256 id) external view returns(bool) { _requireOwned(id); return true; }
    function approve(address,uint256) public pure override { revert("resident bound"); }
    function setApprovalForAll(address,bool) public pure override { revert("resident bound"); }
    function _update(address to,uint256 id,address auth) internal override returns(address) {
        require(_ownerOf(id)==address(0)&&to!=address(0),"resident bound");
        return super._update(to,id,auth);
    }
    function supportsInterface(bytes4 id) public view override returns(bool) {
        return id==0xb45a3c0e||super.supportsInterface(id);
    }
}

/// Custody-only prototype, not the production Strata replay or sale contract.
/// Restricts recipients to code-free addresses as a conservative rehearsal policy.
/// This is not a proof against future code deployment or all ownership cycles.
contract GenesisCustodyPrototype is ERC721, ReentrancyGuard, IGenesisCustody {
    address public constant REGISTRY=0x000000006551c19487814612e58FE06813775758;
    address public immutable opener;
    CutAccount public immutable implementation;
    GenesisBoundResident private immutable residents;
    uint256 public nextId=1;
    mapping(uint256=>address) private desks;
    mapping(address=>bool) public isDesk;
    mapping(uint256=>bytes32) private births;
    mapping(uint256=>bytes32[]) private commitments;
    mapping(uint256=>mapping(bytes32=>bool)) public usedEvidence;
    event PrototypeCommitment(uint256 indexed id,uint256 indexed version,bytes32 previous,bytes32 evidence,bytes32 commitment,address holder);
    mapping(uint256=>uint256) public authorizationNonce;
    event PairOpened(uint256 indexed id,address indexed holder,address indexed desk,bytes32 birth);

    constructor() ERC721("Genesis Custody Prototype","GEN-T") {
        require(block.chainid==31337||block.chainid==46630,"test network");
        opener=msg.sender;
        implementation=new CutAccount();
        residents=new GenesisBoundResident();
    }
    function resident() external view returns(address) { return address(residents); }
    function deskOf(uint256 id) external view returns(address) { _requireOwned(id); return desks[id]; }
    function residentIdOf(uint256 id) external view returns(uint256) { _requireOwned(id); return id; }
    function stateCount(uint256 id) external view returns(uint256) { _requireOwned(id); return 1+commitments[id].length; }
    function matrixHead(uint256 id) external view returns(bytes32) { _requireOwned(id); return commitments[id].length==0?births[id]:commitments[id][commitments[id].length-1]; }
    function commitmentAt(uint256 id,uint256 version) external view returns(bytes32) {
        _requireOwned(id);
        return version==0?births[id]:commitments[id][version-1];
    }
    // Owner-only experimental commitment log; not a witnessed Strata impression.
    function appendPrototypeCommitment(uint256 id,bytes32 previous,uint256 nonce,bytes32 evidence) external {
        address holder=ownerOf(id);
        require(msg.sender==holder,"holder only");
        require(evidence!=bytes32(0)&&!usedEvidence[id][evidence],"evidence");
        require(nonce==authorizationNonce[id],"nonce");
        uint256 version=commitments[id].length+1;
        require(previous==(version==1?births[id]:commitments[id][version-2]),"previous");
        bytes32 commitment=keccak256(abi.encode("genesis-prototype-log/1",block.chainid,address(this),id,version,previous,nonce,evidence,holder));
        usedEvidence[id][evidence]=true;
        commitments[id].push(commitment);
        ++authorizationNonce[id];
        emit PrototypeCommitment(id,version,previous,evidence,commitment,holder);
    }
    function openPair(address holder) external nonReentrant returns(uint256 id) {
        require(msg.sender==opener,"opener only");
        require(holder!=address(0)&&holder.code.length==0,"prototype recipient");
        id=nextId++;
        address desk=IGenesisAccountRegistry(REGISTRY).createAccount(address(implementation),bytes32(0),block.chainid,address(this),id);
        require(desk.code.length>0&&!isDesk[desk]&&desk!=holder,"invalid desk");
        (uint256 chain,address collection,uint256 boundId)=CutAccount(payable(desk)).token();
        require(chain==block.chainid&&collection==address(this)&&boundId==id,"desk binding");
        desks[id]=desk;
        isDesk[desk]=true;
        births[id]=keccak256(abi.encode("genesis-custody-prototype/1",block.chainid,address(this),id,address(residents),desk));
        residents.seat(id,desk);
        _safeMint(holder,id);
        require(CutAccount(payable(desk)).owner()==holder,"desk controller");
        emit PairOpened(id,holder,desk,births[id]);
    }
    function _update(address to,uint256 id,address auth) internal override returns(address from) {
        require(to!=address(0)&&to.code.length==0&&!isDesk[to]&&to!=address(this)&&to!=address(residents),"prototype recipient");
        from=super._update(to,id,auth);
        if(from!=address(0)) ++authorizationNonce[id];
    }
    function supportsInterface(bytes4 id) public view override returns(bool) {
        return id==type(IGenesisCustody).interfaceId||super.supportsInterface(id);
    }
}
