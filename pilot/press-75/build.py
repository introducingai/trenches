"""Build from an unchanged local Meme Surgery shell. Python 3.10+."""
import argparse
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
BASES = {
    "43bf4d614a1a3ec3f05ea9b25bce3df37685741559ac41717cf110bb3c015ed5": "desk",
    "a3cd7e6e1704c6250dca6eb82883abafbb70d2206fa1aaf6fe1d9b9de93d3bfc": "offline",
}

def read(name):
    return (HERE / name).read_text(encoding="utf-8")

def build(data):
    kind = BASES.get(hashlib.sha256(data).hexdigest())
    if kind is None:
        raise ValueError("Unknown studio input. Check the base file digest.")
    html = data.decode("utf-8")
    def splice(old, new):
        nonlocal html
        if html.count(old) != 1:
            raise ValueError(f"Expected a single insertion point for {old[:60]}")
        html = html.replace(old, new)
    groups = ("rio", "floor", "clones")
    cards = [c for g in groups for c in json.loads(read(g+".json"))]
    bundle = ";globalThis.Cards75=" + json.dumps(cards, ensure_ascii=False, separators=(",",":"))
    bundle += "\n;" + "\n;".join(read(n+".js") for n in (*groups, "remix", "engine")) + "\n;"
    if "</script" in (bundle+read("panel.js")).lower():
        raise ValueError("Unexpected script boundary")
    splice("</head>", "<style>\n"+read("panel.css")+"\n</style></head>")
    splice(html[html.index("<title>"):html.index("</title>")],"<title>Meme Surgery · Resident Intelligence · Press 75")
    open_studio = "globalThis.openStudio70=function openStudio70(o){"
    splice(open_studio, bundle + open_studio)
    hook = "function dress(template,take,L){"
    splice(hook,hook+"\n if(Culture75.owns(take))return Culture75.scene(take,L)")
    splice("function tiny73(can,take){", "function tiny73(can,take,px=194,clean=false){")
    splice("r=wire.dress(looks[take.role],take,L);makeBase(temp", "r=wire.dress(clean?null:looks[take.role],take,L);makeBase(temp")
    splice("can.width=can.height=194;can.getContext('2d').drawImage(temp,0,0,194,194)",
           "can.width=can.height=px;can.getContext('2d').drawImage(temp,0,0,px,px);temp.width=temp.height=0")
    splice("function deck(){",read("panel.js")+"\nfunction deck(){")
    hook = "$$('.takes73 canvas').forEach((c,i)=>tiny73(c,current.takes[i]))"
    splice(hook,hook+"\n lab75.sync()")
    hook = """'<div class="nav73">'+"""
    splice(hook,hook+"b('cards75',t('Cards','Cartas'),'cards75')+")
    splice("case 'inbox':inbox();", """case 'cards75':lab75.catalogue();break
 case 'bench75':lab75.test();break
 case 'info75':lab75.info(current.cardId);break
 case 'inbox':inbox();""")
    splice("openStudio73();if(location.hash===\"#resonance\")",
           """openStudio73(null,Culture75.pitch(Culture75.cards[0]),0);if(location.hash==="#resonance")""")
    splice("const closePop=()=>$('.smodal')?.remove()", """const closePop=()=>{
 if($('.black75')){
   $$('.g70 > :not(.smodal)').forEach(node=>{node.inert=false})
   if(current.cardId)Culture75.seen.add(current.cardId)
 }
 $('.smodal')?.remove()
}""")
    # Apply URL actions once. Reopening after switching languages preserves edited scenes.
    splice("if(o.desk)startDesk()", """if(o.desk){
 startDesk()
 if(!globalThis.didBoot75){
   globalThis.didBoot75=true
   if(location.hash==='#cards')lab75.catalogue()
   if(location.hash==='#bench')lab75.test()
 }
}""")
    return html

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if args.output.resolve() == args.base.resolve():
        parser.error("Choose a new output filename")
    out = build(args.base.read_bytes()).encode("utf-8")
    args.output.write_bytes(out)
    print(hashlib.sha256(out).hexdigest(), args.output)

