"""Rebuild three integer cut-paper plates with the shared Archivo outline atlas.

Run from any directory, with the adjacent ../type folder present. Standard
Python only. PNG thumbnails are optional downstream display derivatives.
"""
from fractions import Fraction
import json
from math import isqrt
from pathlib import Path
import struct
import sys
from xml.sax.saxutils import escape
HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE.parent / 'type'))
from colophon import colophon

RECIPE = HERE / 'recipes'
from palette import BONE, SAND, INK, PLUM, NAVY, MINT, MUSTARD, TERRACOTTA, RUST, SIGNAL, OCHRE, VERDIGRIS
PALETTE = {'i':INK, 'b':BONE, 'o':OCHRE, 'r':SIGNAL, 'v':VERDIGRIS,
           's':SAND, 'p':PLUM, 'n':NAVY, 'm':MINT, 'u':MUSTARD, 't':TERRACOTTA, 'k':RUST}

def coordinate(value):
    x,y = map(int,value.split(','))
    if not (0 <= x <= 256 and 0 <= y <= 256):
        raise ValueError(f'Coordinate out of plate: {value}')
    return x,y

def as_path(points):
    return 'M' + ' '.join(f'{x} {y}' for x,y in points)

def trace_path(pixels):
    corners = []
    for x,y in pixels:
        while len(corners) >= 2:
            (ax,ay),(bx,by) = corners[-2:]
            if ((bx-ax)*(y-by)!=(x-bx)*(by-ay)
                    or (bx-ax)*(x-bx)+(by-ay)*(y-by)<0):
                break
            corners.pop()
        corners.append((x,y))
    (x,y) = corners[0]
    deltas = [f'{b[0]-a[0]} {b[1]-a[1]}' for a,b in zip(corners,corners[1:])]
    return (f'M{x} {y}l' + ' '.join(deltas)).replace(' -','-')+'Z'

def cuts_and_route(lines):
    """The walk follows one part. Excursions retrace their drawn edge to close."""
    marks,parts,route = [], {}, []
    dx,dy = 0,0
    for line in lines:
        op,*args=line.split()
        if op=='shift':
            dx,dy=map(int,args)
        elif op in ('p','l','c'):
            key,ink,*data=args
            color=PALETTE[ink]
            if key in parts:
                raise ValueError(f'Duplicate cut {key}')
            if op=='c':
                x,y,r=map(int,data)
                marks.append(f'<circle fill="{color}" cx="{x}" cy="{y}" r="{r}"/>')
                parts[key]=[]
            else:
                width = int(data.pop(0)) if op=='l' else None
                pts = [coordinate(pair) for pair in data]
                parts[key]=pts
                if op=='p':
                    marks.append(f'<path fill="{color}" d="{as_path(pts)}Z"/>')
                else:
                    marks.append(f'<path fill="none" stroke="{color}" stroke-width="{width}" d="{as_path(pts)}"/>')
        elif op=='walk':
            root=parts[args[0]]
            route=[*root,root[0]]
        elif op=='at':
            pivot=coordinate(args[0])
            branch = (parts[args[1][1:]] if args[1].startswith('@')
                      else [coordinate(arg) for arg in args[1:]])
            branch=[pivot]+[p for i,p in enumerate(branch) if i or p!=pivot]
            if branch[-1]!=pivot:
                branch.extend(branch[-2::-1])
            index=route.index(pivot)
            route[index:index+1]=branch
        else:
            raise ValueError(f'Unknown instruction {op}')
    if route[0]!=route[-1]:
        raise ValueError('Open route at the end of a stereo cycle')
    return (f'<g transform="translate({4*dx} {4*dy}) scale(4)">'+''.join(marks)+'</g>',
            [(4*(x+dx),4*(y+dy)) for x,y in route])

