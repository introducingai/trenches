// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

/// Experimental second implementation of S1. Compressed commands operate on RGBA
/// output directly. Backreferences may overlap and are handled from left to right.
contract FusedMotion {
    function packet() public pure returns (bytes memory a) {
        uint256 n;
        assembly {
            codecopy(0,sub(codesize(),2),2)
            n := shr(240,mload(0))
            if gt(add(n,2),codesize()) {revert(0,0)}
        }
        a = new bytes(n);
        assembly {codecopy(add(a,32),sub(sub(codesize(),2),n),n)}
    }
    function rgba() external pure returns (bytes memory) {return render(0,false);}
    function frame(uint256 frameIndex) external pure returns (bytes memory) {return render(frameIndex,true);}
    function render(uint256 frameIndex, bool single) internal pure returns (bytes memory result) {
        bytes memory a = packet();
        assembly {
            let src := add(a,32)
            let head := mload(src)
            if iszero(eq(shr(232,head),0x535001)) {revert(0,0)}
            let w := byte(3,head)
            let h := byte(4,head)
            let f := byte(5,head)
            let hz := byte(6,head)
            let colors := byte(7,head)
            if or(or(or(iszero(w),gt(w,64)),or(iszero(h),gt(h,64))),or(iszero(f),gt(f,32))) {revert(0,0)}
            if or(or(iszero(hz),gt(hz,60)),or(iszero(colors),gt(colors,16))) {revert(0,0)}
            let size := mul(w,h)
            let count := mul(size,f)
            if or(gt(count,32768),gt(mload(a),32768)) {revert(0,0)}
            if and(single,iszero(lt(frameIndex,f))) {revert(0,0)}
            let palette := add(src,8)
            let pos := add(palette,mul(3,colors))
            let end := add(src,mload(a))
            let frameBytes := shl(2,size)
            let outBytes := shl(2,count)
            result := mload(0x40)
            mstore(result,outBytes)
            let start := add(result,32)
            let out := start
            let edge := add(start,frameBytes)
            let limit := add(start,outBytes)
            // The fast word-at-a-time writes may cross a command boundary by 28
            // bytes. Later commands fill those bytes. Reserve room past return data.
            mstore(0x40,and(add(limit,63),not(31)))
            for {} lt(out,limit) {} {
                if iszero(lt(pos,end)) {revert(0,0)}
                let cmd := byte(0,mload(pos))
                pos := add(pos,1)
                let len := add(and(cmd,63),1)
                let next := add(out,shl(2,len))
                if gt(next,edge) {revert(0,0)}
                switch shr(6,cmd)
                case 0 {
                    if gt(add(pos,len),end) {revert(0,0)}
                    for {} lt(out,next) {out:=add(out,4) pos:=add(pos,1)} {
                        let index := byte(0,mload(pos))
                        if iszero(lt(index,colors)) {revert(0,0)}
                        let rgb := shr(232,mload(add(palette,mul(index,3))))
                        mstore(out,shl(224,or(shl(8,rgb),255)))
                    }
                }
                case 1 {
                    if iszero(lt(pos,end)) {revert(0,0)}
                    let index := byte(0,mload(pos))
                    if iszero(lt(index,colors)) {revert(0,0)}
                    pos:=add(pos,1)
                    let rgb := shr(232,mload(add(palette,mul(index,3))))
                    let word:=mul(or(shl(8,rgb),255),0x100000001000000010000000100000001000000010000000100000001)
                    for {} lt(out,next) {out:=add(out,32)} {mstore(out,word)}
                    out:=next
                }
                default {
                    let back := frameBytes
                    if eq(shr(6,cmd),3) {
                        if gt(add(pos,2),end) {revert(0,0)}
                        back:=shl(2,shr(240,mload(pos)))
                        pos:=add(pos,2)
                    }
                    if or(iszero(back),gt(back,sub(out,start))) {revert(0,0)}
                    // A 32-byte forward copy is safe only when the next word is
                    // fully present. Short offsets need at most one-pixel strides.
                    let stride:=32
                    if lt(back,32) {stride:=4}
                    for {} lt(out,next) {out:=add(out,stride)} {mstore(out,mload(sub(out,back)))}
                    out:=next
                }
                if eq(out,edge) {edge:=add(edge,frameBytes)}
            }
            if iszero(eq(pos,end)) {revert(0,0)}
            if single {
                result:=add(result,mul(frameIndex,frameBytes))
                mstore(result,frameBytes)
            }
        }
    }
}
