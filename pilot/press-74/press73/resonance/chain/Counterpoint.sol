// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// Press 73. Local musical score only. No custody, token or external oracle.
contract Counterpoint {
    // SHA-256 of the compact room score in resonator.js.
    bytes32 public constant SCORE = 0xd14dc4739dd86388c4fdcdfc9fa9eb4bee3ce904227c1f3e1be35ab3d852cae3;
    // SHA-256 of ASCII "T73G" followed by the lowercase 0x-prefixed SCORE.
    bytes32 public constant OPENING = 0xff2d21d1ab098a404fff091c34051f53d92622a7205557e16e8f1fd50e71ed48;

    bytes32 private last;
    uint32 private turns;
    uint16 private room;
    uint32 private outgoing;

    event Answer(
        bytes32 indexed head, bytes32 indexed parent, address indexed caller,
        uint32 turn, uint16 from, uint32 input, uint16 to, uint32 output, bytes32 wavSha256
    );

    function read() public view returns (bytes32 head, uint32 turn, uint16 id, uint32 frequency) {
        if (turns == 0) return (OPENING, 0, 6, 20326);
        return (last, turns, room, outgoing);
    }

    // Frequencies are integer hundredths of a hertz, with four choices per room.
    function accepts(uint16 id, uint32 f) public pure returns (bool) {
        if (id == 6) return f == 20326 || f == 40652 || f == 60978 || f == 28342;
        if (id == 9) return f == 20814 || f == 41627 || f == 62441 || f == 33953;
        if (id == 43) return f == 31557 || f == 63114 || f == 94672 || f == 9709;
        if (id == 852) return f == 18823 || f == 37645 || f == 56468 || f == 18734;
        return false;
    }

    // Each performance quotes the last frequency and hands a different room the part.
    function answer(bytes32 parent, uint32 input, uint16 to, uint32 output, bytes32 wavSha256)
        external returns (bytes32 head, uint32 turn)
    {
        (bytes32 expected, uint32 depth, uint16 from, uint32 hz) = read();
        require(expected == parent && hz == input, "New cue");
        require(to != from && accepts(to, output), "Room or mode");
        require(wavSha256 != 0, "Missing file digest");
        turn = depth + 1;
        head = sha256(abi.encodePacked(bytes4("T73R"), parent, turn, from, input, to, output, wavSha256));
        last = head;
        turns = turn;
        room = to;
        outgoing = output;
        emit Answer(head, parent, msg.sender, turn, from, input, to, output, wavSha256);
    }
}
