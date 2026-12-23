"""Frozen, single-process entry programs. Input paths are supplied by the judge."""
import hashlib
import json
from pathlib import Path
import struct
import sys
import tempfile
import time
import zlib

sys.dont_write_bytecode = True
import search
import prior_refine

def studio(w, h, rgb, seed, baseline):
    # Reuse both released search stages. Supply the path layout expected by them.
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        search.ROOT = prior_refine.ROUND = root
        (root/'photos').mkdir()
        (root/'photos/photo.rgb').write_bytes(rgb)
        asset = {'width':w,'height':h,'rgb':'photo.rgb','sha256':hashlib.sha256(rgb).hexdigest()}
        first, method, trials = search.search(asset, seed)
        sample = {'method':{'rowsPerBlock':method.get('rowsPerBlock',h)},'packetSha256':hashlib.sha256(first).hexdigest()}
        second, extra = prior_refine.refine(asset,first,sample)
        return min([baseline,first,second],key=len), trials+extra

def transformed(rgb, color):
    output=[bytearray(),bytearray(),bytearray()]
    for r,g,b in zip(rgb[::3],rgb[1::3],rgb[2::3]):
        co=(r-b)&255
        t=(b+(co>>1))&255
        cg=(g-t)&255
        values=([r,g,b], [g,(r-g)&255,(b-g)&255], [(t+(cg>>1))&255,co,cg])[color]
        for plane,value in zip(output,values): plane.append(value)
    return output

def candidates(planes,w,h):
    # Each row shares one of five prediction tags across all three channels.
    options=[]
    for y in range(h):
        rows=[[bytearray() for c in range(3)] for k in range(5)]
        for c,plane in enumerate(planes):
            for x in range(w):
                i=y*w+x
                a=plane[i-1] if x else 0
                b=plane[i-w] if y else 0
                d=plane[i-w-1] if x and y else 0
                for tag,pred in enumerate([0,a,b,(a+b)//2,search.paeth(a,b,d)]):
                    rows[tag][c].append((plane[i]-pred)&255)
        options.append([[bytes(channel) for channel in tag] for tag in rows])
    return options

def pack(width,height,color,body):
    return struct.pack('>4sHHBBBBI',b'SSP1',width,height,1,color,5,1,len(body))+body

def plane_search(w,h,rgb,baseline):
    best=baseline
    evaluated=0
    for color in [0,1,2]:
        rows=candidates(transformed(rgb,color),w,h)
        tags=bytes(min(range(5),key=lambda tag:sum(min(v,256-v) for chan in row[tag] for v in chan)) for row in rows)
        seen=set()
        for _ in range(5):
            if tags in seen: break
            seen.add(tags)
            channels=search.get_channels(rows,tags)
            for block in sorted({4,6,8,12,16,24,32,48,h}):
                for strategy in [zlib.Z_HUFFMAN_ONLY,zlib.Z_RLE,zlib.Z_FILTERED,zlib.Z_DEFAULT_STRATEGY]:
                    body=search.compress_groups(tags,channels,w,block,strategy)
                    evaluated+=1
                    if len(body)+16 < len(best): best=pack(w,h,color,body)
            tags=search.train(rows,tags)
    return best,evaluated

def main():
    name,width,height,rgb_path,seed_path,baseline_path,output=sys.argv[1:]
    w,h=int(width),int(height)
    if not 1<=w<=128 or not 1<=h<=128: raise ValueError('Entrant dimension limit')
    rgb=Path(rgb_path).read_bytes()
    if len(rgb)!=w*h*3: raise ValueError('Invalid RGB')
    base=Path(baseline_path).read_bytes()
    started=time.process_time()
    if name=='studio-refine': packet,trials=studio(w,h,rgb,Path(seed_path).read_bytes(),base)
    elif name=='plane-search': packet,trials=plane_search(w,h,rgb,base)
    else: raise ValueError('Unknown entrant')
    Path(output).write_bytes(packet)
    print(json.dumps({'evaluated':trials,'processCpuSeconds':round(time.process_time()-started,6),'zlib':zlib.ZLIB_RUNTIME_VERSION}))
if __name__=='__main__':
    main()
