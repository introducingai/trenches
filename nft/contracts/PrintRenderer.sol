// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.30;
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// Write-once code storage. STOP is outside the content; no external service resolves an image.
contract ArtworkBytes {
    constructor(bytes memory payload) {
        require(payload.length > 0 && payload.length < 24576, "art length");
        bytes memory runtime = bytes.concat(hex"00", payload);
        assembly ("memory-safe") { return(add(runtime,32), mload(runtime)) }
    }
}

contract PrintRenderer {
    using Strings for uint256;
    address public immutable plan;
    address public immutable portrait;
    address public immutable trenchTraits;
    address public immutable residentTraits;
    bytes32 public immutable packageHash;
    constructor(bytes memory p, bytes memory r, bytes memory ta, bytes memory ra) {
        plan = address(new ArtworkBytes(p)); portrait = address(new ArtworkBytes(r));
        trenchTraits = address(new ArtworkBytes(ta)); residentTraits = address(new ArtworkBytes(ra));
        packageHash = sha256(abi.encode("trenches/paper/1",sha256(p),sha256(r),sha256(ta),sha256(ra)));
    }
    function read(address pointer) public view returns (bytes memory data) {
        uint256 length = pointer.code.length - 1;
        data = new bytes(length);
        assembly ("memory-safe") { extcodecopy(pointer,add(data,32),1,length) }
    }
    function imageURI(bytes memory svg) public pure returns (string memory) {
        return string.concat("data:image/svg+xml;base64,",Base64.encode(svg));
    }
    function jsonURI(bytes memory json) private pure returns (string memory) {
        return string.concat("data:application/json;base64,",Base64.encode(json));
    }
    function residentURI(address trench,address desk) external view returns (string memory) {
        return jsonURI(abi.encodePacked('{"name":"Billposter / 0003","description":"Locked resident of the Returned Enclosure. Original studio plate.","image":"',
            imageURI(read(portrait)),'","attributes":',read(residentTraits),',"properties":{"profile":"csc-trenches/1","trench_collection":"',Strings.toHexString(trench),'","trench_token_id":"1","resident_account":"',Strings.toHexString(desk),'","study_edition":3}}'));
    }
    // Native vector shapes. The two compact recipe bytes control staging and ink at each revision.
    function printSvg(uint8 gesture,uint8 ink) internal pure returns (string memory) {
        string[3] memory inks = [string("#8e382b"),"#176666","#7c5b18"];
        string memory stroke=inks[ink];
        string memory blockArt;
        if (gesture==1) blockArt='<path d="M13 17h186v64l-24-6-20 8-26-7-19 8-26-7-24 7-47-8z"/><text x="24" y="53">ROOM TO LET</text>';
        else if (gesture==2) blockArt='<path d="M15 15h91v68H15zM113 23h89v60h-89z"/><text x="21" y="55">STILL</text><text x="121" y="65">HERE?</text>';
        else blockArt='<path d="M17 20h181v56H17z"/><text x="27" y="55">SAVED A SEAT</text><path d="M125 72h58v5h-58z"/>';
        return string.concat('<g class="poster" transform="translate(22 370)" fill="',stroke,'"><style>.poster text{font:bold 17px monospace;fill:#fff8df}</style>',blockArt,'</g>');
    }
    function render(uint256 version,uint8 gesture,uint8 ink) public view returns (bytes memory) {
        // Nested unmodified SVG roots keep the real plan and generated character plate independently recoverable.
        return abi.encodePacked('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><rect width="640" height="480" fill="#e5decb"/>',
            '<svg width="470" height="343" x="10" y="26" viewBox="0 0 480 340">',read(plan),'</svg>',
            '<svg x="436" y="42" width="178" height="178" viewBox="0 0 256 256">',read(portrait),'</svg>',
            '<path d="M22 358h595" stroke="#716650"/><g font-family="monospace" fill="#312e28">',
            '<text x="26" y="30" font-size="16">THE TRENCHES / 0003</text><text x="438" y="259" font-size="18">BILLPOSTER</text>',
            '<text x="438" y="279" font-size="12">PASTE BRUSH</text></g>',
            version==0 ? '<text x="38" y="419" font-family="monospace" fill="#625d50">THE WALL IS OPEN</text>' : printSvg(gesture,ink),
            '<text x="445" y="420" font-family="monospace" font-size="15" fill="#373127">WALL STATE ',version.toString(),'</text></svg>');
    }
    function gameURI(bytes calldata svg,uint256 version,address resident,address desk) external view returns(string memory) {
        return jsonURI(abi.encodePacked('{"name":"Trench 0003 / Returned Enclosure","description":"Winning original-kit impression from the Cut Room.","image":"',
            imageURI(svg),'","attributes":',read(trenchTraits),',"properties":{"profile":"csc-trenches/press/1","wall_version":',version.toString(),
            ',"study_edition":3,"resident_collection":"',Strings.toHexString(resident),'","resident_token_id":"1","resident_account":"',Strings.toHexString(desk),'","plan_image":"',imageURI(read(plan)),'"}}'));
    }
    function trenchURI(uint256 version,uint8 gesture,uint8 ink,address resident,address desk) external view returns (string memory) {
        bytes memory traits=read(trenchTraits);
        require(traits.length>=2 && traits[traits.length-1]=="]","trait list");
        assembly ("memory-safe") { mstore(traits,sub(mload(traits),1)) }
        return jsonURI(abi.encodePacked('{"name":"Trench 0003 / Returned Enclosure","description":"A paired CSC proof. The resident and wall travel with the trench.","image":"',
            imageURI(render(version,gesture,ink)),'","attributes":',traits,',{"trait_type":"Wall impressions","value":',version.toString(),'}],"properties":{"profile":"csc-trenches/1","resident_collection":"',Strings.toHexString(resident),'","resident_token_id":"1","resident_account":"',Strings.toHexString(desk),'","study_edition":3}}'));
    }
}
