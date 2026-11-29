// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {OriginalCuts} from "./OriginalCuts.sol";

import {MarketPageV2} from "./MarketPageV2.sol";

/// A self-contained second-impression vector press. Header = version, paper, layer count.
/// Each layer starts with seven bytes. Cut = direction, block ID, ink, x, y, width, height.
/// Type = 3, font size, ink, x, y, width, text length; the following bytes are the actual lettering.
contract CutPageV2 {
    constructor(bytes memory table) {
        bytes memory runtime = bytes.concat(hex"00", table);
        assembly ("memory-safe") { return(add(runtime, 32), mload(runtime)) }
    }
}

contract RecipePressV2 {
    address public immutable marketPage;

    constructor() { marketPage = address(new CutPageV2(MarketPageV2.contents())); }

    function cut(uint256 id) private view returns (string memory) {
        if (id <= 16) return OriginalCuts.cut(id);
        if (id > 64) revert InvalidRecipe();
        // Data code: STOP, 49 big-endian uint16 offsets, 48 concatenated original blocks.
        // Offsets already include STOP and the index. Both adjacent entries fit in one 4-byte read.
        address page = marketPage;
        uint256 cursor = 1 + (id - 17) * 2;
        uint256 start; uint256 end;
        assembly ("memory-safe") {
            extcodecopy(page, 0, cursor, 4)
            let pair := shr(224, mload(0))
            start := shr(16, pair)
            end := and(pair, 0xffff)
        }
        bytes memory payload = new bytes(end - start);
        assembly ("memory-safe") { extcodecopy(page, add(payload, 32), start, mload(payload)) }
        return string(payload);
    }

    using Strings for uint256;
    error InvalidRecipe();
    struct Layer {
        uint256 tag; uint256 arg; uint256 ink; uint256 x; uint256 y; uint256 w; uint256 h;
    }

    function render(bytes calldata recipe) external view returns(bytes memory svg) {
        if(recipe.length<3 || recipe.length>567 || recipe[0]!=0x02) revert InvalidRecipe();
        uint256 count=uint8(recipe[2]);
        if(count==0 || count>12) revert InvalidRecipe();
        svg=abi.encodePacked(OriginalCuts.SHEET,'<rect width="240" height="240" fill="',OriginalCuts.paper(uint8(recipe[1])),'"/>',OriginalCuts.TICKS);
        Layer[] memory boxes=new Layer[](count);
        uint256 cursor=3; uint256 words;
        for(uint256 i=0;i<count;i++){
            if(cursor+7>recipe.length) revert InvalidRecipe();
            Layer memory l=Layer(uint8(recipe[cursor]),uint8(recipe[cursor+1]),uint8(recipe[cursor+2]),uint8(recipe[cursor+3]),uint8(recipe[cursor+4]),uint8(recipe[cursor+5]),uint8(recipe[cursor+6]));
            cursor+=7;
            if(l.w==0 || l.x+l.w>240) revert InvalidRecipe();
            string memory ink=OriginalCuts.ink(l.ink);
            if(l.tag==3) {
                uint256 n=l.h;
                if(l.arg<7 || l.arg>32 || n==0 || n>40 || cursor+n>recipe.length || l.w*5<2*l.arg*n) revert InvalidRecipe();
                bytes calldata lettering=recipe[cursor:cursor+n];cursor+=n;
                bool visible;
                for(uint256 j=0;j<n;j++){
                    uint8 ch=uint8(lettering[j]);
                    if(ch<32 || ch>126 || ch==38 || ch==60 || ch==62) revert InvalidRecipe();
                    if(ch>32) visible=true;
                }
                if(!visible) revert InvalidRecipe();
                ++words;
                svg=abi.encodePacked(svg,'<text x="',l.x.toString(),'" y="',(l.y+l.arg).toString(),'" fill="',ink,'" font-family="monospace" font-weight="bold" font-size="',l.arg.toString(),'" textLength="',l.w.toString(),'" lengthAdjust="spacingAndGlyphs">',lettering,'</text>');
                l.h=l.arg+3;
            }else {
                if(l.tag<1 || l.tag>7 || l.h==0) revert InvalidRecipe();
                string memory scale=l.tag<4?' scale(.015625)':' scale(.03125 .015625)';
                string memory offset=l.tag>=6?' translate(-32 0)':'';
                string memory clip=l.tag<4?'':l.tag<6?' clip-path="url(#pl)"':' clip-path="url(#pr)"';
                bool flipped=l.tag==2 || l.tag==5 || l.tag==7;
                svg=abi.encodePacked(svg,'<g transform="translate(',l.x.toString(),' ',l.y.toString(),') scale(',l.w.toString(),' ',l.h.toString(),')',scale,offset,'"><g',clip,'><g color="',ink,'"',
                    flipped?' transform="translate(64 0) scale(-1 1)"':'','>',cut(l.arg),'</g></g></g>');
            }
            if(l.y+l.h>240) revert InvalidRecipe();
            for(uint256 j=0;j<i;j++){
                Layer memory b=boxes[j];
                if((l.tag==3 || b.tag==3) && l.x<b.x+b.w && b.x<l.x+l.w && l.y<b.y+b.h && b.y<l.y+l.h) revert InvalidRecipe();
            }
            boxes[i]=l;
        }
        if(cursor!=recipe.length || words==0 || words==count) revert InvalidRecipe();
        return abi.encodePacked(svg,'</svg>');
    }
}
