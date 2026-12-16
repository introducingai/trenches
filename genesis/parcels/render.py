"""Rebuild the canonical parcel SVG and XY table from one compact edition recipe."""
import argparse,hashlib,json,sys
from pathlib import Path
from relief import BONE,INK,FAMILIES,parse,draw
from lines import layer_grid,contour_walk
from sample import prepare
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'type'))
from colophon import colophon
from palette import SIGNAL


def path(points,close):
    a,*rest=points
    d='M%d %d'%tuple(a)+''.join('L%d %d'%tuple(p) for p in rest)
    return d+'Z' if close else d

def plate(model,cmds,xy):
    ed,family=model[:2]
    title=f'Trench #{ed:04d}'
    roof=[]
    for kind,ink,points in cmds:
        # Consecutive like commands share one path. Avoid grouping across sheets,
        # which would alter occlusion inside the cut.
        key=(kind,ink)
        if roof and roof[-1][0]==key:
            roof[-1][1].append(path(points,kind=='fill'))
        else:roof.append((key,[path(points,kind=='fill')]))
    tags=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024" role="img"><title>{title} / {FAMILIES[family]}</title><desc>A cut-paper {FAMILIES[family].lower()} viewed from above. Ochre ground opens onto layered walls and a pale floor. Its stereo outline sits in the stepped window.</desc>',
          f'<rect width="1024" height="1024" fill="{BONE}"/>',
          '<g stroke-linecap="round" stroke-linejoin="round">']
    for (kind,ink),parts in roof:
        attrs=f'fill="{ink}" stroke="{ink}" stroke-width="0.75"' if kind=='fill' else f'fill="none" stroke="{ink}" stroke-width="1"'
        tags.append('<path '+attrs+' d="'+''.join(parts)+'"/>')
    tags += ['</g>',f'<path fill="{INK}" d="M56 55H968V57H56ZM56 895H968V897H56ZM708 82H968V322H948V342H928V362H668V122H688V102H708Z"/>']
    x,y=zip(*xy);lo=min(x);hi=max(x);top=max(y);bottom=min(y)
    span_x,span_y=hi-lo,top-bottom
    num,den=(238,span_x) if 238*span_y<=210*span_x else (210,span_y)
    window=[(818+((2*x-lo-hi)*num+den)//(2*den),222+((top+bottom-2*y)*num+den)//(2*den)) for x,y in xy]
    tags.append('<path id="carrier-trace" fill="none" stroke="'+SIGNAL+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" d="'+path(window,True)+'"/>')
    tags.extend([colophon(title,FAMILIES[family]),'</svg>\n'])
    return ''.join(tags).encode('utf8')

def rebuild(recipe,out):
    model=parse(recipe);cmds=draw(model)
    rows=layer_grid(cmds)
    for y,row in enumerate(rows):
        for x,v in enumerate(row):
            if v and 84<=4*y<358 and (4*x>=710 if 4*y<104 else 4*x>=690 if 4*y<124 else 4*x>=670):
                raise ValueError('The framed trace would obscure the parcel')
    walk=contour_walk(rows)
    doc={'width':1024,'height':1024,'strokes':[walk]}
    pts,table=prepare(doc)
    svg=plate(model,cmds,pts['points'])
    out.mkdir(parents=True,exist_ok=True)
    for name,b in [('plate.svg',svg),('trace.bin',table),('points.json',(json.dumps(pts,separators=(',',':'))+'\n').encode())]:
        (out/name).write_bytes(b)
    print(f'#{model[0]:04d}: {len(recipe)} recipe bytes, {len(svg)} SVG bytes, SHA-256 {hashlib.sha256(svg).hexdigest()}')
def landscape(recipe):
    """Unsigned studio view. All polygons use the same path writer as v3."""
    from coast import Coast
    from palette import MUSTARD, NAVY, PLUM
    model = parse(recipe)
    if (model[0], model[1]) not in {(6, 1), (9, 0)}:
        raise ValueError('Only the two study founder plans have layouts')
    scene = Coast(model)
    scene.compose(draw(model))
    tags = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">',
            f'<title>Listening Coast / {model[0]:04d} / study</title>']
    for name, group in scene.groups:
        tags.append(f'<g id="{name}">')
        from itertools import groupby
        for ink, parts in groupby(group, key=lambda part: part[1]):
            outline = ''.join(path(points, True) for _, _, points in parts)
            tags.append(f'<path fill="{ink}" stroke="{ink}" stroke-width="0.75" d="{outline}"/>')
        tags.append('</g>')
        if name == 'excavation':
            tags.append(f'<defs><clipPath id="mouth"><path d="{outline}"/></clipPath></defs>')
            tags.append('<g clip-path="url(#mouth)">')
            for offset, ink in [(5, MUSTARD), (8, INK), (scene.depth // 78, NAVY if model[0] == 6 else PLUM)]:
                tags.append(f'<path transform="translate(0 {offset})" fill="{ink}" d="{outline}"/>')
            tags.append('</g>')
    return (''.join(tags) + '</svg>\n').encode()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('recipe',type=Path);parser.add_argument('output',type=Path);parser.add_argument('--landscape',action='store_true');args=parser.parse_args()
    if args.landscape:
        svg = landscape(args.recipe.read_bytes())
        args.output.mkdir(parents=True, exist_ok=True)
        (args.output / 'landscape.svg').write_bytes(svg)
        print(len(svg), hashlib.sha256(svg).hexdigest())
    else:
        rebuild(args.recipe.read_bytes(),args.output)
