// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {PairRenderer,PlateBytes} from "./PairRenderer.sol";

/// A fixed, collector-owned specimen using the studio's exact metadata renderer.
contract CanaryItem is ERC721 {
    address public immutable coordinator;
    bool public immutable bound;
    address public immutable plate;
    PairRenderer public immutable renderer;
    bool public marked;
    event Locked(uint256 tokenId);
    event MetadataUpdate(uint256 tokenId);
    constructor(address holder,bool resident,PairRenderer r,string memory prefix,string memory stem)
        ERC721(resident?"Trenches Resident - Marketplace Canary":"Trenches Trench - Marketplace Canary",resident?"RES-CANARY":"CUT-CANARY"){
        coordinator=msg.sender; bound=resident;renderer=r;plate=address(new PlateBytes(abi.encode(prefix,stem)));
        _mint(holder,1); if(resident) emit Locked(1);
    }
    function _update(address to,uint256 id,address auth) internal override returns(address){
        require(!bound||_ownerOf(id)==address(0),"wallet-bound");return super._update(to,id,auth);
    }
    function locked(uint256 id) external view returns(bool){_requireOwned(id);return bound;}
    function supportsInterface(bytes4 iid) public view override returns(bool){
        return iid==0x49064906 || (bound && iid==0xb45a3c0e) || super.supportsInterface(iid);
    }
    function mark() external {require(msg.sender==coordinator && !marked,"one mark"); marked=true;emit MetadataUpdate(1);}
    function tokenURI(uint256 id) public view override returns(string memory){
        _requireOwned(id);return renderer.uri(plate,1,0,marked?1:0,bound,0x183c7eff7e3c1800,2);
    }
}
contract MarketplaceCanary {
    CanaryItem public immutable trench;
    CanaryItem public immutable resident;
    event PairOpened(address indexed holder,address indexed trench,address indexed resident);
    constructor(string memory tPrefix,string memory tStem,string memory rPrefix,string memory rStem){
        PairRenderer renderer=new PairRenderer();
        trench=new CanaryItem(msg.sender,false,renderer,tPrefix,tStem);
        resident=new CanaryItem(msg.sender,true,renderer,rPrefix,rStem);
        emit PairOpened(msg.sender,address(trench),address(resident));
    }
    function mark() external {
        require(trench.ownerOf(1)==msg.sender && resident.ownerOf(1)==msg.sender,"both holders");
        trench.mark();resident.mark();
    }
}
