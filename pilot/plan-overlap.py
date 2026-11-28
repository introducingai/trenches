"""Audit fixed-frame plan footprints including reflections. Requires PyMuPDF and NumPy."""
import argparse
from collections import defaultdict
from dataclasses import dataclass
import json
from pathlib import Path
import re
import statistics
import subprocess

import fitz
import numpy as np

FIELD = Path(__file__).resolve().parents[1] / "field"
THRESHOLD = .8
TRANSFORMS = ("aligned", "left-right", "top-bottom", "half-turn")


@dataclass
class Plan:
    id: int
    family: str
    seed: int
    masks: tuple
    area: int


def read_plans(candidates=None, version=2):
    program = """import {edition,candidateEdition,planSvg} from './web/edition.mjs';
      import {readFileSync} from 'node:fs';
      const {selected,version}=JSON.parse(readFileSync(0,'utf8'));
      const ids=selected??Array.from({length:4000},(_,i)=>[i+1]);
      for(const [id,seed] of ids){
        const e=seed===undefined?edition(id,version):candidateEdition(id,seed);
        console.log(JSON.stringify({id,seed:e.shapeSeed,family:e.form,svg:planSvg(e)}));
      }"""
    result = subprocess.run(["node", "--input-type=module", "-e", program], cwd=FIELD,
                            input=json.dumps({"selected":candidates,"version":version}), check=True, capture_output=True, text=True)
    for line in result.stdout.splitlines():
        record = json.loads(line)
        ink = re.sub(r'rgb\([^)]*\)', '#ffffff', record["svg"]).replace('#e3d8bf', '#ffffff').replace('#b9a992', '#382f29')
        with fitz.open(stream=ink.encode(), filetype="svg") as doc:
            img = doc[0].get_pixmap(matrix=fitz.Matrix(.5, .5), alpha=False)
            red = np.frombuffer(img.samples,dtype=np.uint8).reshape(img.h,img.w,3)[:,:,0]
            cut = red < 160
            views = (cut,cut[:,::-1],cut[::-1,:],cut[::-1,::-1])
            masks = tuple(int.from_bytes(np.packbits(v).tobytes(),'big') for v in views)
        yield Plan(record["id"],record["family"],record["seed"],masks,masks[0].bit_count())


def compare(plan, other):
    # Each transformation preserves area. The largest pixel intersection
    # therefore also maximizes intersection/union. Ties favor aligned readings.
    hits = [(plan.masks[0] & mask).bit_count() for mask in other.masks]
    maximum = max(hits)
    total = plan.area + other.area
    return hits[0]/(total-hits[0]), maximum/(total-maximum), hits.index(maximum)


def audit(families):
    pairs = []
    stats = {}
    for name, group in families.items():
        aligned = [0.] * len(group)
        mirrored = [0.] * len(group)
        aligned_pairs=0
        top_base, top_score = (-1., None), (-1., None)
        for i,a in enumerate(group):
            for j in range(i):
                b=group[j]
                base, score, transform = compare(a,b)
                aligned[i],aligned[j]=max(aligned[i],base),max(aligned[j],base)
                mirrored[i],mirrored[j]=max(mirrored[i],score),max(mirrored[j],score)
                if base>THRESHOLD:aligned_pairs+=1
                if base>top_base[0]:
                    top_base=(base,[b.id,a.id])
                if score>top_score[0]:
                    top_score=(score,([b.id,a.id],TRANSFORMS[transform]))
                if score>THRESHOLD:
                    pairs.append({'editions':[b.id,a.id], 'family':name,'transform':TRANSFORMS[transform],
                                  'iou':round(score,6),'alignedIoU':round(base,6)})
        stats[name] = {}
        for label,values in [('aligned',aligned),('mirrorAware',mirrored)]:
            stats[name][label]={'above':sum(n>THRESHOLD for n in values),'median':round(statistics.median(values),6),'maximum':round(max(values),6)}
        stats[name]['aligned']['pairsAbove']=aligned_pairs
        stats[name]['aligned']['nearestPair']=top_base[1]
        stats[name]['mirrorAware']['nearestPair'],stats[name]['mirrorAware']['transform']=top_score[1]
        print(name, json.dumps(stats[name]), flush=True)
    return pairs,stats


