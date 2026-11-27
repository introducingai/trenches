// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// Local play-credit reference for a fungible token. Any wallet may collect one grant.
/// The contract records paid commissions against three studio briefs; execution is offchain.
contract SupplyStudy is ERC20 {
    uint256 public constant FEE=1 ether;
    mapping(address=>bool) public claimed;
    mapping(uint8=>uint256) public commissions;
    event BriefSponsored(uint8 indexed brief,address indexed patron,uint256 commission);
    constructor() ERC20("Studio Supply - Test Credit","SUPPLY-TEST") {}
    function claimStudyCredits() external {
        require(!claimed[msg.sender],"claimed");claimed[msg.sender]=true;_mint(msg.sender,3*FEE);
    }
    function sponsor(uint8 brief) external {
        require(brief<3,"brief");_burn(msg.sender,FEE);
        emit BriefSponsored(brief,msg.sender,++commissions[brief]);
    }
}
