// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.30;

/// Two-founder local carrier study. Coordinates are interleaved PCM16 little-endian.
contract FounderStudy {
    address immutable curator = msg.sender;
    mapping(uint256 => bytes) private roots;
    mapping(uint256 => uint8) public depth;
    bytes public sine;
    bytes constant HEADER = hex"524946462408000057415645666d7420100000000100020080bb000000ee0200040010006461746100080000";

    constructor(bytes memory graft, bytes memory lobo, bytes memory table) {
        require(graft.length == 2048 && lobo.length == 2048 && table.length == 1024);
        roots[1] = graft;
        roots[2] = lobo;
        sine = table;
    }

    function practice(uint256 id) external {
        require(msg.sender == curator && (id == 1 || id == 2) && depth[id] == 0);
        depth[id] = 1;
    }

    function ground(uint256 id) public view returns (bytes memory) {
        require(id == 1 || id == 2);
        return roots[id];
    }

    function sample(bytes memory b, uint256 offset) private pure returns (int16) {
        return int16(uint16(uint8(b[offset])) | (uint16(uint8(b[offset+1])) << 8));
    }

    function carrierLite(uint256 id, uint8 at) external view returns (bytes memory) {
        bytes memory pcm = ground(id);
        require(at <= depth[id]);
        if (at == 1) {
            bytes memory wave = sine;
            for (uint256 i; i < 1024; ++i) {
                uint256 frame = i / 2;
                uint256 phase = i % 2 == 0 ? frame * 5 : frame * 7 + 128;
                int16 value = sample(pcm,2*i) + sample(wave,2*(phase%512));
                require(value >= -26214 && value <= 26214);
                pcm[2*i] = bytes1(uint8(uint16(value)));
                pcm[2*i+1] = bytes1(uint8(uint16(value)>>8));
            }
        }
        return bytes.concat(HEADER,pcm);
    }
}
