// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

import {StrataPair, IVectorPress} from "./StrataPair.sol";
import {FieldWitnesses} from "./FieldWitnesses.sol";

interface IStrataInstructions {
    function instructionsOf(uint256 tokenId,uint256 version) external view returns(string memory brief,string memory rule);
}

/// Profile 3. Each immutable print page contains its commissioning text, halfway
/// instruction and recipe, so an old holder or gallery can read all three at once.
contract StrataTextPair is StrataPair, IStrataInstructions {
    uint256 public constant MAX_INSTRUCTION_BYTES=192;
    bytes32 public constant TEXT_TYPEHASH=keccak256("StrataTextWinner(StrataWinner result,bytes32 ruleHash)StrataWinner(uint64 fieldRound,uint32 hostEdition,uint32 originEdition,uint8 role,uint8 makerKind,address maker,bytes16 roundId,bytes32 briefHash,bytes32 receiptHash,bytes32 recipeHash,bytes32 sponsorHash,uint64 epoch,uint256 nonce,bytes32 previous)");
    struct Instructions {bytes brief; bytes rule;}
    event InstructionsWitnessed(uint256 indexed tokenId,uint256 indexed version,bytes32 indexed ruleHash,address[] approvingWitnesses);

    constructor(bytes memory plan,bytes memory portrait,bytes memory placeTraits,bytes memory characterTraits,
        IVectorPress press_,FieldWitnesses council_) StrataPair(plan,portrait,placeTraits,characterTraits,press_,council_) {}

    function profile() public pure override returns(string memory){return "csc-trenches/strata/3";}

    /// Refuse the old hash-only entry point, including when called by the holder.
    function checkpoint(Winner calldata,bytes calldata,FieldWitnesses.Approval[] calldata,bytes calldata) external pure override {
        revert("use checkpointText");
    }

    function textDigest(Winner calldata w,bytes32 ruleHash) public view returns(bytes32){
        bytes32 resultHash=keccak256(abi.encode(WINNER_TYPEHASH,w));
        return _hashTypedDataV4(keccak256(abi.encode(TEXT_TYPEHASH,resultHash,ruleHash)));
    }

    function checkpointText(Winner calldata w,bytes calldata recipe,Instructions calldata text,
        FieldWitnesses.Approval[] calldata approvals,bytes calldata makerSig) external nonReentrant {
        checkText(text.brief);
        checkText(text.rule);
        require(sha256(text.brief)==w.briefHash,"brief commitment");
        bytes32 ruleHash=sha256(text.rule);
        bytes memory instructions=abi.encodePacked(uint8(text.brief.length),uint8(text.rule.length),text.brief,text.rule);
        address[] memory signers=new address[](approvals.length);
        for(uint256 i;i<signers.length;++i)signers[i]=approvals[i].signer;
        emit InstructionsWitnessed(1,stateCount(1),ruleHash,signers);
        _checkpoint(w,recipe,approvals,makerSig,textDigest(w,ruleHash),instructions);
    }

    // RFC 3629: reject truncated, overlong, surrogate and out-of-range encodings.
    // Length counts octets. Canonically equivalent strings retain their exact bytes.
    function checkText(bytes calldata text) internal pure {
        require(text.length>0 && text.length<=MAX_INSTRUCTION_BYTES,"instruction length");
        for(uint256 i;i<text.length;){
            uint8 first=uint8(text[i++]);
            if(first<0x80)continue;
            require(first>=0xc2 && first<=0xf4,"utf8 lead");
            uint256 trailing=first<0xe0?1:first<0xf0?2:3;
            require(i+trailing<=text.length,"utf8 truncated");
            uint8 next=uint8(text[i]);
            require((first!=0xe0 || next>=0xa0) && (first!=0xed || next<0xa0) &&
                (first!=0xf0 || next>=0x90) && (first!=0xf4 || next<0x90),"utf8 scalar");
            for(uint256 j;j<trailing;++j)require(uint8(text[i++])>>6==2,"utf8 continuation");
        }
    }

    function lengths(address page) private view returns(uint256 briefLength,uint256 ruleLength){
        uint256 packed=uint256(word(page,HEADER));
        return(packed>>248,(packed>>240)&255);
    }

    function instructionsOf(uint256 id,uint256 version) external view returns(string memory brief,string memory rule){
        address page=at(id,version);
        (uint256 a,uint256 b)=lengths(page);
        return(string(readPage(page,HEADER+2,a)),string(readPage(page,HEADER+2+a,b)));
    }

    function recipeAt(address page) internal view override returns(bytes memory){
        (uint256 a,uint256 b)=lengths(page);
        uint256 start=HEADER+2+a+b;
        return readPage(page,start,page.code.length-1-start);
    }

    function supportsInterface(bytes4 id) public view override returns(bool){
        return id==type(IStrataInstructions).interfaceId || super.supportsInterface(id);
    }
}
