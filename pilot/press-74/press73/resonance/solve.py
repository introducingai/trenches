"""Offline score compiler. Rebuild with OPENBLAS_NUM_THREADS=1 python3 solve.py"""
from pathlib import Path
from math import hypot, pi
from hashlib import sha256
import base64, json, struct
import numpy as np
import scipy.linalg as la

root=Path(__file__).resolve().parent
pitch=241
unit=4096
speed=343
# A fixed 1:4 instrument maquette of the 12 m/unit rehearsal.
scale=3
names={6:'Lobo',9:'Dr. Graft',43:'Vozinha',852:'Returned enclosure'}
shapes=['Folded traverse','Sounding court','Returned enclosure','Evaluation comb']

def decode(raw):
    assert raw[:4]==b'STP1'
    ed,family,nh,np_,ns,nw=struct.unpack_from('<H5B',raw,4)
    vals=iter(struct.unpack_from('<'+'h'*((len(raw)-11)//2),raw,11))
    roof,radius,depth=(next(vals) for _ in range(3))
    pt=lambda:[next(vals),next(vals)]
    outline=[pt() for _ in range(nh)]
    path=[pt() for _ in range(np_)]
    slots=[(pt(),pt(),next(vals)) for _ in range(ns)]
    windows=[pt()+pt() for _ in range(nw)]
    assert next(vals,None)==None
    return ed,family,radius,depth,outline,path,slots,windows

def inside(x,y,p):
    flag=False
    for (a,b),(c,d) in zip(p,p[1:]+p[:1]):
        if (b>y)!=(d>y):
            cross=(x-a)*(d-b)-(c-a)*(y-b)
            if cross<0 if d>b else cross>0: flag=not flag
    return flag

def within(x,y,a,b,r):
    px=x-a[0]; py=y-a[1]; dx=b[0]-a[0]; dy=b[1]-a[1]
    d=px*dx+py*dy
    if d<=0: return px**2+py**2<=r*r
    if d>=dx**2+dy**2: return (x-b[0])**2+(y-b[1])**2<=r*r
    return (px*dy-py*dx)**2<=r*r*(dx**2+dy**2)

def compile_room(raw):
    ed,fam,r,d,hull,path,slots,windows=decode(raw)
    segments=slots+[(a,b,r) for a,b in zip(path,path[1:])]
    where={}
    for j in range(min(y for x,y in hull)//pitch,max(y for x,y in hull)//pitch+1):
        for i in range(min(x for x,y in hull)//pitch,max(x for x,y in hull)//pitch+1):
            x=i*pitch+pitch//2; y=j*pitch+pitch//2
            if inside(x,y,hull) and (any(abs(x-a)*2<=w and abs(y-b)*2<=h for a,b,w,h in windows) or any(within(x,y,a,b,t) for a,b,t in segments)):
                where[i,j]=len(where)
    if ed==852: assert len(where)==1164
    n=len(where)
    lap=np.zeros((n,n))
    points=list(where)
    for (i,j),row in where.items():
        for nei in ((i+1,j),(i-1,j),(i,j+1),(i,j-1)):
            if nei in where:
                lap[row,row]+=1
                lap[row,where[nei]]=-1
    # Finite difference in plan with reflecting boundaries. Exact vertical term.
    eig,vec=la.eigh(lap,driver='evd',check_finite=False)
    assert np.sum(eig<1e-9)==1
    edge_count=int(n*4-np.trace(lap))
    lengths=np.array([hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(path,path[1:])])
    distances=np.r_[0,np.cumsum(lengths)]
    # Place a source and two pickups on the centreline at equal fractions in every room.
    def station(t):
        coord=np.array([np.interp(distances[-1]*t,distances,a) for a in zip(*path)])
        return int(np.argmin(np.square(np.array(points)*pitch+pitch//2-coord).sum(1)))
    src,l,r=map(station,[.50,.41,.59])
    gain=(vec[src][None,:]*vec[[l,r]])*n
    weight=np.sqrt(np.square(gain).sum(0))
    level=speed*unit/(2*d*scale)
    plan=np.sqrt(eig.clip(0))*speed*unit/(2*pi*scale*pitch)
    # Preserve independent modes across the spectrum including at every vertical order.
    # Quantize to a compact performance score, not the original eigensystem.
    modes=[]; horizontal=[]
    def put(f,a,b):
        modes.append([round(f*100),round(a*10000),round(b*10000)])
    for z,k in enumerate([76,36,22,16,10,9,7,6,5,4,4,4]):
        if z: put(z*level,2.2/z**.84,2.2/z**.84)
        # One distinct pair per spectral band. Keep sharply coupled modes.
        for ix in np.array_split(np.arange(1,n),k):
            i=ix[np.argmax(weight[ix])]
            f=hypot(plan[i],level*z)
            if f<46: continue
            if z==0: horizontal.append(i)
            a=gain[:,i]/max(3,weight[i])**.76
            a*=1.25/(1+z)**.65
            put(f,*a)
    depth=d*scale/unit
    # Artistic decay from area/edge ratio, same calibration across the edition.
    mean=4*n*(pitch*scale/unit)/edge_count
    decay=0.85+0.66*mean+0.46*depth
    print(ed,n,depth,mean,level,decay,len(modes))
    # Encode the true 241-grid plan by spans for a compact display.
    runs=[]
    for i,j in points:
        if runs and runs[-1][1]==j and runs[-1][0]+runs[-1][2]==i:
            runs[-1][2]+=1
        else:runs.append([i,j,1])
    # Keep one strong non-uniform eigenfield for the relief drawing.
    options=np.array([i for i in horizontal if 90<=plan[i]<=340])
    ix=options[np.argmax(weight[options])]
    field=vec[:,ix]
    field=field*np.sign(field[src])
    field=base64.b64encode(np.round(127*field/max(abs(field))).astype('i1').tobytes()).decode()
    return dict(field=field,fieldHz=round(plan[ix],2),id=str(ed).zfill(4),name=names[ed],shape=shapes[fam],recipe=sha256(raw).hexdigest(),cells=n,points=path,spans=runs,
                pickups=[points[i] for i in [src,l,r]],depthRaw=d,signature=[round(level*i,2) for i in (1,2,3)],decay=round(decay,3),modes=modes)

if __name__=='__main__':
    results=[compile_room((root/f'{n}.bin' if n!=852 else root.parent/'assets'/'852.bin').read_bytes()) for n in names]
    trace=(root.parent/'assets'/'trace.bin').read_bytes()
    assert len(trace)==2048
    (root/'room.js').write_text((root/'engine.js.in').read_text().replace('__SCORE__',json.dumps(results,separators=(',',':'))).replace('__TRACE__',base64.b64encode(trace).decode()))
