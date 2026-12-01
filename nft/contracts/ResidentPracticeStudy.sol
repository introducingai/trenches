// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

import {WitnessedPrints, FieldWitnesses} from "./WitnessedPrints.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";

/// Local study for a single Resident, fixed at construction. Attribution requires
/// a second council decision because the exhibition Mark has no maker field.
contract ResidentPracticeStudy is EIP712 {
    WitnessedPrints public immutable ledger;
    bytes32 public immutable assetKey;
    bytes32 public immutable ground;
    bytes32 public immutable definitionSha256;
    address public immutable residentCollection;
    uint256 public immutable residentId;
    bytes public birthInputs;
    address[3] public definitionPages; // JSON prefix, JSON suffix, normative rules.
    struct Layer {bytes32 head; bytes32 receiptKey; bytes32 markDigest; bytes32 maker; uint64 epoch;}
    Layer[] private layers;
    mapping(bytes32 => bool) public credited;
    bytes32 constant CREDIT = keccak256("Credit(bytes32 assetKey,bytes32 parent,bytes32 receiptKey,bytes32 markDigest,bytes32 maker,uint64 epoch)");

    constructor(WitnessedPrints source,address collection,uint256 id,bytes memory inputs,bytes32 definition,address[3] memory pages)
        EIP712("CSC Resident Practice","1") {
        require(inputs.length==2149 && definition!=0 && collection!=address(0),"birth");
        for(uint256 i=0;i<3;i++) require(pages[i].code.length>1,"missing page");
        definitionPages=pages;
        ledger=source;
        residentCollection=collection;
        residentId=id;
        assetKey=keccak256(abi.encode(block.chainid,collection,id));
        birthInputs=inputs;
        definitionSha256=definition;
        ground=keccak256(abi.encode(assetKey,address(source),sha256(inputs),definition));
    }

    function depth() external view returns(uint256){ return layers.length; }
    function headAt(uint256 d) public view returns(bytes32){ return d==0 ? ground : layers[d-1].head; }
    function layerAt(uint256 d) external view returns(Layer memory){ return layers[d-1]; }

    function credit(WitnessedPrints.Mark calldata mark,bytes32 maker,uint64 epoch,FieldWitnesses.Approval[] calldata signatures) external {
        bytes32 key=keccak256(abi.encode(mark.tokenId,mark.battleId,mark.roundId,mark.submissionId));
        bytes32 digest=ledger.markDigest(mark);
        require(ledger.receipt(key)==digest && maker!=0,"unverified print");
        bytes32 roundKey=keccak256(abi.encode(mark.battleId,mark.roundId));
        require(!credited[roundKey],"round credited");
        bytes32 parent=headAt(layers.length);
        bytes32 attestation=_hashTypedDataV4(keccak256(abi.encode(CREDIT,assetKey,parent,key,digest,maker,epoch)));
        ledger.council().verify(attestation,epoch,signatures);
        credited[roundKey]=true;
        layers.push(Layer(keccak256(abi.encode(parent,layers.length+1,attestation)),key,digest,maker,epoch));
    }
}
