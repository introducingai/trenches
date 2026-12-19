"""Replay a bounded row-filter and DEFLATE block search on the studio SSP1 packets."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import struct
import sys
import zlib

ROUND = Path(__file__).resolve().parents[2]
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROUND / 'challenger'))
from search import get_channels, row_options


def compress(tags, channels, width, cuts):
    segments = [tags]
    for channel, endings in zip(channels, cuts):
        start = 0
        for end in (*endings, len(tags)):
            segments.append(channel[start * width:end * width])
            start = end
    encoder = zlib.compressobj(9, zlib.DEFLATED, 15, 8, zlib.Z_HUFFMAN_ONLY)
    output = bytearray()
    for i, segment in enumerate(segments):
        output.extend(encoder.compress(segment))
        output.extend(encoder.flush(zlib.Z_FINISH if i + 1 == len(segments) else zlib.Z_BLOCK))
    return bytes(output)


def refine(clip, baseline, reference):
    width, height = clip['width'], clip['height']
    pixels = (ROUND / 'photos' / clip['rgb']).read_bytes()
    if sha256(pixels).hexdigest() != clip['sha256'] or sha256(baseline).hexdigest() != reference['packetSha256']:
        raise ValueError('Reference digest mismatch')
    rows = row_options(pixels, width, height)
    raw = zlib.decompress(baseline[16:])
    tags = bytearray(raw[:height])
    if baseline[8:12] != bytes([1, 1, 5, 1]) or raw != tags + b''.join(get_channels(rows, tags)):
        raise ValueError('Reference pixels or packet profile mismatch')
    block = reference['method']['rowsPerBlock']
    cuts = [list(range(block, height, block)) for _ in range(3)]
    best = baseline[16:]
    evaluations = 0
    for sweep in range(3):
        start_size = len(best)
        for y in (range(height) if sweep % 2 == 0 else reversed(range(height))):
            chosen = tags[y]
            for other in range(5):
                if other == tags[y]:
                    continue
                trial_tags = tags.copy()
                trial_tags[y] = other
                body = compress(trial_tags, get_channels(rows, trial_tags), width, cuts)
                evaluations += 1
                if len(body) < len(best):
                    chosen, best = other, body
            tags[y] = chosen
        channels = get_channels(rows, tags)
        for c in range(3):
            current = cuts[c]
            variants = {tuple(range(n, height, n)) for n in range(6, height + 1)}
            for y in range(1, height):
                variants.add(tuple(sorted(set(current) ^ {y})))
                for old in current:
                    variants.add(tuple(sorted((set(current) - {old}) | {y})))
            for trial in sorted(variants):
                plan = cuts.copy()
                plan[c] = trial
                body = compress(tags, channels, width, plan)
                evaluations += 1
                if len(body) < len(best):
                    cuts[c], best = trial, body
        if len(best) == start_size:
            break
    if zlib.decompress(best) != tags + b''.join(get_channels(rows, tags)):
        raise ValueError('Winning stream failed round trip')
    return baseline[:12] + struct.pack('>I', len(best)) + best, evaluations


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', required=True, type=Path)
    out = parser.parse_args().out
    out.mkdir(parents=True, exist_ok=True)
    clips = json.loads((ROUND / 'photos/manifest.json').read_text())['clips']
    references = json.loads((ROUND / 'challenger/result.json').read_text())['clips']
    assets = []
    for clip in clips:
        ref = next(r for r in references if r['id'] == clip['id'])
        filename = clip['id'] + '.ssp'
        baseline = (ROUND / 'challenger/packets' / filename).read_bytes()
        packet, evaluations = refine(clip, baseline, ref)
        (out / filename).write_bytes(packet)
        assets.append({'asset': clip['id'], 'pixelSha256': clip['sha256'],
                       'baselinePacketSha256': ref['packetSha256'], 'baselineBytes': len(baseline),
                       'packetSha256': sha256(packet).hexdigest(), 'packetBytes': len(packet),
                       'savedBytes': len(baseline) - len(packet), 'evaluations': evaluations})
    evidence = {'schema': 'strata.photo-compute-replay/1', 'status': 'unsigned-candidates',
                'baseline': 'published Round 2 studio challenger', 'zlib': zlib.ZLIB_RUNTIME_VERSION, 'assets': assets}
    (out / 'result.json').write_text(json.dumps(evidence, indent=2) + '\n')
    for row in assets:
        print(f"{row['asset']}: {row['baselineBytes']} -> {row['packetBytes']} bytes")


if __name__ == '__main__':
    main()
