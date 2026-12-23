// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

/// @notice Media is appended directly to each reader's runtime followed by a
/// two-byte big-endian packet length. No storage, callbacks, or network reads.
abstract contract MotionReader {
    function packet() public pure returns (bytes memory a) {
        uint256 length;
        assembly {
            codecopy(0, sub(codesize(), 2), 2)
            length := shr(240, mload(0))
            if gt(add(length, 2), codesize()) { revert(0, 0) }
        }
        a = new bytes(length);
        assembly { codecopy(add(a, 32), sub(sub(codesize(), 2), length), length) }
    }
    function tag() internal pure virtual returns (uint256);
    function indices(bytes memory a, uint256 start, uint256 count, uint256 area, uint256 colors)
        internal pure virtual returns (bytes memory);

    /// @notice frameCount successive frames in RGBA8 row-major order, alpha 255.
    function rgba() external pure returns (bytes memory) {
        return render(0, false);
    }

    /// @notice Frame number is zero-based.
    function frame(uint256 frameIndex) external pure returns (bytes memory) {
        return render(frameIndex, true);
    }

    function render(uint256 frameIndex, bool single) internal pure returns (bytes memory result) {
        bytes memory a = packet();
        require(a.length >= 8);
        require(uint8(a[0]) == 0x53 && uint8(a[1]) == tag() && uint8(a[2]) == 1);
        uint256 area = uint8(a[3]) * uint256(uint8(a[4]));
        uint256 frames = uint8(a[5]);
        uint256 colors = uint8(a[7]);
        uint256 start = 8 + 3 * colors;
        uint256 count = area * frames;
        require(area != 0 && uint8(a[3]) <= 64 && uint8(a[4]) <= 64);
        require(frames != 0 && frames <= 32 && uint8(a[6]) != 0 && uint8(a[6]) <= 60);
        require(colors != 0 && colors <= 16 && count <= 32768 && a.length <= 32768);
        require(start <= a.length && (!single || frameIndex < frames));
        bytes memory pixels = indices(a, start, count, area, colors);
        uint256 n = single ? area : count;
        result = new bytes(4*n);
        assembly {
            let lookup := add(a, 40)
            let p := add(add(pixels, 32), mul(frameIndex, area))
            let out := add(result, 32)
            let end := add(out, mul(n, 4))
            // mstore writes 32 bytes; the last 28 overlap reserved scratch memory.
            mstore(0x40, add(mload(0x40), 32))
            for {} lt(out,end) { out := add(out,4) p := add(p,1) } {
                let index := byte(0,mload(p))
                if iszero(lt(index,colors)) { revert(0,0) }
                let rgb := shr(232, mload(add(lookup, mul(index, 3))))
                mstore(out, shl(224, or(shl(8,rgb), 255)))
            }
        }
    }
}

contract RawReader is MotionReader {
    function tag() internal pure override returns (uint256) { return 0x52; }
    function indices(bytes memory a, uint256 start, uint256 count, uint256, uint256)
        internal pure override returns (bytes memory pixels) {
        require(a.length == start + count);
        pixels = new bytes(count);
        assembly {
            let p := add(pixels, 32)
            let src := add(add(a, 32),start)
            for { let i := 0 } lt(i,count) { i := add(i,32) } { mstore(add(p,i),mload(add(src,i))) }
        }
    }
}

/// @notice Tightly packed baseline for the eight-color (three-bit) corpus.
/// Each byte stream uses most-significant bits first; final unused bits are zero.
contract PackedReader is MotionReader {
    function tag() internal pure override returns (uint256) { return 0x42; }
    function indices(bytes memory a, uint256 start, uint256 count, uint256, uint256 colors)
        internal pure override returns (bytes memory pixels) {
        require(colors == 8 && a.length == start + (count * 3 + 7) / 8);
        pixels = new bytes(count);
        assembly {
            let p := add(pixels,32)
            let src := add(add(a,32),start)
            for { let i := 0 } lt(i,count) { i := add(i,1) } {
                let bitpos := mul(i,3)
                let word := mload(add(src,shr(3,bitpos)))
                mstore8(add(p,i), and(shr(sub(253,and(bitpos,7)),word),7))
            }
        }
    }
}

contract S1Reader is MotionReader {
    function tag() internal pure override returns (uint256) { return 0x50; }
    function indices(bytes memory a, uint256 start, uint256 count, uint256 area, uint256 colors)
        internal pure override returns (bytes memory pixels) {
        pixels = new bytes(count);
        assembly {
            let src := add(a,32)
            let end := add(src,mload(a))
            let pos := add(src,start)
            let out := add(pixels,32)
            let limit := add(out,count)
            let edge := add(out,area)
            for {} lt(out,limit) {} {
                if iszero(lt(pos,end)) { revert(0,0) }
                let cmd := byte(0,mload(pos))
                let len := add(and(cmd,63),1)
                pos := add(pos,1)
                let next := add(out,len)
                if gt(next,edge) { revert(0,0) }
                switch shr(6,cmd)
                case 0 {
                    if gt(add(pos,len),end) { revert(0,0) }
                    for {} lt(out,next) { out := add(out,1) pos := add(pos,1) } {
                        let index := byte(0,mload(pos))
                        if iszero(lt(index,colors)) { revert(0,0) }
                        mstore8(out,index)
                    }
                }
                case 1 {
                    if iszero(lt(pos,end)) { revert(0,0) }
                    let index := byte(0,mload(pos))
                    if iszero(lt(index,colors)) { revert(0,0) }
                    pos := add(pos,1)
                    for {} lt(out,next) { out := add(out,1) } { mstore8(out,index) }
                }
                default {
                    let distance := area
                    if eq(shr(6,cmd),3) {
                        if gt(add(pos,2),end) { revert(0,0) }
                        distance := shr(240,mload(pos))
                        pos := add(pos,2)
                    }
                    if or(iszero(distance),gt(distance,sub(out,add(pixels,32)))) { revert(0,0) }
                    for {} lt(out,next) { out := add(out,1) } {
                        mstore8(out,byte(0,mload(sub(out,distance))))
                    }
                }
                if eq(out,edge) { edge := add(edge,area) }
            }
            if iszero(eq(pos,end)) { revert(0,0) }
        }
    }
}

/// @dev Isolated measuring apparatus, never deployed as a media dependency.
contract ReadGauge {
    function time(address reader, bytes calldata query) external view returns (uint256 consumed, bytes memory result) {
        uint256 before = gasleft();
        (bool ok, bytes memory output) = reader.staticcall(query);
        consumed = before - gasleft();
        require(ok, "media reader reverted");
        return (consumed, output);
    }
}
