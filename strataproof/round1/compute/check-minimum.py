"""Independent S1 pixel and serialized-byte lower-bound check for the published fixed corpus."""
import hashlib
import json
from pathlib import Path
import sys

TARGETS = {
    "tide-register": "0a56aa171ed9cfe41af305de36a42d4dacd133d003293155fb946407923c5e38",
    "press-relay": "623b55e775069364f00c7ec79e1cd1a9b3ae935de4bdad529d3c999c93b7e2ae",
    "fault-bloom": "3af233ff11f99ea6eaaf9b11a445e8082af0d73c3fff2fd93c7dd7073ee28c64",
}

def verify(condition, message):
    if not condition:
        raise ValueError(message)


def decode(clip):
    verify(len(clip) <= 32768, "Asset exceeds S1 limit")
    verify(clip[:7] == bytes((83, 80, 1, 32, 24, 12, 8)), "Incorrect header")
    colors = clip[7]
    verify(1 <= colors <= 16, "Bad palette count")
    cursor = 8 + 3 * colors
    verify(cursor < len(clip), "Missing palette or instructions")
    palette = [clip[i:i + 3] for i in range(8, cursor, 3)]
    pixels = bytearray()
    dispatches = 0
    while len(pixels) < 32 * 24 * 12:
        dispatches += 1
        instruction = clip[cursor]
        cursor += 1
        kind, length = instruction >> 6, (instruction & 63) + 1
        verify(length <= 768 - len(pixels) % 768, "Cross-frame command")
        if kind == 0:
            verify(cursor + length <= len(clip), "Truncated literal")
            pixels.extend(clip[cursor:cursor + length])
            cursor += length
        elif kind == 1:
            pixels.extend(clip[cursor:cursor + 1] * length)
            cursor += 1
        else:
            distance = 768
            if kind == 3:
                verify(cursor + 2 <= len(clip), "Truncated offset")
                distance = int.from_bytes(clip[cursor:cursor + 2], "big")
                cursor += 2
            verify(1 <= distance <= len(pixels), "Invalid backreference")
            for _ in range(length):
                pixels.append(pixels[-distance])
    verify(cursor == len(clip) and all(index < colors for index in pixels), "Invalid stream")
    # Any valid palette must contain each distinct RGB value. Replacing duplicate
    # aliases with a single canonical index preserves literals/runs/copies, or
    # creates more matches. Thus duplicates cannot improve the minimum.
    canonical = sorted(set(palette[i] for i in pixels))
    field = bytes(canonical.index(palette[i]) for i in pixels)
    rendered = b"".join(canonical[i] + b"\xff" for i in field)
    return field, len(canonical), hashlib.sha256(rendered).hexdigest(), dispatches


def minimum_score(pixels, colors, dispatch_weight):
    # Backwards shortest path. For any legal first token, its continuation is
    # the best encoding from that destination; every token's source pixels
    # are determined by the reference output, regardless of earlier choices.
    n = len(pixels)
    tail = [0] * (n + 1)
    for pos in range(n - 1, -1, -1):
        cap = min(64, 768 - pos % 768)
        run = 1
        while run < cap and pixels[pos + run] == pixels[pos]:
            run += 1
        copy = 0
        while pos >= 768 and copy < cap and pixels[pos + copy] == pixels[pos - 768 + copy]:
            copy += 1
        # A legal overlap-copy can begin at any earlier pixel. Searching through
        # pos+k-2 lets the longest occurrence end after the destination begins,
        # yet ensures that every source starts strictly before pos.
        lo, hi = 0, cap
        while lo < hi:
            k = (lo + hi + 1) // 2
            legal = pixels.rfind(pixels[pos:pos+k], 0, pos+k-1) >= 0
            if legal:
                lo = k
            else:
                hi = k - 1
        best = min(1 + k + tail[pos + k] for k in range(1, cap + 1))
        best = min(best, 2 + min(tail[pos + 1:pos + run + 1]))
        if copy:
            best = min(best, 1 + min(tail[pos + 1:pos + copy + 1]))
        if lo:
            best = min(best, 3 + min(tail[pos + 1:pos + lo + 1]))
        tail[pos] = best + dispatch_weight
    return 8 + 3 * colors + tail[0]


def main(path):
    entry = json.loads(path.read_text())
    verify([row["id"] for row in entry["clips"]] == list(TARGETS), "Wrong corpus")
    total = 0
    weighted_total = 0
    dispatches_total = 0
    asset_total = 0
    for row in entry["clips"]:
        raw = bytes.fromhex(row["hex"])
        pixels, colors, digest, dispatches = decode(raw)
        verify(digest == TARGETS[row["id"]], "Pixel identity changed")
        optimum = minimum_score(pixels, colors, 0)
        weighted = minimum_score(pixels, colors, 1)
        verify(len(raw) >= optimum, "Claimed bound invalid")
        print(f'{row["id"]}: {len(raw)} candidate bytes, {optimum} minimum')
        total += optimum
        weighted_total += weighted
        dispatches_total += dispatches
        asset_total += len(raw)
    print(f"Minimum for three corpus assets under S1 v1: {total} bytes")
    candidate_weighted = asset_total + dispatches_total
    verify(candidate_weighted >= weighted_total, "Invalid weighted bound")
    print(f"Asset bytes + dispatch count: {candidate_weighted} candidate, {weighted_total} certified minimum")
    if candidate_weighted == weighted_total:
        print(f"No valid S1 encoding can strictly improve one of {asset_total} bytes and {dispatches_total} dispatches while preserving or improving the other.")


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name("in-house-entry.json"))
