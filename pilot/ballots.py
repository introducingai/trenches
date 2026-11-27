"""Offline controlled evaluation of four resident medals on the same linked field/runner sources."""
import argparse
from collections import Counter
from fractions import Fraction
import hashlib
import json
from pathlib import Path
import subprocess
import sys

here=Path(__file__).resolve().parent
parser=argparse.ArgumentParser()

parser.add_argument('--rounds',type=int,default=400)
args=parser.parse_args()
root=here.parent
sys.path.insert(0,str(root/'agents'))
from residency import commission
from taste import preference

def sample(mode,data=None):
    script=here/'ballot-scenes.mjs'
    process=subprocess.run(['node',script,root,mode,str(args.rounds)],input=data,text=True,capture_output=True)
    if process.returncode:
        sys.exit(process.stderr)
    return (json.loads(line) for line in process.stdout.splitlines())

def prior(role,scene):
    assets=[node for node in scene['nodes'] if node['type']=='asset']
    captions=[node for node in scene['nodes'] if node['type']=='text']
    score={'splicer':len(scene['strokes']), 'billposter':sum(n['width'] for n in assets),
           'vandal':len(assets), 'captionist':sum(len(n['text']) for n in captions)}[role]
    return score,hashlib.sha256(json.dumps(scene,sort_keys=True).encode()).hexdigest()

def winners(room,current):
    entries=room['entries']
    medals=[[0,0,0] for _ in entries]
    for i,voter in enumerate(entries):
        peers=[j for j in range(len(entries)) if i != j]
        def read(j):
            scene=entries[j]['scene']
            if current:
                return preference(voter['role'],scene,room['prompt'],room['motif'])
            return prior(voter['role'],scene)
        for m,j in enumerate(sorted(peers,key=read,reverse=True)):
            medals[j][m]+=1
    rank=[(3*g+2*s+b,g,s,b) for g,s,b in medals]
    return [entries[i]['method'] for i,r in enumerate(rank) if r==max(rank)]

rounds=[]
for frame in sample('field'):
    rounds.append(json.dumps({'plan':commission(frame),'motif':(frame.get('inherited') or {}).get('motif')}))
crowns={key:Counter() for key in ('counts','taste')}
ties=Counter()
starts=Counter()
for room in sample('scenes','\n'.join(rounds)):
    starts.update(e['method'] for e in room['entries'])
    for label in crowns:
        selected=winners(room,label=='taste')
        for method in selected:
            crowns[label][method]+=Fraction(1,len(selected))
        ties[label]+=int(len(selected)>1)
print('Native 3/2/1 points; equal medal outcomes share one fractional win. No sockets or image rendering.')
for method in sorted(starts):
    print(f'{method:12} entries={starts[method]:4d}',*(f'{label}: {float(totals[method])/len(rounds):.1%}' for label,totals in crowns.items()))
print('Tied rooms',dict(ties))
