"""Patch a pristine Press 75 shell. Node 24 and Python 3.10+."""
import hashlib
import json
from pathlib import Path
import subprocess
import argparse

HERE = Path(__file__).resolve().parent
BASES = {
    "9e3598f422ab49b4accfcaacac7c01cfebd9ab28b7811179b9dfb7b6a3481ad7": "desk",
    "7128af50ba986b7febda8c235f79386731fdd690376fa6dd8852032161f7a179": "offline",
}

def read(name):
    return (HERE / name).read_text(encoding="utf-8")

def build(data):
    if hashlib.sha256(data).hexdigest() not in BASES:
        raise ValueError("Unknown input. Check the Press 75 shell hash.")
    html=data.decode("utf-8")
    def splice(old,new):
        nonlocal html
        if html.count(old)!=1:
            raise ValueError(f"Expected one matching hook for {old[:66]}")
        html=html.replace(old,new)
    pack=subprocess.check_output(["node",str(HERE/"pack.cjs")]).decode("utf-8")
    bundle="\n;globalThis.WireEvents76="+read("events.json").strip()
    bundle+=";\n globalThis.Studies76="+pack.strip()
    control=subprocess.check_output(["node",str(HERE/"open.cjs")]).decode("utf-8")
    bundle+=";\n globalThis.General76="+control.strip()
    bundle+=";\n globalThis.Draw76="+read("draw.json").strip()
    bundle+=";\n globalThis.Stickers76="+read("../press-75/assets.json").strip()
    bundle+=";\n"+read("rounds.js")+"\n;"
    if "</script" in (bundle+read("duel.js")).lower():
        raise ValueError("Unexpected script boundary")
    splice("</head>", "<style>\n"+read("duel.css")+"\n</style></head>")
    splice("<title>Meme Surgery · Resident Intelligence · Press 75","<title>Meme Surgery · CT Arena · Press 76")
    hook="globalThis.openStudio70=function openStudio70(o){"
    splice(hook,bundle+hook)
    hook="function dress(template,take,L){"
    splice(hook,hook+"\n if(Arena76.owns(take))return Arena76.scene(take,L)")
    splice("function tiny73(can,take,px=194,clean=false){","function tiny73(can,take,px=194,clean=false,lang76=L){")
    splice("wire.dress(clean?null:looks[take.role],take,L)","wire.dress(clean?null:looks[take.role],take,lang76)")
    hook="const lab75 = (() => {"
    splice(hook,read("duel.js")+"\n"+hook)
    splice("\n lab75.sync()","\n lab75.sync();match76.sync()")
    hook="""'<div class="nav73">'+"""
    splice(hook,hook+"b('arena76',t('Arena','Arena'),'launch76')+")
    splice("case 'cards75':lab75.catalogue();", """case 'arena76':match76.play();break
 case 'works76':match76.inspect();break
 case 'cards75':lab75.catalogue();""")
    # On the authenticated desk only the existing verified writer feeds the new lane.
    hook="if(!Array.isArray(a.entries))throw Error('data')"
    splice(hook,hook+"\n Arena76.accept(a.entries)")
    hook="if(location.hash==='#bench')lab75.test()"
    splice(hook,hook+"""
   if(location.hash==='#challenge')match76.challenge()
   if(location.hash==='#works')match76.library()
   if(location.hash==='#arena'||location.hash==='#duel'||(!location.hash&&location.pathname==='/')||(!location.hash&&location.protocol==='file:'))match76.play()""")
    return html

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base",type=Path)
    parser.add_argument("output",type=Path)
    args=parser.parse_args()
    if args.output.resolve()==args.base.resolve():
        parser.error("Choose an output filename other than the input")
    data=build(args.base.read_bytes()).encode("utf-8")
    args.output.write_bytes(data)
    print(hashlib.sha256(data).hexdigest(),args.output)

