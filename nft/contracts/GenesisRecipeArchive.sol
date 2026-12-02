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
    struct Context {bytes brief; bytes rule; address maker;}
    mapping(uint256=>mapping(uint256=>address)) public contextPage;
    bytes32 public constant CONTEXT_TYPEHASH=keccak256("GenesisContext(bytes32 recipeDigest,bytes32 briefHash,bytes32 ruleHash,address maker)");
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
    function archiveRecipe(uint256 id,bytes32 previous,uint256 nonce,bytes32 roundId,bytes32 receipt,bytes calldata recipe,uint64 epoch,Context calldata context,bytes calldata makerSignature,FieldWitnesses.Approval[] calldata approvals) external nonReentrant {
        address holder=ownerOf(id);
        if(msg.sender!=holder){Grant storage g=grants[id];require(msg.sender==g.runner&&block.timestamp<=g.expires&&g.remaining>0,"runner grant");--g.remaining;}
        require(nonce==authorizationNonce[id]&&previous==recipeHead(id),"stale");
        require(roundId!=0&&receipt!=0&&!archivedRound[id][roundId],"round");
        require(address(press).codehash==pressHash,"press changed");
        bytes32 digest=recipeDigest(id,previous,nonce,roundId,receipt,sha256(recipe),epoch);
        require(context.brief.length>0&&context.brief.length<=192&&context.rule.length>0&&context.rule.length<=192&&context.maker!=address(0),"context");
        digest=_hashTypedDataV4(keccak256(abi.encode(CONTEXT_TYPEHASH,digest,sha256(context.brief),sha256(context.rule),context.maker)));
        require(SignatureChecker.isValidSignatureNow(context.maker,digest,makerSignature),"maker consent");
        council.verify(digest,epoch,approvals);
        press.render(recipe);
        address data=address(new CutPageV2(recipe));
        uint256 version=pages[id].length+1;
        bytes32 commitment=keccak256(abi.encode("genesis-recipe/1",previous,version,digest,holder,msg.sender,pressHash));
        contextPage[id][version]=address(new CutPageV2(abi.encode(context.brief,context.rule,context.maker)));
        pages[id].push(Page(commitment,digest,receipt,roundId,data,holder,msg.sender));
        archivedRound[id][roundId]=true;
        ++authorizationNonce[id];
        emit RecipeArchived(id,version,roundId,commitment,data);
    }
    function contextAt(uint256 id,uint256 version) external view returns(bytes memory brief,bytes memory rule,address maker){
        ownerOf(id);
        address page=contextPage[id][version];
        require(page!=address(0),"context missing");
        bytes memory data=new bytes(page.code.length-1);
        assembly ("memory-safe"){extcodecopy(page,add(data,32),1,mload(data))}
        return abi.decode(data,(bytes,bytes,address));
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
