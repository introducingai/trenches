// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @dev FIPS 202 SHA3-256. The EVM KECCAK256 opcode uses different padding.
/// The 25 little-endian lanes are laid out in x + 5*y order.
/// Unrolled lane offsets and rotations are constants from Keccak-f[1600].
library Sha3 {
    function digest(bytes memory input) internal pure returns (bytes32 result) {
        uint256 rate = 136;
        uint256 paddedLength = (input.length / rate + 1) * rate;
        bytes memory padded = new bytes(paddedLength);
        bytes memory constants = hex"00000000000000010000000000008082800000000000808a8000000080008000000000000000808b000000008000000180000000800080818000000000008009000000000000008a00000000000000880000000080008009000000008000000a000000008000808b800000000000008b8000000000008089800000000000800380000000000080028000000000000080000000000000800a800000008000000a8000000080008081800000000000808000000000800000018000000080008008";
        assembly ("memory-safe") {
            function reverse64(v) -> w {
                v := or(shl(8,and(v,0x00ff00ff00ff00ff)), and(shr(8,v),0x00ff00ff00ff00ff))
                v := or(shl(16,and(v,0x0000ffff0000ffff)), and(shr(16,v),0x0000ffff0000ffff))
                w := or(shl(32,and(v,0xffffffff)),shr(32,v))
            }
            function rotate(v, n) -> w {
                w := or(and(shl(n,v),0xffffffffffffffff),shr(sub(64,n),v))
            }
            let data := add(padded,32)
            let inputData := add(input,32)
            let n := mload(input)
            for { let i := 0 } lt(i, n) { i := add(i,32) } { mstore(add(data,i),mload(add(inputData,i))) }
            // Zero the over-copied tail without writing past paddedLength's allocation.
            let partial := mod(n,32)
            if partial {
                let last := add(data,sub(n,partial))
                let mask := not(sub(shl(mul(sub(32,partial),8),1),1))
                mstore(last,and(mload(last),mask))
            }
            mstore8(add(data,n),0x06)
            let end := add(data,sub(paddedLength,1))
            mstore8(end,or(byte(0,mload(end)),0x80))
            let a := mload(0x40)
            let b := add(a,800)
            mstore(0x40,add(b,800))
            for { let off := 0 } lt(off,800) { off := add(off,32) } { mstore(add(a,off),0) }
            for { let pos := 0 } lt(pos,paddedLength) { pos := add(pos,136) } {
                for { let i := 0 } lt(i,17) { i := add(i,1) } {
                    let lane := add(a,mul(i,32))
                    mstore(lane,xor(mload(lane),reverse64(shr(192,mload(add(add(data,pos),mul(i,8)))))))
                }
                for { let r := 0 } lt(r,24) { r := add(r,1) } {
                    // Theta column parities.
                    let c0 := xor(xor(xor(xor(mload(a),mload(add(a,160))),mload(add(a,320))),mload(add(a,480))),mload(add(a,640)))
                    let c1 := xor(xor(xor(xor(mload(add(a,32)),mload(add(a,192))),mload(add(a,352))),mload(add(a,512))),mload(add(a,672)))
                    let c2 := xor(xor(xor(xor(mload(add(a,64)),mload(add(a,224))),mload(add(a,384))),mload(add(a,544))),mload(add(a,704)))
                    let c3 := xor(xor(xor(xor(mload(add(a,96)),mload(add(a,256))),mload(add(a,416))),mload(add(a,576))),mload(add(a,736)))
                    let c4 := xor(xor(xor(xor(mload(add(a,128)),mload(add(a,288))),mload(add(a,448))),mload(add(a,608))),mload(add(a,768)))
                    // Apply theta, rho and pi into the scratch lanes.
                    {
                        let d := xor(c4,rotate(c1,1))
                        mstore(b,xor(mload(a),d))
                        mstore(add(b,512),rotate(xor(mload(add(a,160)),d),36))
                        mstore(add(b,224),rotate(xor(mload(add(a,320)),d),3))
                        mstore(add(b,736),rotate(xor(mload(add(a,480)),d),41))
                        mstore(add(b,448),rotate(xor(mload(add(a,640)),d),18))
                    }
                    {
                        let d := xor(c0,rotate(c2,1))
                        mstore(add(b,320),rotate(xor(mload(add(a,32)),d),1))
                        mstore(add(b,32),rotate(xor(mload(add(a,192)),d),44))
                        mstore(add(b,544),rotate(xor(mload(add(a,352)),d),10))
                        mstore(add(b,256),rotate(xor(mload(add(a,512)),d),45))
                        mstore(add(b,768),rotate(xor(mload(add(a,672)),d),2))
                    }
                    {
                        let d := xor(c1,rotate(c3,1))
                        mstore(add(b,640),rotate(xor(mload(add(a,64)),d),62))
                        mstore(add(b,352),rotate(xor(mload(add(a,224)),d),6))
                        mstore(add(b,64),rotate(xor(mload(add(a,384)),d),43))
                        mstore(add(b,576),rotate(xor(mload(add(a,544)),d),15))
                        mstore(add(b,288),rotate(xor(mload(add(a,704)),d),61))
                    }
                    {
                        let d := xor(c2,rotate(c4,1))
                        mstore(add(b,160),rotate(xor(mload(add(a,96)),d),28))
                        mstore(add(b,672),rotate(xor(mload(add(a,256)),d),55))
                        mstore(add(b,384),rotate(xor(mload(add(a,416)),d),25))
                        mstore(add(b,96),rotate(xor(mload(add(a,576)),d),21))
                        mstore(add(b,608),rotate(xor(mload(add(a,736)),d),56))
                    }
                    {
                        let d := xor(c3,rotate(c0,1))
                        mstore(add(b,480),rotate(xor(mload(add(a,128)),d),27))
                        mstore(add(b,192),rotate(xor(mload(add(a,288)),d),20))
                        mstore(add(b,704),rotate(xor(mload(add(a,448)),d),39))
                        mstore(add(b,416),rotate(xor(mload(add(a,608)),d),8))
                        mstore(add(b,128),rotate(xor(mload(add(a,768)),d),14))
                    }
                    // Chi rows and iota round constant.
                    mstore(a,xor(xor(mload(b),and(not(mload(add(b,32))),mload(add(b,64)))),shr(192,mload(add(add(constants,32),mul(r,8))))))
                    mstore(add(a,32),xor(mload(add(b,32)),and(not(mload(add(b,64))),mload(add(b,96)))))
                    mstore(add(a,64),xor(mload(add(b,64)),and(not(mload(add(b,96))),mload(add(b,128)))))
                    mstore(add(a,96),xor(mload(add(b,96)),and(not(mload(add(b,128))),mload(b))))
                    mstore(add(a,128),xor(mload(add(b,128)),and(not(mload(b)),mload(add(b,32)))))
                    mstore(add(a,160),xor(mload(add(b,160)),and(not(mload(add(b,192))),mload(add(b,224)))))
                    mstore(add(a,192),xor(mload(add(b,192)),and(not(mload(add(b,224))),mload(add(b,256)))))
                    mstore(add(a,224),xor(mload(add(b,224)),and(not(mload(add(b,256))),mload(add(b,288)))))
                    mstore(add(a,256),xor(mload(add(b,256)),and(not(mload(add(b,288))),mload(add(b,160)))))
                    mstore(add(a,288),xor(mload(add(b,288)),and(not(mload(add(b,160))),mload(add(b,192)))))
                    mstore(add(a,320),xor(mload(add(b,320)),and(not(mload(add(b,352))),mload(add(b,384)))))
                    mstore(add(a,352),xor(mload(add(b,352)),and(not(mload(add(b,384))),mload(add(b,416)))))
                    mstore(add(a,384),xor(mload(add(b,384)),and(not(mload(add(b,416))),mload(add(b,448)))))
                    mstore(add(a,416),xor(mload(add(b,416)),and(not(mload(add(b,448))),mload(add(b,320)))))
                    mstore(add(a,448),xor(mload(add(b,448)),and(not(mload(add(b,320))),mload(add(b,352)))))
                    mstore(add(a,480),xor(mload(add(b,480)),and(not(mload(add(b,512))),mload(add(b,544)))))
                    mstore(add(a,512),xor(mload(add(b,512)),and(not(mload(add(b,544))),mload(add(b,576)))))
                    mstore(add(a,544),xor(mload(add(b,544)),and(not(mload(add(b,576))),mload(add(b,608)))))
                    mstore(add(a,576),xor(mload(add(b,576)),and(not(mload(add(b,608))),mload(add(b,480)))))
                    mstore(add(a,608),xor(mload(add(b,608)),and(not(mload(add(b,480))),mload(add(b,512)))))
                    mstore(add(a,640),xor(mload(add(b,640)),and(not(mload(add(b,672))),mload(add(b,704)))))
                    mstore(add(a,672),xor(mload(add(b,672)),and(not(mload(add(b,704))),mload(add(b,736)))))
                    mstore(add(a,704),xor(mload(add(b,704)),and(not(mload(add(b,736))),mload(add(b,768)))))
                    mstore(add(a,736),xor(mload(add(b,736)),and(not(mload(add(b,768))),mload(add(b,640)))))
                    mstore(add(a,768),xor(mload(add(b,768)),and(not(mload(add(b,640))),mload(add(b,672)))))
                }
            }
            result := or(or(shl(192,reverse64(mload(a))),shl(128,reverse64(mload(add(a,32))))),
                         or(shl(64,reverse64(mload(add(a,64)))),reverse64(mload(add(a,96)))))
        }
    }
}
