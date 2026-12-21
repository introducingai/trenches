"""Replay or answer a Press 73 Counterpoint score with Python 3.9+ only."""

import argparse
import hashlib
import json
from pathlib import Path
import struct
import sys

SCHEMA = "trenches/counterpoint/73"
SCORE = "0xd14dc4739dd86388c4fdcdfc9fa9eb4bee3ce904227c1f3e1be35ab3d852cae3"
# The pinned Press 73 registry binds a recipe digest to four modeled pitches.
ROWS = [
    [6, "89a43ba535414e3887bb7baf360023f73eb5c755edf7536e88110356ef174ec1",
     20326, 40652, 60978, 28342],
    [9, "62021e4fa41f652847cc35d2ba9e049d3c6056cf511fdf2da2beaa38980ee784",
     20814, 41627, 62441, 33953],
    [43, "1dd020b02df4267e5b2fa42d414253d25427fbe6cda72c36141c43cef9b7c5aa",
     31557, 63114, 94672, 9709],
    [852, "78cfab7a694bb50ba48da911e29f2a875271853c9763dabb4858ba7ee98d691a",
     18823, 37645, 56468, 18734],
]
MODES = {room: pitches for room, _, *pitches in ROWS}
FRAMES = 230400
MAX_BYTES = 32768
KEYS = {"parent", "turn", "from", "input", "room", "hz", "wavSha256", "head"}


def sha(data):
    return "0x" + hashlib.sha256(data).hexdigest()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique(pairs):
    require(len(pairs) == len(dict(pairs)), "Repeated JSON key")
    return dict(pairs)


def parse(blob):
    require(len(blob) <= MAX_BYTES, "Over 32 KiB")
    packet = json.loads(blob.decode("utf-8"), object_pairs_hook=unique)
    require(isinstance(packet, dict) and set(packet) == {"schema", "score", "turns"},
            "Expected a score with schema, score and turns")
    registry = json.dumps(ROWS, separators=(",", ":")).encode()
    require(packet["schema"] == SCHEMA and packet["score"] == SCORE == sha(registry),
            "Wrong schema, registry or score")
    turns = packet["turns"]
    require(isinstance(turns, list) and 1 <= len(turns) <= 32, "Expected 1 to 32 takes")
    prior = sha(b"T73G" + SCORE.encode())
    venue, pitch = 6, 20326
    for ordinal, item in enumerate(turns, 1):
        label = f"Take {ordinal} "
        require(isinstance(item, dict) and set(item) == KEYS, label + "has invalid fields")
        for k in ("turn", "from", "input", "room", "hz"):
            require(type(item[k]) is int, label + "requires an integer for " + k)
        require((ordinal, venue, pitch, prior) ==
                (item["turn"], item["from"], item["input"], item["parent"]),
                label + "breaks the previous cue")
        check_reply(venue, item["room"], item["hz"])
        expected = commitment(item)
        require(item["head"] == expected, label + "has a different head")
        venue, pitch, prior = item["room"], item["hz"], expected
    return turns


def check_reply(previous, room, hz):
    require(room != previous and hz in MODES.get(room, ()), "Choose a mode in another room")


def commitment(item):
    digest = item["wavSha256"]
    require(type(digest) is str and len(digest) == 66 and digest.startswith("0x")
            and all(c in "0123456789abcdef" for c in digest[2:]), "Invalid WAV digest")
    frame = struct.pack(">4s32sIHIHI32s", b"T73R", bytes.fromhex(item["parent"][2:]),
                        item["turn"], item["from"], item["input"], item["room"],
                        item["hz"], bytes.fromhex(digest[2:]))
    return sha(frame)


def half_wave(i):
    z = i * (24000 - i)
    return (16 * 32767 * z) // (5 * 24000**2 - 4 * z)


POSITIVE = tuple(map(half_wave, range(24000)))
OSC = POSITIVE + tuple(-x for x in POSITIVE)