def sample(corners):
    """Proportionally bisect integer segments, retaining every registered corner.

    Integer roots supply fixed-point arc lengths; integer nearest-even rounding
    supplies exactly reproducible 1024-plate coordinates on every platform.
    """
    segments=[(a,b) for a,b in zip(corners,corners[1:]) if a!=b]
    if not 0<len(segments)<=512:
        raise ValueError('Too many trace corners')
    counts=[1]*len(segments)
    lengths=[isqrt(((ax-bx)**2+(ay-by)**2)*65536) for (ax,ay),(bx,by) in segments]
    for _ in range(512-len(counts)):
        best=max(range(len(counts)),key=lambda i: Fraction(lengths[i],counts[i]))
        counts[best]+=1
    out=[]
    for (a,b),n in zip(segments,counts):
        for j in range(n):
            out.append(tuple(round(Fraction((n-j)*u+j*v,n)) for u,v in zip(a,b)))
    assert len(out)==512 and set(corners).issubset(out)
    return out

def write_json(path,value):
    path.write_bytes((json.dumps(value,ensure_ascii=False,separators=(',',':'))+'\n').encode())

def build(slug):
    if slug=='console':
        # Preserve the approved contour from the first founder study.
        files=[RECIPE/'console.labels',RECIPE/'console.cuts.svg',RECIPE/'console.table']
        title,subtitle=files[0].read_text(encoding='utf-8').splitlines()
        body=files[1].read_text(encoding='utf-8')
        table=files[2].read_bytes()
        coords=list(struct.iter_unpack('<hh',table))
        pixels=[(512+l//48,512-r//48) for l,r in coords]
        assert all(l%48==r%48==0 for l,r in coords)
        route=pixels+[pixels[0]]
    else:
        files=[RECIPE/f'{slug}.cut']
        title,subtitle,*lines=files[0].read_text(encoding='utf-8').splitlines()
        body,route=cuts_and_route(lines)
        pixels=sample(route)
        coords=[((x-512)*48,(512-y)*48) for x,y in pixels]
        table=b''.join(struct.pack('<hh',*pair) for pair in coords)
    assert len(table)==2048
    frame=('<path d="M708 82H968V322H948V342H928V362H668V122H688V102H708Z"/>'
           '<path id="carrier-trace" fill="none" stroke="'+SIGNAL+'" stroke-width="7" '
           'transform="matrix(.32 0 0 .32 662 61)" d="'+trace_path(pixels)+'"/>'
           '<path fill="none" stroke="'+INK+'" stroke-width="2" d="M56 56H968M56 896H968"/>')
    style='<style>.b{fill:'+BONE+'}.o{fill:'+OCHRE+'}.r{fill:'+SIGNAL+'}</style>' if slug=='console' else ''
    plate=('<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" '
           'viewBox="0 0 1024 1024" fill="'+INK+'"><title>'+escape(title+' / '+subtitle)+'</title>'+
           style+'<rect width="1024" height="1024" fill="'+BONE+'"/>'+body+frame+
           colophon(title,subtitle)+'</svg>').encode()
    out=HERE/slug
    out.mkdir(exist_ok=True)
    (out/'plate.svg').write_bytes(plate)
    (out/'trace.bin').write_bytes(table)
    write_json(out/'points.json',dict(width=1024,height=1024,amplitude=24576,points=coords,pixels=pixels))
    write_json(out/'strokes.json',dict(width=1024,height=1024,strokes=[route]))
    encoded=sum(p.stat().st_size for p in files)
    # New founders derive their table from the cuts. Report also a full LUT-inclusive bound.
    with_table=encoded+(0 if slug=='console' else len(table))
    assert with_table<=8192
    write_json(out/'size.json',dict(perEditionBytes=encoded,perEditionBytesWithTable=with_table,xyTableBytes=len(table),svgBytes=len(plate),inputs={p.name:p.stat().st_size for p in files}))
    print(slug,encoded,'source bytes;',with_table,'including an explicit table;',len(plate),'SVG bytes')

if __name__=='__main__':
    for slug in ('console','graft','avozinha','lobo'):
        build(slug)
