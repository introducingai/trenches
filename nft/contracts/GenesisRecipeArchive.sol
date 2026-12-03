// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;
import {GenesisCustodyPrototype} from "./GenesisCustodyPrototype.sol";
import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";
import {FieldWitnesses} from "./FieldWitnesses.sol";
import {RecipePressV2, CutPageV2} from "./RecipePressV2.sol";

/// Separate recipe archive experiment. Does not certify the Field game result
/// or replace the canonical StrataTextPair release.
contract GenesisRecipeArchive is GenesisCustodyPrototype {
    RecipePressV2 public immutable press;
    bytes32 public immutable pressHash;
    struct Context {bytes brief; bytes rule; address maker; uint32 originEdition; uint8 role; uint8 makerKind;}
    mapping(uint256=>mapping(uint256=>address)) public contextPage;
    bytes32 public constant CONTEXT_TYPEHASH=keccak256("GenesisContext(bytes32 recipeDigest,bytes32 briefHash,bytes32 ruleHash,address maker,uint32 originEdition,uint8 role,uint8 makerKind)");
    struct Page { bytes32 commitment; bytes32 digest; bytes32 receipt; bytes32 roundId; address data; address holder; address postedBy; }
    mapping(uint256=>Page[]) private pages;
    mapping(uint256=>mapping(bytes32=>bool)) public archivedRound;
    bytes32 public constant RECIPE_TYPEHASH=keccak256("GenesisRecipe(uint256 tokenId,bytes32 previous,uint256 nonce,bytes32 roundId,bytes32 receipt,bytes32 recipeHash,uint64 epoch,address holder,bytes32 pressHash)");
    event RecipeArchived(uint256 indexed tokenId,uint256 indexed version,bytes32 indexed roundId,bytes32 commitment,address page);
    constructor(FieldWitnesses council_,RecipePressV2 press_) GenesisCustodyPrototype(council_) {
        require(address(press_).code.length>0,"press");
        press=press_;pressHash=address(press_).codehash;
    }
    function recipeCount(uint256 id) external view returns(uint256){ownerOf(id);return pages[id].length;}
    function recipeHead(uint256 id) public view returns(bytes32){
        ownerOf(id);
        uint256 n=pages[id].length;
        return n==0?keccak256(abi.encode("genesis-recipe-birth/1",block.chainid,address(this),id,pressHash)):pages[id][n-1].commitment;
    }
    function recipeDigest(uint256 id,bytes32 previous,uint256 nonce,bytes32 roundId,bytes32 receipt,bytes32 recipeHash,uint64 epoch) public view returns(bytes32){
        return _hashTypedDataV4(keccak256(abi.encode(RECIPE_TYPEHASH,id,previous,nonce,roundId,receipt,recipeHash,epoch,ownerOf(id),pressHash)));
    }
    function contextDigest(bytes32 baseDigest,Context calldata context) public view returns(bytes32){
        return _hashTypedDataV4(keccak256(abi.encode(CONTEXT_TYPEHASH,baseDigest,sha256(context.brief),sha256(context.rule),context.maker,context.originEdition,context.role,context.makerKind)));
    }
    function archiveRecipe(uint256 id,bytes32 previous,uint256 nonce,bytes32 roundId,bytes32 receipt,bytes calldata recipe,uint64 epoch,Context calldata context,bytes calldata makerSignature,FieldWitnesses.Approval[] calldata approvals) external nonReentrant {
        address holder=ownerOf(id);
        if(msg.sender!=holder){Grant storage g=grants[id];require(msg.sender==g.runner&&block.timestamp<=g.expires&&g.remaining>0,"runner grant");--g.remaining;}
        require(nonce==authorizationNonce[id]&&previous==recipeHead(id),"stale");
        require(roundId!=0&&receipt!=0&&!archivedRound[id][roundId],"round");
        require(address(press).codehash==pressHash,"press changed");
        bytes32 digest=recipeDigest(id,previous,nonce,roundId,receipt,sha256(recipe),epoch);
        checkText(context.brief);checkText(context.rule);
        digest=contextDigest(digest,context);
        if(context.makerKind==0){
            require(context.maker==address(0)&&context.originEdition>0&&context.originEdition<=4000&&context.role==(context.originEdition-1)%4&&makerSignature.length==0,"agent credit");
        }else{
            require(context.makerKind==1&&context.maker!=address(0)&&context.originEdition==0&&context.role==255,"human credit");
            require(SignatureChecker.isValidSignatureNow(context.maker,digest,makerSignature),"maker consent");
        }
        council.verify(digest,epoch,approvals);
        press.render(recipe);
        address data=address(new CutPageV2(recipe));
        uint256 version=pages[id].length+1;
        bytes32 commitment=keccak256(abi.encode("genesis-recipe/1",previous,version,digest,holder,msg.sender,pressHash));
        contextPage[id][version]=address(new CutPageV2(abi.encode(context)));
        pages[id].push(Page(commitment,digest,receipt,roundId,data,holder,msg.sender));
        archivedRound[id][roundId]=true;
        ++authorizationNonce[id];
        emit RecipeArchived(id,version,roundId,commitment,data);
    }
    function contextAt(uint256 id,uint256 version) external view returns(Context memory){
        ownerOf(id);
        address page=contextPage[id][version];
        require(page!=address(0),"context missing");
        bytes memory data=new bytes(page.code.length-1);
        assembly ("memory-safe"){extcodecopy(page,add(data,32),1,mload(data))}
        return abi.decode(data,(Context));
    }
    function checkText(bytes calldata text) internal pure {
        require(text.length>0&&text.length<=192,"instruction length");
        for(uint256 i=0;i<text.length;){
            uint8 first=uint8(text[i++]);
            if(first<0x80)continue;
            require(first>=0xc2&&first<=0xf4,"utf8 lead");
            uint256 trailing=first<0xe0?1:first<0xf0?2:3;
            require(i+trailing<=text.length,"utf8 truncated");
            uint8 next=uint8(text[i]);
            require((first!=0xe0||next>=0xa0)&&(first!=0xed||next<0xa0)&&(first!=0xf0||next>=0x90)&&(first!=0xf4||next<0x90),"utf8 scalar");
            for(uint256 j;j<trailing;++j)require(uint8(text[i++])>>6==2,"utf8 continuation");
        }
    }
    function recipePage(uint256 id,uint256 version) external view returns(Page memory){ownerOf(id);return pages[id][version-1];}
    function recipeAt(uint256 id,uint256 version) public view returns(bytes memory data){
        ownerOf(id);
        address page=pages[id][version-1].data;
        data=new bytes(page.code.length-1);
        assembly ("memory-safe"){extcodecopy(page,add(data,32),1,mload(data))}
    }
    function renderRecipeAt(uint256 id,uint256 version) external view returns(bytes memory){
        require(address(press).codehash==pressHash,"press changed");
        return press.render(recipeAt(id,version));
    }
}
