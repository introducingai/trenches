// Generate the scalar Keccak-f[1600] round from FIPS 202's fixed 5×5 offsets.
// The source library supplies the same adjacent state, scratch and RC layout as its packed round.
export function scalarLibrary() {
    const rho = [
        [0, 1, 62, 28, 27],
        [36, 44, 6, 55, 20],
        [3, 10, 43, 25, 39],
        [41, 45, 15, 21, 8],
        [18, 2, 61, 56, 14]
    ];
    const pointer = (base, word) => word ? 'add(' + base + ', ' + 32*word + ')' : base;
    const load = (base, index) => 'mload(' + pointer(base, index) + ')';
    const chi = (i) => 'xor(b'+i+', and(not(b'+((i+1)%5)+'), b'+((i+2)%5)+'))';
    const round = [];
    for (let x = 0; x < 5; x++) {
        const parity = Array.from({length:5},(_,y)=>load('a',x+5*y)).reduce((a,b)=>'xor('+a+', '+b+')');
        round.push('let c'+x+' := '+parity);
    }
    for (let x = 0; x < 5; x++) {
        round.push('mstore('+pointer('d',x)+', xor(c'+((x+4)%5)+', rot(c'+((x+1)%5)+', 1)))');
    }
    for (let row = 0; row < 5; row++) {
        round.push('{');
        for (let col = 0; col < 5; col++) {
            // B[y][2*x+3*y] = ROT(A[x][y] ^ D[x], rho[x][y]); inv(2) = 3 mod 5.
            const y = col, x = (3*(row-3*y)%5+5)%5, rotation = rho[y][x];
            const lane = 'xor('+load('a',x+5*y)+', '+load('d',x)+')';
            round.push('    let b'+col+' := '+(rotation ? 'rot('+lane+', '+rotation+')' : lane));
        }
        for (let i = 0; i < 5; i++) {
            round.push('    mstore('+pointer('o',row*5+i)+', '+chi(i)+')');
        }
        round.push('}');
    }
    return `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

// The one-stream SHAKE input occupies the low 64 bits of each lane word.
// Four identical copies of that lane make a 256-bit rotation equivalent to
// four independent 64-bit rotations, without per-rotation masks.
library ScalarShake {
    function permute(uint256 state) internal pure {
        assembly ("memory-safe") {
            function rot(v, n) -> r {
                r := or(shl(n, v), shr(sub(256, n), v))
            }
            function round(a, o, d) {
${round.map(line=>'                '+line).join('\n')}
            }
            for { let offset := 0 } lt(offset, 800) { offset := add(offset, 32) } {
                let p := add(state, offset)
                mstore(p, mul(and(mload(p), 0xffffffffffffffff),
                    0x1000000000000000100000000000000010000000000000001))
            }
            let scratch := add(state, 0x320)
            let constants := add(state, 0x640)
            let d := add(state, 0x940)
            for { let rc := constants } lt(rc, add(constants, 768)) { rc := add(rc, 64) } {
                round(state, scratch, d)
                mstore(scratch, xor(mload(scratch), mload(rc)))
                round(scratch, state, d)
                mstore(state, xor(mload(state), mload(add(rc, 32))))
            }
        }
    }
}
`;
}
