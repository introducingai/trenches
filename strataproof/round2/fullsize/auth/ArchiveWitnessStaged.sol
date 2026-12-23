// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;
import {IArchivedFile, IPressVerifier} from "./ArchiveWitness.sol";

// Two permissionless transactions for an archive whose page addresses and bytes are immutable.
// Scanning records a candidate message. Only signature verification adds an endorsement.
contract ArchiveWitnessStaged {
    error InvalidSignature();
    error InvalidArchive();
    error AlreadyRecorded();
    error MissingScan();
    bytes32 constant PURPOSE = sha256("strata.archive-file-witness.v1");
    bytes32 constant PRESS_CODE = 0xdb5761606475baf94709e61efef0892cb673ce9269261f5590dc213167de2b8f;
    IArchivedFile public immutable collection;
    IPressVerifier public immutable verifier;
    bytes32 public immutable witnessKey;
    struct Scan {bytes32 message; bytes32 fileHash; uint256 fileBytes;}
    mapping(uint256=>Scan) public scanned;
    mapping(uint256=>bytes32) public endorsement;
    event FileEndorsed(uint256 indexed tokenId, bytes32 indexed message, bytes32 fileDigest, uint256 bytesChecked);

    constructor(address archive,address press,bytes32 keyId) {
        if(archive.code.length==0 || press.codehash!=PRESS_CODE || keyId==bytes32(0)) revert InvalidArchive();
        collection=IArchivedFile(archive);
        verifier=IPressVerifier(press);
        witnessKey=keyId;
    }

    function scan(uint256 tokenId) external {
        if(scanned[tokenId].message!=bytes32(0)) revert AlreadyRecorded();
        (string memory mime,uint256 width,uint256 height,uint256 size,bytes32 declared,uint256 pages)=collection.fileInfo(tokenId);
        if(size==0 || size>1024*1024 || pages==0 || pages>64 || collection.ownerOf(tokenId)==address(0)) revert InvalidArchive();
        bytes memory contents=new bytes(size);
        bytes memory pagesABI32=new bytes(pages*32);
        uint256 offset;
        for(uint256 i;i<pages;++i) {
            address page=collection.pageAt(tokenId,i);
            uint256 runtimeSize=page.code.length;
            if(runtimeSize<=1 || runtimeSize>24_576 || offset+runtimeSize-1>size) revert InvalidArchive();
            uint256 length=runtimeSize-1;
            assembly ("memory-safe") {
                mstore(add(add(pagesABI32,32),mul(i,32)), and(page,0xffffffffffffffffffffffffffffffffffffffff))
                extcodecopy(page,add(add(contents,32),offset),1,length)
            }
            offset+=length;
        }
        bytes32 actual=sha256(contents);
        if(offset!=size || actual!=declared) revert InvalidArchive();
        bytes32 statement=sha256(abi.encode(PURPOSE,block.chainid,address(collection),tokenId,sha256(bytes(mime)),
            width,height,size,actual,pages,sha256(pagesABI32),witnessKey));
        scanned[tokenId]=Scan(statement,actual,size);
    }

    function endorse(uint256 tokenId,bytes calldata rawKey,bytes calldata signature) external {
        if(endorsement[tokenId]!=bytes32(0)) revert AlreadyRecorded();
        Scan memory proof=scanned[tokenId];
        if(proof.message==bytes32(0)) revert MissingScan();
        if(rawKey.length!=1952 || signature.length!=3309 || sha256(rawKey)!=witnessKey ||
            !verifier.verify(rawKey,proof.message,signature)) revert InvalidSignature();
        endorsement[tokenId]=proof.message;
        emit FileEndorsed(tokenId,proof.message,proof.fileHash,proof.fileBytes);
    }
}
