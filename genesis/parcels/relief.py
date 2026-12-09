"""Integer height field and projected sheets for the two Genesis parcel plates.
All coordinates in the input are signed 1/4096 model units. Output is in whole
plate pixels. The four bands are illustrative materials, independent of protocol depth.
"""
import struct
import sys
from itertools import pairwise
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'type'))
from palette import INK, BONE, OCHRE, VERDIGRIS as GREEN
FAMILIES=('Folded traverse','Sounding court','Returned enclosure','Evaluation comb')
UNIT=4096
STEP=241

def parse(recipe):
    if len(recipe)<17 or recipe[:4]!=b'STP1':
        raise ValueError('Unknown parcel recipe')
    ed,family,nh,np,ns,nw=struct.unpack_from('<H5B',recipe,4)
    count=3+2*nh+2*np+5*ns+4*nw
    if family>=len(FAMILIES) or not (0<ed<=4000 and nh>=3 and np>=2) or len(recipe)!=11+count*2:
        raise ValueError('Invalid geometry counts')
    values=iter(struct.unpack_from('<'+'h'*count,recipe,11))
    dims=tuple(next(values) for _ in range(3))
    if any(v<=0 for v in dims):
        raise ValueError('Invalid dimensions')
    point=lambda: (next(values),next(values))
    return (ed,family,*dims, [point() for _ in range(nh)],[point() for _ in range(np)],
            [(point(),point(),next(values)) for _ in range(ns)],
            [(*point(),*point()) for _ in range(nw)])

def contains(x,z,polygon):
    inside=False
    for (a,b),(c,d) in pairwise(polygon+[polygon[0]]):
        if (b>z)!=(d>z):
            cross=(x-a)*(d-b)-(c-a)*(z-b)
            if (cross<0 if d>b else cross>0):
                inside=not inside
    return inside

def near(x,z,a,b,r):
    dx=b[0]-a[0]; dz=b[1]-a[1]
    px=x-a[0]; pz=z-a[1]
    span=dx*dx+dz*dz
    dot=px*dx+pz*dz
    if dot<=0 or not span: return px*px+pz*pz<=r*r
    if dot>=span: return (x-b[0])**2+(z-b[1])**2<=r*r
    return (px*dz-pz*dx)**2<=r*r*span

def noise(x,z,salt):
    h=((x+348)*73856093^(z+239)*19349663^(salt+1)*83492791)&0xffffffff
    return (((h^(h>>13))*1274126177)&0xffffffff)>>16

def triangle(n,period):
    return 4*abs(n%period-period//2)*1024//period-1024

def draw(model):
    ed,family,roof,radius,depth,outline,path,slots,windows=model
    # A continuous floor remains below the cut, even at exaggerated display depth.
    floor=max(roof*6//100,roof-depth*215//100)
    indices={}
    min_x=min(p[0] for p in outline)//STEP;max_x=max(p[0] for p in outline)//STEP
    min_z=min(p[1] for p in outline)//STEP;max_z=max(p[1] for p in outline)//STEP
    for j in range(min_z,max_z+1):
        for i in range(min_x,max_x+1):
            x=i*STEP+STEP//2;z=j*STEP+STEP//2
            if not contains(x,z,outline): continue
            cut=any(2*abs(x-a)<=w and 2*abs(z-b)<=h for a,b,w,h in windows)
            cut|=any(near(x,z,a,b,r) for a,b,r in slots)
            cut|=any(near(x,z,a,b,radius) for a,b in pairwise(path))
            indices[i,j]=floor if cut else roof

    raw=lambda x,z,h: ((x-z)*866,(x+z)*500-h*1250)
    ext=[raw(x*STEP,z*STEP,h) for i,j in indices for x,z in ((i,j),(i+1,j),(i,j+1),(i+1,j+1)) for h in (0,indices[i,j])]
    loX,hiX=min(x for x,y in ext),max(x for x,y in ext)
    loY,hiY=min(y for x,y in ext),max(y for x,y in ext)
    if (hiX-loX)*568>(hiY-loY)*906:
        mult,den=906,hiX-loX
    else:mult,den=568,hiY-loY
    def proj(x,z,h):
        u,v=raw(x,z,h)
        return 512+((2*u-hiX-loX)*mult+den)//(den*2), 528+((2*v-hiY-loY)*mult+den)//(den*2)
    commands=[]
    def poly(points,col):
        if len(set(points))>=3:commands.append(('fill',col,points))
    def dash(p,q,col):
        if p!=q:commands.append(('line',col,[p,q]))
    def levels(x,z):
        # Sheet boundaries undulate in model space, and continue through every cut.
        return [0,
            roof*(190+35*triangle(x*2+z,5*UNIT)//1024)//1000,
            roof*(380+45*triangle(x*2+2*z,6*UNIT)//1024)//1000,
            roof*(680+36*triangle(x-z,4*UNIT)//1024)//1000,roof]
    def face(edge,lower,upper,direction,inner):
        levels_at=[levels(a,b) for a,b in edge]
        if direction=='front':
            pigments=(INK,GREEN,OCHRE,BONE) if inner else (INK,GREEN,BONE,OCHRE)
        else:
            pigments=(INK,OCHRE,GREEN,INK)
        for t,col in enumerate(pigments):
            bottom=[];top=[]
            for (x,z),v in zip(edge,levels_at):
                bottom.append(proj(x,z,min(upper,max(lower,v[t]))))
                top.append(proj(x,z,min(upper,max(lower,v[t+1]))))
            if top==bottom:continue
            poly(bottom+top[::-1],col)
            for k,(a,b) in enumerate(pairwise(edge)):
                i,j=a[0]//STEP,a[1]//STEP
                if noise(i,j,t*3+2)>24500:continue
                f=32+noise(i,j,t*7+3)%110
                a,c=bottom[k],top[k];b,d=bottom[k+1],top[k+1]
                p=tuple(l+(h-l)*f//180 for l,h in zip(a,c))
                q=tuple(l+(h-l)*f//180 for l,h in zip(b,d))
                q=tuple(l+(h-l)*6//10 for l,h in zip(p,q))
                dash(p,q,BONE if col==INK else INK)
    for j in range(min_z,max_z+1):
        i=min_x
        while i<=max_x:
            h=indices.get((i,j),0)
            if not h:i+=1;continue
            # Adjacent cells with a common front edge can be cut from one sheet.
            front=indices.get((i,j+1),0)
            end=i+1
            while indices.get((end,j),0)==h and indices.get((end,j+1),0)==front:end+=1
            x=i*STEP;x1=end*STEP;z=j*STEP;z1=z+STEP
            poly([proj(x,z,h),proj(x1,z,h),proj(x1,z1,h),proj(x,z1,h)], OCHRE if h==roof else BONE)
            for k in range(i,end):
                if noise(k,j,7)> (10500+(triangle((k+j//4)*STEP,2*UNIT)+1024)*6 if h==roof else 9500): continue
                xp=k*STEP+STEP*(18+noise(k,j,13)%57)//100
                zp=z+STEP*(18+noise(k,j,19)%50)//100
                dash(proj(xp,zp,h),proj(xp+STEP*(14+noise(k,j,17)%43)//100,zp,h),INK)
            right=indices.get((end,j),0)
            if right<h:face([(x1,z),(x1,z1)],right,h,'side',right>0)
            if front<h:face([(k*STEP,z1) for k in range(i,end+1)],front,h,'front',front>0)
            i=end
    return commands
