"""Decode SLB1 safely in Python, without executing the reader carried in the archive."""
import argparse
import hashlib
import json
from pathlib import Path

def ensure(ok, message):
    if not ok:
        raise ValueError(message)

class Reader:
    def __init__(self, data):
        self.data = data
        self.at = 0

    def take(self, size):
        ensure(0 <= size <= len(self.data) - self.at, "Truncated archive")
        result = self.data[self.at:self.at + size]
        self.at += size
        return result

    def number(self, size=1):
        return int.from_bytes(self.take(size), "big")

    def end(self):
        ensure(self.at == len(self.data), "Unused trailing bytes")

def unpack(source, count, bits):
    raw = source.take((count * bits + 7) // 8)
    # Count is bounded by the declared geometry.
    whole = int.from_bytes(raw, "big")
    pad = len(raw) * 8 - count * bits
    ensure(whole & ((1 << pad) - 1) == 0, "Nonzero terminal bits")
    return [(whole >> (pad + bits * (count - i - 1))) & ((1 << bits) - 1) for i in range(count)]

def packets(source, count, bits, zero=False):
    out = []
    while len(out) < count:
        tag = source.number()
        size = 1 + (tag & 127)
        ensure(size <= count - len(out), "Packet exceeds stream")
        if tag >= 128:
            value = 0 if zero else source.number()
            ensure(value < 1 << bits, "Bad residual symbol")
            out.extend([value] * size)
        else:
            out.extend(unpack(source, size, bits))
    return out

def reconstruct(archive):
    ensure(len(archive) <= 750_000, "Archive exceeds local limits")
    source = Reader(archive)
    ensure(source.take(4) == b"SLB1", "Wrong archive magic")
    predictor, stride, mode, packing = source.take(4)
    ensure(predictor <= 5 and stride in [1, 2, 4] and mode <= 1 and packing <= 3, "Unknown profile")
    ensure(predictor != 0 or (stride, mode) == (1, 0), "Noncanonical baseline profile")
    reader_len = source.number(4)
    source.take(reader_len).decode("utf-8")  # No evaluation or imports from the candidate.
    count = source.number()
    ensure(0 < count <= 16, "Bad clip count")
    decoded = []
    for _ in range(count):
        identifier = source.take(source.number()).decode("ascii")
        width, height, frames, fps, k_minus_one = source.take(5)
        palette_size = 1 + k_minus_one
        ensure(min(width, height, frames, fps) >= 1 and palette_size >= 2, "Bad geometry")
        n = width * height * frames
        ensure(n <= 32768, "Clip exceeds pixel bound")
        palette = [source.take(3) + b"\xff" for _ in range(palette_size)]
        res_bytes = Reader(source.take(source.number(4)))
        bits = (palette_size - 1).bit_length()
        mask = (1 << bits) - 1
        if packing == 0:
            residuals = unpack(res_bytes, n, bits)
        elif packing in (1, 2):
            residuals = packets(res_bytes, n, bits, packing == 2)
        else:
            groups = (n + 7) // 8
            planes = packets(res_bytes, groups * bits, 8)
            residuals = [sum((((planes[b * groups + i // 8] >> (7 - i % 8)) & 1) << b)
                             for b in range(bits)) for i in range(n)]
        res_bytes.end()
        out = bytearray()
        for i, value in enumerate(residuals):
            x, y = i % width, i // width % height
            left = out[i - stride] if x >= stride else 0
            above = out[i - stride * width] if y >= stride else 0
            before = out[i - stride * width * height] if i >= stride * width * height else 0
            corner = out[i - stride * (width + 1)] if min(x, y) >= stride else 0
            predictions = [0, left, above, before, min(mask, max(0, left + above - corner)),
                           left if left == above else before]
            prediction = predictions[predictor]
            result = (prediction ^ value) if mode == 0 else ((prediction + value) & mask)
            ensure(result < palette_size, "Invalid output index")
            out.append(result)
        rgba = b"".join(palette[value] for value in out)
        decoded.append(dict(id=identifier, width=width, height=height, frames=frames, fps=fps,
                            rgbaSha256=hashlib.sha256(rgba).hexdigest()))
    source.end()
    return reader_len, decoded

def independent_holdout():
    width, height, frames = 29, 21, 11
    palette = [bytes((*p, 255)) for p in [(18,20,31), (54,77,125), (74,187,177),
                                           (226,232,199), (238,164,101), (185,75,112)]]
    rgba = bytearray()
    for t in range(frames):
        for y in range(height):
            for x in range(width):
                ink = int((x+2*y) % 11 == 0)
                if 5 <= y <= 15 and y % 5 == 0 and 3 <= x <= 25: ink=2
                if x in (4, 23) and 3 <= y < 18: ink=3
                if (x-4-t)**2 + (y-9)**2 <= 13: ink=4
                if x > 12 and abs(x+y-26-t%6) < 2: ink=5
                rgba.extend(palette[ink])
    return hashlib.sha256(rgba).hexdigest()

def run(directory):
    report = json.loads((directory / "lab.json").read_text())
    reference = [
        "0a56aa171ed9cfe41af305de36a42d4dacd133d003293155fb946407923c5e38",
        "623b55e775069364f00c7ec79e1cd1a9b3ae935de4bdad529d3c999c93b7e2ae",
        "3af233ff11f99ea6eaaf9b11a445e8082af0d73c3fff2fd93c7dd7073ee28c64",
    ]
    for split, digests in [("training", reference), ("holdout", [independent_holdout()])]:
        record = report[split]
        archive = (directory / (split+".slab")).read_bytes()
        reader_len, frames = reconstruct(archive)
        ensure(record["winner"]["bundleSha256"] == hashlib.sha256(archive).hexdigest(), "File digest differs")
        ensure(record["winner"]["readerBytes"] == reader_len and record["winner"]["bytes"] == len(archive), "Cost differs")
        ensure(frames == record["clips"] and [c["rgbaSha256"] for c in frames] == digests, "Playback differs")
        print(f"{split} | {len(frames)} exact clip(s) | {len(archive)} bytes including {reader_len}-byte reader")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("directory", nargs="?", type=Path, default=Path(__file__).resolve().parent)
    run(parser.parse_args().directory)
