"""Build alternative SSP1 packets using a bounded, single-CPU row-filter search."""
import argparse
from collections import Counter
from hashlib import sha256
import json
from math import log2
from pathlib import Path
import struct
import zlib

ROOT = Path(__file__).resolve().parents[1]


def paeth(left, up, corner):
    p = left + up - corner
    return min((left, up, corner), key=lambda v: abs(p-v))


def row_options(rgb, width, height):
    pixels = [(g, (r-g) % 256, (b-g) % 256) for r, g, b in zip(rgb[::3], rgb[1::3], rgb[2::3])]
    rows = []
    for y in range(height):
        options = [[bytearray() for _ in range(3)] for _ in range(5)]
        for x in range(width):
            i = y*width + x
            for channel, sample in enumerate(pixels[i]):
                left = pixels[i-1][channel] if x else 0
                up = pixels[i-width][channel] if y else 0
                corner = pixels[i-width-1][channel] if y and x else 0
                predictors = (0, left, up, (left+up)//2, paeth(left, up, corner))
                for filt, pred in enumerate(predictors):
                    options[filt][channel].append((sample-pred) % 256)
        rows.append([[bytes(c) for c in profile] for profile in options])
    return rows


def get_channels(rows, tags):
    return [b''.join(row[filt][c] for row, filt in zip(rows,tags)) for c in range(3)]


def compress_groups(tags, channels, width, block_rows, strategy):
    # Explicit boundaries allow each color channel to use its own DEFLATE tree.
    compressed = zlib.compressobj(9, zlib.DEFLATED, 15, 8, strategy)
    size = width * block_rows
    groups = [tags] + [plane[i:i+size] for plane in channels for i in range(0,len(plane),size)]
    stream = bytearray()
    for i, group in enumerate(groups):
        stream.extend(compressed.compress(group))
        if i+1 < len(groups):
            stream.extend(compressed.flush(zlib.Z_BLOCK))
    stream.extend(compressed.flush())
    return bytes(stream)


def train(rows, tags):
    # Refine row tags by estimating their code length using the current channel histograms.
    channels = get_channels(rows, tags)
    costs = []
    for plane in channels:
        counts = Counter(plane)
        costs.append([-log2((counts[v]+1)/(len(plane)+256)) for v in range(256)])
    def row_score(row, f):
        return sum(sum(costs[c][v] for v in chan) for c,chan in enumerate(row[f]))
    return bytes(min(range(5),key=lambda f:row_score(row, f)) for row in rows)


def search(asset, base):
    w,h=asset['width'],asset['height']
    rgb=(ROOT/'photos'/asset['rgb']).read_bytes()
    if sha256(rgb).hexdigest()!=asset['sha256']: raise ValueError('Unexpected source pixels')
    if base[8:12] != bytes([1,1,5,1]): raise ValueError('Expected green-difference planar row-adaptive reference')
    tags=zlib.decompress(base[16:])[:h]
    rows=row_options(rgb,w,h)
    if tags+b''.join(get_channels(rows,tags))!=zlib.decompress(base[16:]): raise ValueError('Reference predictor mismatch')
    best=base
    method={'source':'published SSP1 reference'}
    examined=0
    seen=set()
    for iteration in range(8):
        if tags in seen: break
        seen.add(tags)
        channels=get_channels(rows,tags)
        for block_rows in (8,16,24,32,48,h):
            for strategy,name in ((zlib.Z_DEFAULT_STRATEGY,'default'),(zlib.Z_FILTERED,'filtered'),(zlib.Z_HUFFMAN_ONLY,'huffman'),(zlib.Z_RLE,'rle')):
                body=compress_groups(tags,channels,w,block_rows,strategy)
                examined+=1
                if len(body)+16 < len(best):
                    if zlib.decompress(body)!=tags+b''.join(channels): raise ValueError('Compression round trip failed')
                    best=base[:12]+struct.pack('>I',len(body))+body
                    method={'entropyRefinements':iteration,'rowsPerBlock':block_rows,'zlibStrategy':name}
        tags=train(rows,tags)
    return best,method,examined


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--out',type=Path,default=Path(__file__).parent/'packets')
    args=cli.parse_args()
    manifest=json.loads((ROOT/'photos/manifest.json').read_text())
    args.out.mkdir(parents=True,exist_ok=True)
    evidence=[]
    for clip in manifest['clips']:
        base=(ROOT/'codec/packets'/(clip['id']+'.best.ssp')).read_bytes()
        winner,method,examined=search(clip,base)
        (args.out/(clip['id']+'.ssp')).write_bytes(winner)
        evidence.append({'id':clip['id'],'referenceBytes':len(base),'packetBytes':len(winner),
                         'packetSha256':sha256(winner).hexdigest(),'pixelSha256':clip['sha256'],
                         'evaluated':examined,'method':method})
    print(json.dumps({'schema':'strata.still.challenger/1','zlibRuntime':zlib.ZLIB_RUNTIME_VERSION,
                      'referenceBytes':sum(c['referenceBytes'] for c in evidence),
                      'packetBytes':sum(c['packetBytes'] for c in evidence),'clips':evidence},indent=2))


if __name__=='__main__':
    main()
