// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;
import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {IERC1271} from "@openzeppelin/contracts/interfaces/IERC1271.sol";
import {IERC165} from "@openzeppelin/contracts/utils/introspection/IERC165.sol";
import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";

interface ICutCall {
    function executeCall(address to, uint256 value, bytes calldata data) external payable returns (bytes memory);
}

/// Standard 6551 proxy footer, with an owner-only CALL execution interface.
contract CutAccount is IERC1271, IERC165, ICutCall {
    uint256 public state;
    receive() external payable {}

    function token() public view returns (uint256 chain, address collection, uint256 id) {
        bytes memory footer = new bytes(96);
        assembly ("memory-safe") { extcodecopy(address(), add(footer,32), 77, 96) }
        return abi.decode(footer, (uint256,address,uint256));
    }
    function owner() public view returns (address) {
        (uint256 chain,address collection,uint256 id) = token();
        if (chain != block.chainid || collection.code.length == 0) return address(0);
        return IERC721(collection).ownerOf(id);
    }
    function isValidSigner(address signer, bytes calldata) external view returns (bytes4) {
        return signer != address(0) && signer == owner() ? this.isValidSigner.selector : bytes4(0);
    }
    function isValidSignature(bytes32 digest, bytes calldata signature) external view returns (bytes4) {
        address holder = owner();
        return holder != address(0) && SignatureChecker.isValidSignatureNow(holder,digest,signature)
            ? IERC1271.isValidSignature.selector : bytes4(0xffffffff);
    }
    function executeCall(address to, uint256 value, bytes calldata data) external payable returns (bytes memory) {
        require(msg.sender == owner(), "trench owner");
        ++state;
        (bool ok, bytes memory result) = to.call{value:value}(data);
        if (!ok) assembly ("memory-safe") { revert(add(result,32), mload(result)) }
        return result;
    }
    function supportsInterface(bytes4 id) external pure returns (bool) {
        return id == type(IERC165).interfaceId || id == type(IERC1271).interfaceId ||
               id == 0x6faff5f1 || id == type(ICutCall).interfaceId;
    }
}