def replacements(families,pairs):
    # Keep lower-numbered neighbours when possible. Replace only in a working
    # copy. Every accepted replacement must pass against both the whole family
    # and any candidates already accepted. A bounded unsuccessful search is kept.
    affected=sorted({max(p['editions']) for p in pairs})
    proposed=[]
    by_id={r.id:r for group in families.values() for r in group}
    seeds={r.seed for r in by_id.values()}
    # Give each ID a deterministic sequence in the 14-bit shape field.
    pending=[]
    for id in affected:
        options=[]
        for attempt in range(8):
            seed=4001+((id*911+attempt*1031)%12383)
            if seed not in seeds:options.append([id,seed])
        pending.extend(options)
    alternatives=defaultdict(list)
    for item in read_plans(pending): alternatives[item.id].append(item)
    for id in affected:
        current=by_id[id]
        group=families[current.family]
        index=group.index(current)
        # Earlier accepted replacements may already have resolved this clash.
        def closest(plan):
            match=max((compare(plan,peer)[1],peer.id) for peer in group if peer.id!=id)
            return match
        score,peer=closest(current)
        if score<=THRESHOLD:continue
        best=None
        for option in alternatives[id]:
            if option.seed in seeds:continue
            fit,neighbour=closest(option)
            if best is None or fit<best[0]:best=(fit,neighbour,option)
            if fit<=THRESHOLD:break
        if best is None or best[0]>THRESHOLD:
            proposed.append({'edition':id,'status':'unresolved','nearest':peer,'beforeIoU':round(score,6)})
            continue
        fit,neighbour,option=best
        proposed.append({'edition':id,'status':'candidate','catalogueSeed':current.seed,'proposedSeed':option.seed,
                         'beforeIoU':round(score,6),'beforeNearest':peer,'afterIoU':round(fit,6),'afterNearest':neighbour})
        group[index]=option
        seeds.add(option.seed)
    return proposed


if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('--report',type=Path,help='write the full list of same-family pairs above the threshold')
    args.add_argument('--candidates',action='store_true',help='audit proposed seeds in memory, preserving the frozen catalogue')
    args.add_argument('--strict',action='store_true',help='exit nonzero when any selected plan has a mirror-aware twin over the threshold')
    args.add_argument('--catalogue',type=int,choices=[1,2],default=2,help='1 for the archived cabinet or 2 for the current founding candidate (default)')
    options=args.parse_args()
    families=defaultdict(list)
    for item in read_plans(version=options.catalogue):families[item.family].append(item)
    pairs,stats=audit(families)
    report={'schema':'trenches/plan-audit/2','catalogue':'v'+str(options.catalogue),'raster':[240,170],'threshold':THRESHOLD,
            'transforms':TRANSFORMS,'families':stats,'pairs':pairs}
    report['comparisons']=sum(len(group)*(len(group)-1)//2 for group in families.values())
    report['countsAbove']={'alignedPairs':sum(s['aligned']['pairsAbove'] for s in stats.values()),
                           'mirrorAwarePairs':len(pairs),
                           'mirrorAwareEditions':sum(s['mirrorAware']['above'] for s in stats.values())}
    if options.candidates:
        report['candidates']=replacements(families,pairs)
        print('Proposed catalogue, in memory only',flush=True)
        remaining,proposed_stats=audit(families)
        report['proposalAudit']={'families':proposed_stats,'pairs':remaining,
              'appliedToCatalogue':False}
    if options.report:options.report.write_text(json.dumps(report,indent=2)+'\n')
    print(len(pairs),'same-family pairs above threshold')
    raise SystemExit(int(options.strict and bool(pairs)))
