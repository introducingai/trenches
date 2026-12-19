"""Prepare a canonical trace table before it is embedded in the artwork."""
import bisect
import heapq
import json
import math
from pathlib import Path
import struct
import sys
COUNT = 512
AMPLITUDE = 24576
def sample_route(points):
    """Retain 512 vertices in traversal order, splitting long arcs and strong corner deviations first."""
    arclength = [0.]
    for a, b in zip(points, points[1:]):
        arclength.append(arclength[-1] + math.dist(a,b))
    if arclength[-1] <= 0 or points[0] != points[-1]:
        raise ValueError("Expected a closed, finely sampled route")
    if len(points) <= COUNT:
        # Split each edge proportionally, assigning at least one sample to each start vertex.
        segments = [b-a for a,b in zip(arclength,arclength[1:])]
        n = [1]*len(segments)
        for _ in range(COUNT-len(segments)):
            i=max(range(len(n)),key=lambda k: segments[k]/n[k])
            n[i]+=1
        output=[]
        for a,b,num in zip(points,points[1:],n):
            for j in range(num):
                output.append([a[i]+(b[i]-a[i])*j/num for i in (0,1)])
        return output
    queue = []
    selected = {0, len(points)-1}
    def schedule(start, end):
        if end <= start+1:
            return
        a,b = points[start],points[end]
        dx,dy=b[0]-a[0],b[1]-a[1]
        sq=dx*dx+dy*dy
        peak=-1
        for i in range(start+1,end):
            x,y = points[i]
            u=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/sq)) if sq else 0
            error=(x-a[0]-u*dx)**2+(y-a[1]-u*dy)**2
            if error>peak:
                peak,index=error,i
        length=arclength[end]-arclength[start]
        # A 16-pixel diagonal and a 64-pixel straight interval have equal priority.
        priority=max(math.sqrt(peak),length/4)
        if math.sqrt(peak)<length/4:
            index=min(end-1,max(start+1,bisect.bisect_left(arclength,(arclength[start]+arclength[end])/2,start+1,end)))
        heapq.heappush(queue,(-priority,start,end,index))
    schedule(0,len(points)-1)
    while len(selected)<COUNT+1:
        _,a,b,index=heapq.heappop(queue)
        selected.add(index)
        schedule(a,index)
        schedule(index,b)
    vertices=[points[i] for i in sorted(selected)[:-1]]
    return vertices


def prepare(doc):
    width,height=doc['width'],doc['height']
    strokes=doc['strokes']
    if len(strokes)!=1 or min(width,height)<=0:
        raise ValueError('Expected one closed walk on a positive canvas')
    path=strokes[0]
    if any(len(p)!=2 or not all(math.isfinite(x) for x in p) or not (0<=p[0]<=width and 0<=p[1]<=height) for p in path):
        raise ValueError('Invalid source coordinate')
    selected=sample_route(path)
    m=max(width,height)
    points=[(round((2*x-width)*AMPLITUDE/m),round((height-2*y)*AMPLITUDE/m)) for x,y in selected]
    pixels=[((x*m/AMPLITUDE+width)/2,(height-y*m/AMPLITUDE)/2) for x,y in points]
    return {'width':width,'height':height,'amplitude':AMPLITUDE,'points':points,'pixels':pixels}, b''.join(struct.pack('<hh',*p) for p in points)

if __name__=='__main__':
    src,dest=Path(sys.argv[1]),Path(sys.argv[2]);dest.mkdir(exist_ok=True,parents=True)
    obj,table=prepare(json.loads(src.read_bytes()))
    (dest/'trace.bin').write_bytes(table)
    (dest/'points.json').write_bytes((json.dumps(obj,separators=(',',':'))+'\n').encode())
