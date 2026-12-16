"""Founder-only colour adapter to the pinned Genesis kit. Does not modify kit files."""
from pathlib import Path
from hashlib import sha256
import json,sys,re
from xml.etree import ElementTree as ET
from rig_probe import EXPECTED
from preserve import near_signal,require,SIGNAL,LIMIT,HEX,paints
# paper, deep, middle, light, trim, metal, ground, stratum, shadow, reflected light
PROFILES={
 6:'FBE4C6 101627 163050 214366 8FBCAA E3C698 94BEB3 236174 102940 59A499',
 9:'F5DBC2 211427 502844 804162 EAB457 C88142 B06875 623047 311A38 E2A066',
 3132:'FFE7C7 121D24 833224 BE5730 EBC384 CFA055 DAA365 18565A 132F34 F2C887',
 43:'FFE2C5 121C2D 173350 30626A E6B66C BA603A A5C8B5 B95B37 222940 F1A769'}
HOME={6:'lobo',9:'graft',3132:'console',43:'avozinha'}
def colours(n):
    cs=['#'+c for c in PROFILES[n].split()]
    require(all(HEX.fullmatch(c) and not near_signal(c) for c in cs),'unsafe palette')
    return cs
def resident(kit,g,n):
    base,info=kit.compose(g)
    require(sha256(base.encode()).hexdigest()==EXPECTED[HOME[n]],'unexpected founder rig')
    paper,deep,mid,light,trim,gold,ground,band,shade,glint=colours(n)
    maps={'disc':dict(i=deep,b=paper,m=trim,t=gold,u=glint,n=light),
          'head':dict(b='#FFE6C4',s='#D8AD84',i='#141321',p='#42293E',n='#233858',t='#B57351',k='#814631',u='#EBB35D',m='#74AF96'),
          'garment':dict(body=mid,trim=trim,inner=gold,i=deep),
          'collar':dict(body=light,trim=trim,inner=paper,b=paper,s=gold,i=deep),
          'overlay':dict(b=paper,s=gold,i=deep),
          'headgear':dict(b='#FFF0D5',s='#898893',i='#181A29'),
          'tool':dict(i='#121421',b='#F9E3BF',s='#D1A683',u=gold,n=mid),
          'mask':dict(m=trim,n=light)}
    original=[]; result=[]
    for layer,ops in info['layers']:
        for op in ops:
            piece=kit.emit([op],info['roles'])[0]
            old=kit.ink(op[1],info['roles'])
            new=maps.get(layer,{}).get(op[1].lstrip('$'),old)
            require(HEX.fullmatch(new) and (new==SIGNAL if old==SIGNAL else not near_signal(new)), 'signal drift')
            original.append(piece);result.append(piece.replace(old,new))
    full=base.replace(''.join(original),''.join(result)).replace('fill="'+kit.P.BONE+'"','fill="'+paper+'"',1)
    require(len(full.encode())<=LIMIT and len(full)==len(base),'resident bytes')
    return base,full
def trench(renderer,recipe,n):
    import relief
    model=renderer.parse(recipe)
    require(model[0]==n and len(recipe)<=512,'recipe mismatch')
    cmds=renderer.draw(model)
    pts,_=renderer.prepare(dict(width=1024,height=1024,strokes=[renderer.contour_walk(renderer.layer_grid(cmds))]))
    base=renderer.plate(model,cmds,pts['points']).decode()
    paper,deep,mid,light,trim,gold,ground,band,shade,glint=colours(n)
    # Recolour only after calculating the carrier. Keep occlusion and path grouping.
    out=[];pos=0
    for m in re.finditer(r'<path [^>]+/>',base[:base.index('</g>')]):
        elem=m.group()
        ink=re.search(r'stroke="(#[A-Fa-f0-9]{6})"',elem)[1]
        role={relief.INK:shade,relief.GREEN:band,relief.OCHRE:ground,relief.BONE:paper}
        value=role[ink] if 'fill="none"' not in elem else (glint if ink==relief.BONE else deep)
        out.extend([base[pos:m.start()],elem.replace(ink,value)])
        pos=m.end()
    out.append(base[pos:])
    full=''.join(out).replace('Ochre ground','Mineral ground')
    return base,full
def main(root,out):
    sys.path[:0]=[str(root/'residents/rig'),str(root/'parcels')]
    import compose,render
    genomes=json.loads((root/'residents/rig/founders.json').read_text())
    out.mkdir(exist_ok=True,parents=True)
    report={}
    for n,key in HOME.items():
        g=genomes[key];require(g['trench']==n,'pair mismatch')
        recipe=(root/f'parcels/recipes/{n}.bin').read_bytes()
        require(sha256(recipe).hexdigest()=={"6":"89a43ba535414e3887bb7baf360023f73eb5c755edf7536e88110356ef174ec1","9":"62021e4fa41f652847cc35d2ba9e049d3c6056cf511fdf2da2beaa38980ee784","43":"1dd020b02df4267e5b2fa42d414253d25427fbe6cda72c36141c43cef9b7c5aa","3132":"8eb56fd1bdc773a063b1af4c4e5ee2a7e548a0410fdc77e13e443e809c505d4d"}[str(n)],"recipe changed")
        report[n]={'recipe':len(recipe),'recipeHash':sha256(recipe).hexdigest()}
        for side,(v2,v3) in [('resident',resident(compose,g,n)),('trench',trench(render,recipe,n))]:
            xml=ET.fromstring(v3)
            require(sum(SIGNAL in e.attrib.values() for e in xml.iter())==1,'signal')
            require(HEX.sub('',v2.replace('Ochre ground','Mineral ground'))==HEX.sub('',v3),'geometry drift')
            require(len(paints(xml))>10 if side=='resident' else v2!=v3,'no colour change')
            for label,svg in [('v2',v2),('full',v3)]:
                (out/f'{n}-{side}-{label}.svg').write_text(svg)
            report[n][side]=dict(bytes=len(v3.encode()),colours=len(paints(xml)),sha256=sha256(v3.encode()).hexdigest())
        print(n,len(recipe),report[n]['resident'],report[n]['trench']['bytes'])
    (out/'report.json').write_text(json.dumps(report,indent=2)+'\n')
if __name__=='__main__':
    main(*[Path(p).resolve() for p in sys.argv[1:]])
