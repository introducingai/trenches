// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;
import {TrenchPair} from "./TrenchPair.sol";
import {RecipePress} from "./RecipePress.sol";
import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";

/// Single-pair original-kit experiment. A field attester verifies a unique winner
/// against the archived vote. An owner or a limited runner pays for each change.
contract PressPair is TrenchPair {
    bytes32 public constant WINNER_TYPEHASH=keccak256("Winner(uint64 fieldRound,uint32 hostEdition,uint32 originEdition,uint8 role,bytes32 receiptHash,bytes32 recipeHash)");
    uint256 public constant MAX_TERM=30 days;
    RecipePress public immutable press;
    address public immutable fieldAttester;
    bytes32 public immutable pressHash;
    struct Winner { uint64 fieldRound; uint32 hostEdition; uint32 originEdition; uint8 role; bytes32 receiptHash; bytes32 recipeHash; }
    struct Grant { address runner; uint64 expires; uint64 firstRound; uint64 lastRound; uint16 remaining; }
    struct Plate { bytes recipe; uint32 originEdition; uint8 role; address postedBy; bytes32 recipeHash; }
    Grant public grant;
    mapping(uint256 => Plate) private plates;
    event RunnerPermission(address indexed holder,address indexed runner,uint64 expires,uint64 firstRound,uint64 lastRound,uint16 remaining);
    constructor(bytes memory plan,bytes memory portrait,bytes memory placeTraits,bytes memory characterTraits,RecipePress press_,address attester)
        TrenchPair(plan,portrait,placeTraits,characterTraits) {
        require(address(press_).code.length!=0 && attester!=address(0),"configuration");
        press=press_;pressHash=address(press_).codehash;fieldAttester=attester;
    }
    function birthCommitment() internal view override returns(bytes32) {
        return keccak256(abi.encode("csc-trenches/press/1",super.birthCommitment(),pressHash,fieldAttester));
    }
    function permitRunner(Grant calldata g) external {
        address holder=ownerOf(1);
        require(msg.sender==holder && g.runner!=address(0),"holder");
        require(g.expires>block.timestamp && g.expires<=block.timestamp+MAX_TERM && g.remaining>0 && g.remaining<=100,"term");
        require(g.firstRound>0 && g.lastRound>=g.firstRound,"round interval");
        grant=g;
        emit RunnerPermission(holder,g.runner,g.expires,g.firstRound,g.lastRound,g.remaining);
    }
    function revokeRunner() external {
        require(msg.sender==ownerOf(1),"holder");
        clearGrant(msg.sender);
    }
    function clearGrant(address holder) private {
        delete grant;
        emit RunnerPermission(holder,address(0),0,0,0,0);
    }
    function winnerDigest(Winner calldata w) public view returns(bytes32) {
        return _hashTypedDataV4(keccak256(abi.encode(WINNER_TYPEHASH,w)));
    }
    function checkpoint(Winner calldata w,bytes calldata recipe,bytes calldata signature) external nonReentrant {
        address holder=ownerOf(1);
        uint256 version=prints.length+1;
        if(msg.sender!=holder){
            Grant storage g=grant;
            require(msg.sender==g.runner && g.remaining>0 && block.timestamp<=g.expires,"runner");
            require(w.fieldRound>=g.firstRound && w.fieldRound<=g.lastRound,"outside grant");
            --g.remaining;
        }
        require(w.hostEdition==STUDY_EDITION && w.originEdition>0 && w.originEdition<=4000 && w.role<4 && w.receiptHash!=0,"field result");
        require(w.fieldRound>(version==1?0:prints[version-2].fieldRound),"round order");
        require(w.recipeHash==sha256(recipe) && w.recipeHash!=plates[version-1].recipeHash,"changed recipe");
        bytes32 digest=winnerDigest(w);
        require(SignatureChecker.isValidSignatureNow(fieldAttester,digest,signature),"field attestation");
        press.render(recipe); // Validate format, marks and legibility before recording.
        bytes32 previous=head();
        bytes32 commitment=keccak256(abi.encode(previous,version,digest,holder,msg.sender,pressHash,rightsHash));
        prints.push(Impression(fieldAttester,holder,w.fieldRound,0,0,nonce,0,w.receiptHash,previous,commitment,digest));
        plates[version]=Plate(recipe,w.originEdition,w.role,msg.sender,w.recipeHash);
        ++nonce;
        emit Hung(1,version,fieldAttester,commitment);
        emit MetadataUpdate(1);
    }
    function plate(uint256 version) external view returns(Plate memory) {
        require(version>0 && version<=prints.length,"version");
        return plates[version];
    }
    function hang(Action calldata,bytes calldata,bytes calldata) external pure override {revert("use checkpoint");}
    function render(uint256 id,uint256 version) external view override returns(bytes memory) {
        require(version<stateCount(id),"version");
        return version==0?renderer.render(0,0,0):press.render(plates[version].recipe);
    }
    function tokenURI(uint256 id) public view override returns(string memory) {
        _requireOwned(id);
        if(prints.length==0)return super.tokenURI(id);
        return renderer.gameURI(press.render(plates[prints.length].recipe),prints.length,address(resident),desk);
    }
    function _update(address to,uint256 id,address auth) internal override returns(address from) {
        from=super._update(to,id,auth);
        if(from!=address(0) && grant.runner!=address(0))clearGrant(from);
    }
}
