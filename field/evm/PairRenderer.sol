// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;

import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// Immutable, non-executable plate data. The leading STOP is excluded on read.
contract PlateBytes {
    constructor(bytes memory packet) {
        bytes memory code = bytes.concat(hex"00", packet);
        assembly { return(add(code, 32), mload(code)) }
    }
}

/// Experimental discovery surface for an EVM Strata 0x Carrier birth expression.
interface IPairBirth {
    function births(uint256 id) external view returns (bytes32);
    function birthPlate(uint256 id) external view returns (address);
    function originPartner(uint256 id) external view returns (uint256);
    function renderer() external view returns (PairRenderer);
}

contract PairRenderer {
    using Strings for uint256;

    function readPlate(address blob) public view returns (string memory prefix, string memory svgStem) {
        bytes memory packet = new bytes(blob.code.length-1);
        assembly { extcodecopy(blob, add(packet, 32), 1, mload(packet)) }
        return abi.decode(packet,(string,string));
    }

    /// A canonical 8x8 relief stamp, readable forever from its receipt.
    function stamp(bytes8 cells,uint8 ink) public pure returns (bytes memory result) {
        string[4] memory inks=["#302923","#98503d","#425c58","#906a32"];
        result=abi.encodePacked('<svg x="354" y="216" width="112" height="112" viewBox="0 0 10 10"><rect width="10" height="10" fill="#efdfbb"/><g fill="',inks[ink],'">');
        for (uint256 y=0;y<8;y++) {
            for (uint256 x=0;x<8;x++) {
                if ((uint8(cells[y]) & (uint8(128)>>x)) != 0) {
                    result=abi.encodePacked(result,'<rect x="',(x+1).toString(),'" y="',(y+1).toString(),'" width="1" height="1"/>');
                }
            }
        }
        return bytes.concat(result,bytes('</g></svg>'));
    }

    function viewer(string memory image) private pure returns (string memory) {
        // CSS handles the loupe even when a marketplace disables scripts in its frame.
        return Base64.encode(abi.encodePacked(
            '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Plate loupe</title>',
            '<style>body{background:#211f1c;color:#eee3ce;font:16px system-ui;margin:1rem}figure{overflow:auto;margin:1rem 0}img{display:block;width:100%;height:auto}input:checked~figure img{width:180%;max-width:none}label{cursor:pointer}</style>',
            '<input id="zoom" type="checkbox"><label for="zoom"> Magnify plate</label><figure><img alt="Canonical studio plate" src="data:image/svg+xml;base64,',
            image,'"></figure></html>'
        ));
    }

    function uri(address blob,uint256 partner,uint256 posting,uint256 count,bool resident,bytes8 cells,uint8 ink) external view returns (string memory) {
        (string memory prefix,string memory svg)=readPlate(blob);
        bytes memory overlay=count>0&&!resident?stamp(cells,ink):bytes('');
        string memory image=Base64.encode(abi.encodePacked(svg,overlay,'</svg>'));
        bytes memory counters=abi.encodePacked(',{"trait_type":"',resident?'Current trench':'Current resident','","value":',posting.toString(),'},{"trait_type":"',resident?'Marks authored':'Wall marks','","value":',count.toString(),'}]');
        return string.concat("data:application/json;base64,",Base64.encode(abi.encodePacked(prefix,counters,',"origin_partner":',partner.toString(),',"image":"data:image/svg+xml;base64,',image,'","animation_url":"data:text/html;base64,',viewer(image),'"}')));
    }
}
