// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

interface PublicReservation {
    function reserve(bytes calldata publicKey) external payable returns (uint256);
    function nominateDelivery(uint256 id, address recipient) external;
    function acceptDelivery(uint256 id, bytes calldata publicKey) external;
    function acceptDelivery(uint256 id) external;
}

// Local test fixtures. The first wallet can reserve and nominate but cannot receive ERC-721s.
contract ReservationWallet {
    address internal immutable controller = msg.sender;
    modifier controlled() { require(msg.sender == controller); _; }

    function reserveAt(PublicReservation market, bytes calldata publicKey) external payable controlled {
        market.reserve{value: msg.value}(publicKey);
    }

    function nominateAt(PublicReservation market, uint256 id, address recipient) external controlled {
        market.nominateDelivery(id, recipient);
    }
}

contract ReceivingWallet is ReservationWallet {
    function acceptAt(PublicReservation market, uint256 id, bytes calldata publicKey) external controlled {
        market.acceptDelivery(id, publicKey);
    }
    function acceptWithoutKeyAt(PublicReservation market, uint256 id) external controlled {
        market.acceptDelivery(id);
    }

    function onERC721Received(address, address, uint256, bytes calldata) external pure returns (bytes4) {
        return this.onERC721Received.selector;
    }
}