def sample24(x):
    # PCM24 scaled by 2**23 - 1. Round half toward positive infinity.
    return (max(-32768, min(32768, x)) * 8388607 + 16384) // 32768


def render(src, pitch, dst, note):
    left = [0] * FRAMES
    right = [0] * FRAMES
    # Model entrance, two overtones, then recall. Each phase starts at zero.
    for freq, start, duration, attack, level, pan in (
        (pitch, 0, 178800, 1200, 67, 42),
        (MODES[src][3], 0, 38400, 180, 14, 35),
        (MODES[src][2], 1200, 20400, 120, 9, 65),
        (note, 50400, 180000, 1440, 67, 58),
        (MODES[dst][3], 50400, 42000, 180, 14, 68),
        (MODES[dst][2], 51600, 25200, 120, 9, 42),
        (pitch, 96000, 73200, 480, 15, 44),
        (note, 144000, 86400, 480, 19, 56),
    ):
        for i in range(duration):
            q = OSC[(i * freq // 100) % 48000]
            tail = duration - i
            env = min(65536, (i << 16) // attack, (tail << 16) // 28800)
            # Work in unsigned magnitude so every division truncates toward zero.
            strength = (abs(q) * level * env) >> 16
            strength = (strength * (32768 + (tail << 15) // duration)) >> 16
            sign = -1 if q < 0 else 1
            left[start + i] += sign * (strength * (100 - pan) // 10000)
            right[start + i] += sign * (strength * pan // 10000)
    size = FRAMES * 6
    wave = bytearray(struct.pack("<4sI8sIHHIIHH4sI", b"RIFF", size + 36, b"WAVEfmt ",
                                 16, 1, 2, 48000, 288000, 6, 24, b"data", size))
    for pair in zip(left, right):
        for value in pair:
            wave.extend(sample24(value).to_bytes(3, "little", signed=True))
    return bytes(wave)


def replay(blob, answer=None, compare=None):
    turns = parse(blob)
    if answer is not None:
        require(len(turns) < 32, "No more turns")
        check_reply(turns[-1]["room"], *answer)
    waves = []
    for item in turns:
        wav = render(item["from"], item["input"], item["room"], item["hz"])
        require(sha(wav) == item["wavSha256"], f"Take {item['turn']} differs from replay")
        waves.append(wav)
    if compare is not None:
        require(waves[-1] == compare, "The supplied WAV differs from the last input take")
    if answer is not None:
        prev = turns[-1]
        room, hz = answer
        wav = render(prev["room"], prev["hz"], room, hz)
        item = dict(parent=prev["head"], turn=len(turns)+1, input=prev["hz"],
                    room=room, hz=hz, wavSha256=sha(wav))
        item["from"] = prev["room"]
        item["head"] = commitment(item)
        turns.append(item)
        waves.append(wav)
    return {"schema": SCHEMA, "score": SCORE, "turns": turns}, waves


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("score", type=Path)
    parser.add_argument("--compare", type=Path, help="Check last input take byte for byte")
    parser.add_argument("--out", type=Path, help="New directory for score.json and WAVs")
    parser.add_argument("--answer", nargs=2, type=int, metavar=("ROOM", "CENTIHERTZ"))
    args = parser.parse_args()
    if args.answer and not args.out:
        parser.error("--answer requires --out")
    try:
        with args.score.open("rb") as stream:
            blob = stream.read(MAX_BYTES + 1)
        wav = None
        if args.compare:
            with args.compare.open("rb") as stream:
                wav = stream.read(FRAMES * 6 + 45)
        score, waves = replay(blob, args.answer, wav)
        if args.out:
            args.out.mkdir()
            for i, data in enumerate(waves, 1):
                (args.out / f"take-{i:02d}.wav").write_bytes(data)
            (args.out / "score.json").write_text(json.dumps(score, indent=2), encoding="utf-8")
        print(json.dumps({"replayed": len(waves), "last": score["turns"][-1]}))
        return 0
    except (OSError, ValueError, RecursionError) as error:
        print(f"Could not replay. {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
