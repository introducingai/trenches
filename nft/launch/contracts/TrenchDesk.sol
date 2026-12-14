// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;
import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {IERC1271} from "@openzeppelin/contracts/interfaces/IERC1271.sol";
import {IERC165} from "@openzeppelin/contracts/utils/introspection/IERC165.sol";
import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";
import {ICutCall} from "../../contracts/CutAccount.sol";

/// The Trench's own ERC-6551 account. Same owner rules as CutAccount, plus scoped mandates:
/// the holder can let an agent make one kind of call (one target, one function) until an expiry.
/// A mandate stops working the moment the Trench changes hands, because it records who granted it.
/// Agents cannot send value, sign for the account, call the account itself or call the Trench collection.
contract TrenchDesk is IERC1271, IERC165, ICutCall {
    struct Mandate { address grantor; uint48 expires; }

    uint256 public state;
    mapping(bytes32 => Mandate) private mandates;

    event MandateGranted(address indexed agent, address indexed target, bytes4 indexed selector, address grantor, uint48 expires);
    event MandateRevoked(address indexed agent, address indexed target, bytes4 indexed selector);
    event AgentCalled(address indexed agent, address indexed target, bytes4 indexed selector);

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
        return _call(to, value, data);
    }

    function _key(address agent, address target, bytes4 selector) private pure returns (bytes32) {
        return keccak256(abi.encode(agent, target, selector));
    }
    function grantMandate(address agent, address target, bytes4 selector, uint48 expires) external {
        address holder = owner();
        require(msg.sender == holder, "trench owner");
        (, address collection,) = token();
        require(agent != address(0) && agent != holder && target.code.length != 0, "mandate parties");
        require(target != address(this) && target != collection, "mandate target");
        require(expires > block.timestamp, "mandate expiry");
        mandates[_key(agent, target, selector)] = Mandate(holder, expires);
        emit MandateGranted(agent, target, selector, holder, expires);
    }
    function revokeMandate(address agent, address target, bytes4 selector) external {
        require(msg.sender == owner(), "trench owner");
        delete mandates[_key(agent, target, selector)];
        emit MandateRevoked(agent, target, selector);
    }
    function mandateActive(address agent, address target, bytes4 selector) public view returns (bool) {
        Mandate memory m = mandates[_key(agent, target, selector)];
        return m.grantor != address(0) && m.grantor == owner() && block.timestamp < m.expires;
    }
    /// An agent's call under its mandate. The selector is the first four bytes of data.
    function agentCall(address target, bytes calldata data) external returns (bytes memory) {
        require(data.length >= 4, "selector");
        bytes4 selector = bytes4(data[:4]);
        require(mandateActive(msg.sender, target, selector), "no mandate");
        emit AgentCalled(msg.sender, target, selector);
        return _call(target, 0, data);
    }

    function _call(address to, uint256 value, bytes calldata data) private returns (bytes memory) {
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
