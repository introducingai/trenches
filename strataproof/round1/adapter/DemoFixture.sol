// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {IStrataMediaSource, MediaAdapter} from "./MediaAdapter.sol";

/// @dev Test-only ERC-721. Its only new privilege is a single initial media resolver declaration.
contract ResearchEdition is ERC721, IStrataMediaSource {
    address public strataMediaResolver;
    address private immutable issuer;

    constructor() ERC721("Strata Motion Test Edition", "MOTION-TEST") {
        issuer = msg.sender;
        for (uint256 id = 7001; id <= 7003; ++id) _mint(msg.sender, id);
    }

    function endorseOnce(MediaAdapter resolver) external {
        require(msg.sender == issuer && strataMediaResolver == address(0), "already set or not issuer");
        require(resolver.collection() == address(this), "wrong collection");
        strataMediaResolver = address(resolver);
    }

    function supportsInterface(bytes4 interfaceId) public view override returns (bool) {
        return interfaceId == type(IStrataMediaSource).interfaceId || super.supportsInterface(interfaceId);
    }
}

contract AccessMeter {
    function observe(address target, bytes calldata query) external view returns (uint256, bytes memory) {
        uint256 beforeCall = gasleft();
        (bool success, bytes memory result) = target.staticcall(query);
        uint256 cost = beforeCall - gasleft();
        require(success);
        return (cost, result);
    }
}
