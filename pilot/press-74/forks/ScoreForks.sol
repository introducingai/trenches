// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// Experimental registry of Press 73 score claims. Replay the full path before use.
contract ScoreForks {
    bytes32 public constant SCORE = 0xd14dc4739dd86388c4fdcdfc9fa9eb4bee3ce904227c1f3e1be35ab3d852cae3;
    bytes32 public constant OPENING = 0xff2d21d1ab098a404fff091c34051f53d92622a7205557e16e8f1fd50e71ed48;
    uint32 public constant LIMIT = 32;

    struct Cue {
        bytes32 parent;
        bytes32 wavSha256;
        uint32 turn;
        uint16 room;
        uint32 hz; // hundredths of a hertz
    }
    mapping(bytes32 => Cue) private cues;
    event Answer(bytes32 indexed parent, bytes32 indexed head);

    function read(bytes32 head) public view returns (Cue memory cue) {
        if (head == OPENING) return Cue(0, 0, 0, 6, 20326);
        cue = cues[head];
        require(cue.turn != 0, "Unknown cue");
    }

    function accepts(uint16 id, uint32 f) public pure returns (bool) {
        if (id == 6) return f == 20326 || f == 40652 || f == 60978 || f == 28342;
        if (id == 9) return f == 20814 || f == 41627 || f == 62441 || f == 33953;
        if (id == 43) return f == 31557 || f == 63114 || f == 94672 || f == 9709;
        if (id == 852) return f == 18823 || f == 37645 || f == 56468 || f == 18734;
        return false;
    }

    function answer(bytes32 parent, uint32 input, uint16 to, uint32 output, bytes32 wavSha256)
        public returns (bytes32 head, uint32 turn)
    {
        Cue memory prev = read(parent);
        require(prev.turn < LIMIT, "32 turns");
        require(input == prev.hz, "Wrong pitch");
        require(to != prev.room && accepts(to, output), "Room or mode");
        require(wavSha256 != 0, "Missing file digest");
        turn = prev.turn + 1;
        head = sha256(abi.encodePacked(bytes4("T73R"), parent, turn, prev.room, input, to, output, wavSha256));
        require(head != OPENING, "Reserved cue");
        // Re-submitting a claim creates neither another edge nor any priority.
        if (cues[head].turn == 0) {
            cues[head] = Cue(parent, wavSha256, turn, to, output);
            emit Answer(parent, head);
        }
    }
}
