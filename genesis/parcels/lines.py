"""Extract the visible ink boundaries from the projected cut sheets, without SVG or raster libraries."""
from collections import defaultdict,Counter
from heapq import heappop,heappush
from itertools import pairwise
from math import isqrt
from relief import INK,BONE,OCHRE,GREEN

STEP=4
W=1024//STEP
def layer_grid(commands):
    # Centre-sampled integer scan conversion at 1/4 scale. This is solely the
    # tracing transfer; the rendered art always retains its full vector edges.
    rows=[bytearray(W) for _ in range(W)]
    colors={BONE:0,INK:1,OCHRE:2,GREEN:3}
    for kind,ink,poly in commands:
        if kind!='fill':continue
        ys=[p[1] for p in poly]
        for row in range(max(0,min(ys)//STEP),min(W,max(ys)//STEP+1)):
            y=row*STEP+STEP//2
            hits=[]
            for (x0,y0),(x1,y1) in pairwise(poly+[poly[0]]):
                if y0>y1:x0,x1,y0,y1=x1,x0,y1,y0
                if y0<=y<y1:
                    # Smallest sample column at or to the right of the true edge.
                    dy=y1-y0
                    d=(x0-STEP//2)*dy+(y-y0)*(x1-x0)
                    hits.append(-((-d)//(STEP*dy)))
            hits.sort()
            for lo,hi in zip(hits[::2],hits[1::2]):
                lo=max(0,lo);hi=min(W,hi)
                if hi>lo:rows[row][lo:hi]=bytes([colors[ink]])*(hi-lo)
    return rows

def contour_walk(rows):
    graph=defaultdict(set)
    def add(a,b):
        graph[a].add(b);graph[b].add(a)
    for y,row in enumerate(rows):
        for x in range(W-1):
            if row[x]!=row[x+1]:add((x+1,y),(x+1,y+1))
            if y+1<W and row[x]!=rows[y+1][x]:add((x,y+1),(x+1,y+1))
    remaining=set(graph);components=[]
    while remaining:
        start=min(remaining);seen={start};stack=[start]
        while stack:
            node=stack.pop()
            for to in graph[node]:
                if to not in seen:seen.add(to);stack.append(to)
        remaining.difference_update(seen)
        if len(seen)>=22:components.append(sorted(seen))
    components.sort(key=lambda c:(-len(c),c[0]))
    if not components:raise ValueError('No projected edges')
    kept={node for comp in components for node in comp}
    graph={node:neighbors for node,neighbors in graph.items() if node in kept}
    # Shortest contour-to-contour lift between disconnected marks. The exact
    # edge tie-breaker is lexicographic, independent of hash iteration order.
    connected=list(components[0]);pending=list(components[1:])
    while pending:
        winner=None
        for index,part in enumerate(pending):
            for b in part:
                for a in connected:
                    dist=(a[0]-b[0])**2+(a[1]-b[1])**2
                    if winner is None or dist<=winner[0]:
                        candidate=(dist,a,b,index)
                        if winner is None or candidate<winner:winner=candidate
        _,a,b,index=winner;graph[a].add(b);graph[b].add(a);connected.extend(pending.pop(index))
    edge=lambda a,b:(min(a,b),max(a,b))
    multi=Counter({edge(a,b):1 for a,ns in graph.items() for b in ns})
    odd={a for a,ns in graph.items() if len(ns)%2}
    while odd:
        a=min(odd);odd.remove(a);q=[(0,a)];dist={a:0};prev={}
        while q:
            d,b=heappop(q)
            if dist[b]!=d:continue
            if b in odd:break
            for c in sorted(graph[b]):
                weight=isqrt(((b[0]-c[0])**2+(b[1]-c[1])**2)*65536)
                td=d+weight
                if td<dist.get(c,10**20):dist[c]=td;prev[c]=b;heappush(q,(td,c))
        odd.remove(b)
        while b!=a:c=prev[b];multi[edge(b,c)]+=1;b=c
    todo={n:sorted(v,reverse=True) for n,v in graph.items()};stack=[min(graph)];walk=[]
    while stack:
        a=stack[-1];ns=todo[a]
        while ns and multi[edge(a,ns[-1])]==0:ns.pop()
        if ns:
            b=ns[-1];multi[edge(a,b)]-=1;stack.append(b)
        else:walk.append(stack.pop())
    walk.reverse()
    return [(x*STEP,y*STEP) for x,y in walk]
