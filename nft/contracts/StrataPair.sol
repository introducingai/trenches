// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

import {TrenchPair} from "./TrenchPair.sol";
import {ArtworkBytes} from "./PrintRenderer.sol";
import {FieldWitnesses} from "./FieldWitnesses.sol";
import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";

interface IVectorPress { function render(bytes calldata recipe) external view returns(bytes memory); }

interface IStrata {
    function strataCount(uint256 id) external view returns(uint256);
    function stratum(uint256 id,uint256 version) external view returns(bytes32 previous,bytes32 commitment,address maker,address authorizedBy,uint64 fieldRound,bytes32 recipeHash);
    function section(uint256 id,uint256 version) external view returns(bytes memory);
    function matrixHead(uint256 id) external view returns(bytes32);
}

/// V2 single-pair test profile. Signers witnessing a result are distinct from
/// the authorizing owner, the gas payer, and a human or resident-agent maker.
contract StrataPair is TrenchPair, IStrata {
    using Strings for uint256;
    uint8 public constant AGENT=0;
    uint8 public constant HUMAN=1;
    bytes32 public constant WINNER_TYPEHASH=keccak256("StrataWinner(uint64 fieldRound,uint32 hostEdition,uint32 originEdition,uint8 role,uint8 makerKind,address maker,bytes16 roundId,bytes32 briefHash,bytes32 receiptHash,bytes32 recipeHash,bytes32 sponsorHash,uint64 epoch,uint256 nonce,bytes32 previous)");
    bytes32 public constant CREDIT_TYPEHASH=keccak256("MakerCredit(bytes32 winnerDigest)");
    struct Winner {
        uint64 fieldRound; uint32 hostEdition; uint32 originEdition; uint8 role; uint8 makerKind; address maker;
        bytes16 roundId; bytes32 briefHash; bytes32 receiptHash; bytes32 recipeHash; bytes32 sponsorHash; uint64 epoch; uint256 nonce; bytes32 previous;
    }
    struct Grant {address runner; uint64 expires; uint64 firstRound; uint64 lastRound; uint16 remaining;}
    struct Creator {uint32 originEdition; uint8 role; uint8 kind; address wallet;}
    IVectorPress public immutable press;
    FieldWitnesses public immutable council;
    bytes32 public immutable pressHash;
    Grant public grant;
    bytes16[] private ids;
    mapping(bytes16=>address) public pageForRound;
    // Immutable page: commitment32 | maker20 | holder20 | fieldRound8 | origin4 |
    // role1 | makerKind1 | receipt32 | attestedDigest32 | nonce8 | recipe.
    uint256 internal constant HEADER=158;
    event RunnerPermission(address indexed holder,address indexed runner,uint64 expires,uint64 firstRound,uint64 lastRound,uint16 remaining);
    event Stratum(uint256 indexed tokenId,uint256 indexed version,bytes16 indexed roundId,Winner winner,address authorizedBy,address postedBy,bytes32 commitment,address page);

    constructor(bytes memory plan,bytes memory portrait,bytes memory placeTraits,bytes memory characterTraits,
        IVectorPress press_,FieldWitnesses council_) TrenchPair(plan,portrait,placeTraits,characterTraits) {
        require(address(press_).code.length>0 && council_.threshold()>=2,"configuration");
        press=press_; council=council_; pressHash=address(press_).codehash;
    }
    function profile() public pure virtual returns(string memory){return "csc-trenches/strata/2";}
    function birthCommitment() internal view override returns(bytes32){
        return keccak256(abi.encode(profile(),super.birthCommitment(),pressHash,address(council)));
    }
    function permitRunner(Grant calldata g) external {
        require(msg.sender==ownerOf(1) && g.runner!=address(0),"holder");
        require(g.expires>block.timestamp && g.expires<=block.timestamp+30 days && g.firstRound>0 &&
            g.lastRound>=g.firstRound && g.remaining>0 && g.remaining<=100,"grant bounds");
        grant=g; emit RunnerPermission(msg.sender,g.runner,g.expires,g.firstRound,g.lastRound,g.remaining);
    }
    function revokeRunner() external {require(msg.sender==ownerOf(1),"holder");clearGrant(msg.sender);}
    function clearGrant(address holder) private {delete grant;emit RunnerPermission(holder,address(0),0,0,0,0);}
    function checkpointContext() external view returns(uint64,uint256,bytes32){return(council.epoch(),nonce,head());}
    function winnerDigest(Winner calldata w) public view returns(bytes32){
        return _hashTypedDataV4(keccak256(abi.encode(WINNER_TYPEHASH,w)));
    }
    function creditDigest(bytes32 witnessDigest) public view returns(bytes32){
        return _hashTypedDataV4(keccak256(abi.encode(CREDIT_TYPEHASH,witnessDigest)));
    }
    function checkpoint(Winner calldata w,bytes calldata recipe,FieldWitnesses.Approval[] calldata approvals,bytes calldata makerSig) external virtual nonReentrant {
        _checkpoint(w,recipe,approvals,makerSig,winnerDigest(w),"");
    }
    function _checkpoint(Winner calldata w,bytes calldata recipe,FieldWitnesses.Approval[] calldata approvals,
        bytes calldata makerSig,bytes32 digest,bytes memory instructions) internal {
        address holder=ownerOf(1);
        if(msg.sender!=holder){
            Grant storage g=grant;
            require(msg.sender==g.runner && g.remaining>0 && block.timestamp<=g.expires &&
                w.fieldRound>=g.firstRound && w.fieldRound<=g.lastRound,"runner grant");
            --g.remaining;
        }
        require(w.epoch==council.epoch() && w.nonce==nonce && w.nonce<=type(uint64).max && w.previous==head(),"stale");
        require(w.hostEdition==STUDY_EDITION && w.roundId!=0 && pageForRound[w.roundId]==address(0) && w.fieldRound>0 &&
            w.briefHash!=0 && w.receiptHash!=0 && w.recipeHash==sha256(recipe) && recipe.length>2 && recipe[0]==0x02,"field result");
        if(ids.length>0){
            address last=pageForRound[ids[ids.length-1]];
            require(w.fieldRound>uint64(uint256(word(last,72))>>192) && sha256(recipeAt(last))!=w.recipeHash,"round order or repeated recipe");
        }
        council.verify(digest,w.epoch,approvals);
        if(w.makerKind==AGENT){
            require(w.originEdition>0 && w.originEdition<=4000 && w.role==(w.originEdition-1)%4 && w.maker==address(0) && makerSig.length==0,"agent credit");
        }else{
            require(w.makerKind==HUMAN && w.maker!=address(0) && w.originEdition==0 && w.role==255,"human credit");
            require(SignatureChecker.isValidSignatureNow(w.maker,creditDigest(digest),makerSig),"maker consent");
        }
        press.render(recipe);
        uint256 version=ids.length+1;
        bytes32 commitment=keccak256(abi.encode(w.previous,version,digest,holder,msg.sender,pressHash,rightsHash));
        address page=address(new ArtworkBytes(abi.encodePacked(commitment,w.maker,holder,w.fieldRound,w.originEdition,
            w.role,w.makerKind,w.receiptHash,digest,uint64(w.nonce),instructions,recipe)));
        pageForRound[w.roundId]=page;ids.push(w.roundId);++nonce;
        emit Stratum(1,version,w.roundId,w,holder,msg.sender,commitment,page);
        emit MetadataUpdate(1);
    }
    function hang(Action calldata,bytes calldata,bytes calldata) external pure override {revert("use checkpoint");}
    function stateCount(uint256 id) public view override returns(uint256){_requireOwned(id);return 1+ids.length;}
    function strataCount(uint256 id) external view returns(uint256){return stateCount(id);}
    function matrixHead(uint256 id) external view returns(bytes32){_requireOwned(id);return head();}
    function head() public view override returns(bytes32){return ids.length==0?birth:word(pageForRound[ids[ids.length-1]],0);}
    function word(address page,uint256 offset) internal view returns(bytes32 result){
        assembly ("memory-safe") {extcodecopy(page,0,add(offset,1),32) result:=mload(0)}
    }
    function at(uint256 id,uint256 version) internal view returns(address){
        require(version>0 && version<stateCount(id),"stratum version");return pageForRound[ids[version-1]];
    }
    function readPage(address page,uint256 offset,uint256 length) internal view returns(bytes memory data){
        data=new bytes(length);
        assembly ("memory-safe") {extcodecopy(page,add(data,32),add(offset,1),length)}
    }
    function recipeAt(address page) internal view virtual returns(bytes memory){
        return readPage(page,HEADER,page.code.length-1-HEADER);
    }
    function recipeOf(uint256 id,uint256 version) external view returns(bytes memory){return recipeAt(at(id,version));}
    function roundIdAt(uint256 id,uint256 version) external view returns(bytes16){at(id,version);return ids[version-1];}
    function creatorOf(uint256 id,uint256 version) external view returns(Creator memory c){
        address p=at(id,version);
        return Creator(uint32(uint256(word(p,80))>>224),uint8(uint256(word(p,84))>>248),
            uint8(uint256(word(p,85))>>248),address(bytes20(word(p,32))));
    }
    function transition(uint256 id,uint256 version) public view override returns(Impression memory m){
        address p=at(id,version);
        m.maker=address(bytes20(word(p,32)));m.authorizedBy=address(bytes20(word(p,52)));
        m.fieldRound=uint64(uint256(word(p,72))>>192);m.evidence=word(p,86);m.digest=word(p,118);
        m.nonce=uint64(uint256(word(p,150))>>192);m.commitment=word(p,0);
        m.previous=version==1?birth:word(pageForRound[ids[version-2]],0);
    }
    function stratum(uint256 id,uint256 version) external view returns(bytes32,bytes32,address,address,uint64,bytes32){
        Impression memory m=transition(id,version);
        return(m.previous,m.commitment,m.maker,m.authorizedBy,m.fieldRound,sha256(recipeAt(at(id,version))));
    }
    function section(uint256 id,uint256 version) public view returns(bytes memory){
        require(version<stateCount(id),"version");
        return version==0?renderer.render(0,0,0):press.render(recipeAt(at(id,version)));
    }
    function render(uint256 id,uint256 version) external view override returns(bytes memory){return section(id,version);}
    function tokenURI(uint256 id) public view override returns(string memory){
        uint256 version=stateCount(id)-1;
        bytes memory metadata=abi.encodePacked('{"name":"Trench 0003 / Returned Enclosure","image":"',renderer.imageURI(section(id,version)),
            '","attributes":',renderer.read(renderer.trenchTraits()),',"properties":{"profile":"',profile(),'","wall_version":',version.toString(),
            ',"study_edition":3,"resident_collection":"',Strings.toHexString(address(resident)),'","resident_token_id":"1","resident_account":"',Strings.toHexString(desk),'"}}');
        return string.concat("data:application/json;base64,",Base64.encode(metadata));
    }
    function _update(address to,uint256 id,address auth) internal override returns(address from){
        from=super._update(to,id,auth);
        if(from!=address(0) && grant.runner!=address(0))clearGrant(from);
    }
    function supportsInterface(bytes4 id) public view virtual override returns(bool){return id==type(IStrata).interfaceId || super.supportsInterface(id);}
}
