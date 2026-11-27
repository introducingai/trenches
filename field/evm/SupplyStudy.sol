// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// Free test credits. Each interval sells one brief for the next studio commission.
contract SupplyStudy is ERC20 {
    uint256 public constant FEE = 1 ether;
    uint256 public constant MIN_INCREMENT = 0.1 ether;
    uint256 public constant INTERVAL = 15 minutes;
    uint256 public immutable epoch;

    struct Slot {
        address patron;
        uint8 brief;
        bool settled;
        uint256 amount;
    }

    mapping(address => bool) public claimed;
    mapping(uint8 => uint256) public commissions;
    mapping(uint256 => Slot) public slots;
    event BriefBid(uint256 indexed round, address indexed patron, uint8 brief, uint256 amount);
    event BriefSettled(uint256 indexed round, address indexed patron, uint8 brief, uint256 burned);
    event BriefSponsored(uint8 indexed brief, address indexed patron, uint256 commission);

    constructor() ERC20("Studio Supply - Test Credit","SUPPLY-TEST") { epoch = block.timestamp; }

    function claimStudyCredits() external {
        require(!claimed[msg.sender],"claimed");
        claimed[msg.sender] = true;
        _mint(msg.sender,3 * FEE);
    }

    function openRound() public view returns (uint256) {
        return 1 + (block.timestamp - epoch) / INTERVAL;
    }

    /// Compatibility entry point: place the opening bid in the current slot.
    function sponsor(uint8 brief) external { bid(openRound(), brief, FEE); }

    function bid(uint256 round, uint8 brief, uint256 amount) public {
        require(round == openRound(), "closed or future slot");
        require(brief < 3, "brief");
        Slot storage slot = slots[round];
        require(amount >= (slot.patron == address(0) ? FEE : slot.amount + MIN_INCREMENT), "bid too low");

        // The currency is this contract's ordinary ERC-20. Refunds make no external calls.
        // Refunding first lets the current leader raise by just the difference.
        if (slot.patron != address(0)) _transfer(address(this), slot.patron, slot.amount);
        _transfer(msg.sender, address(this), amount);
        slot.patron = msg.sender;
        slot.brief = brief;
        slot.amount = amount;
        emit BriefBid(round, msg.sender, brief, amount);
    }

    function settle(uint256 round) external {
        Slot storage slot = slots[round];
        require(round < openRound() && slot.patron != address(0) && !slot.settled, "no closed bid");
        slot.settled = true;
        _burn(address(this), slot.amount);
        emit BriefSettled(round, slot.patron, slot.brief, slot.amount);
        emit BriefSponsored(slot.brief, slot.patron, ++commissions[slot.brief]);
    }
}
