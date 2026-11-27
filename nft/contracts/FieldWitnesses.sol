// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";

/// The field's witnesses attest observed results. The current quorum alone can
/// replace its members or threshold. Old signatures cannot cross epochs.
contract FieldWitnesses is EIP712 {
    struct Approval { address signer; bytes signature; }
    uint64 public epoch;
    uint8 public threshold;
    address[] private witnesses;
    mapping(address=>bool) public isWitness;
    bytes32 public constant ROTATE_TYPEHASH=keccak256("Rotate(uint64 epoch,bytes32 roster,uint8 threshold,uint64 deadline)");
    event WitnessesChanged(uint64 indexed epoch,uint8 threshold,address[] members);

    constructor(address[] memory members,uint8 required) EIP712("Strata Field Witnesses","2") {
        install(members,required);
    }
    function members() external view returns(address[] memory) {return witnesses;}
    function install(address[] memory next,uint8 required) private {
        require(required>=2 && required<=next.length && next.length<=8,"quorum bounds");
        for(uint256 i=0;i<witnesses.length;i++)delete isWitness[witnesses[i]];
        address prior;
        for(uint256 i=0;i<next.length;i++){
            require(next[i]>prior,"sorted distinct members");
            isWitness[next[i]]=true;
            prior=next[i];
        }
        witnesses=next;
        threshold=required;
        ++epoch;
        emit WitnessesChanged(epoch,required,next);
    }
    function verify(bytes32 digest,uint64 atEpoch,Approval[] calldata approvals) public view {
        require(atEpoch==epoch && approvals.length>=threshold && approvals.length<=witnesses.length,"witness quorum");
        address prior;
        for(uint256 i=0;i<approvals.length;i++){
            Approval calldata a=approvals[i];
            require(a.signer>prior && isWitness[a.signer],"unexpected witness");
            require(SignatureChecker.isValidSignatureNow(a.signer,digest,a.signature),"witness signature");
            prior=a.signer;
        }
    }
    function rotationDigest(address[] memory next,uint8 required,uint64 deadline) public view returns(bytes32) {
        return _hashTypedDataV4(keccak256(abi.encode(ROTATE_TYPEHASH,epoch,keccak256(abi.encode(next)),required,deadline)));
    }
    function rotate(address[] calldata next,uint8 required,uint64 deadline,Approval[] calldata approvals) external {
        require(block.timestamp<=deadline,"rotation expired");
        verify(rotationDigest(next,required,deadline),epoch,approvals);
        install(next,required);
    }
}
