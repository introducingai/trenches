// Export a side-by-side comparison from the actual older receipt. The four v3 finals are counterfactuals
// using those exact commission inputs; no other guest vote is counted by this script.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {originalRound} from '../../field/web/original-game-v3.mjs';
import {decodeRecipe,encodeRecipe,renderRecipe} from '../../field/web/original-press-v2.mjs';
const out=process.argv[2];if(!out)throw Error('Pass the gallery directory');
const previous=JSON.parse(readFileSync(new URL('../test/fixtures/field-round-v2.json',import.meta.url))).record;
const current=originalRound(previous),rows=[],evidence=[],regions=[];
const digest=s=>createHash('sha256').update(s).digest('hex');
mkdirSync(out,{recursive:true});
for(const e of current.entries){
  const old=previous.entries.find(o=>o.seat===e.seat);
  let cards='';
  for(const [name,hex] of [['v2',old.recipe],['v3',e.recipe]]){
    const p=decodeRecipe(hex),svg=renderRecipe(hex),filename=name+'-'+e.role+'.svg';
    writeFileSync(join(out,filename),svg);
    const digestSvg=digest(svg);if(name==='v2'&&'0x'+digestSvg!==old.svgSha256)throw Error('Changed archive');
    evidence.push({name,role:e.role,edition:e.editionId,svg:filename,sha256:digestSvg,recipe:hex});
    cards+='<figure><img src="'+filename+'" alt="'+name+' '+e.role+' print"><figcaption>'+name.toUpperCase()+'</figcaption></figure>';
    if(name==='v3'&&e.editionId===3){
      const subject=p.layers.find(l=>l.asset===3);
      const validType=p.layers.find(l=>l.kind==='text');
      regions.push({full:filename,isolated:'bowl-alone.svg',rect:[subject.x,subject.y,subject.width,subject.height]});
      writeFileSync(join(out,'bowl-alone.svg'),renderRecipe(encodeRecipe({paper:p.paper,layers:[subject,validType]})));
    }
    if(name==='v3'&&e.role==='captionist'){
      const words=p.layers.filter(l=>l.kind==='text').at(-1),pointer=p.layers.find(l=>l.asset===9);
      const start=Math.min(words.x,pointer.x),end=Math.max(words.x+words.width,pointer.x+pointer.width);
      regions.push({full:filename,isolated:'spoken-slip-alone.svg',rect:[start,words.y,end-start,pointer.height]});
      writeFileSync(join(out,'spoken-slip-alone.svg'),renderRecipe(encodeRecipe({paper:p.paper,layers:[pointer,words]})));
    }
  }
  rows.push('<section><h2>'+e.role+' · #'+String(e.editionId).padStart(4,'0')+'</h2><div>'+cards+'</div></section>');
}
writeFileSync(join(out,'evidence.json'),JSON.stringify({source:previous.id,seed:previous.seed,brief:previous.brief,rule:previous.rule,editions:current.editionIds,prints:evidence,regions},null,2)+'\n');
writeFileSync(join(out,'index.html'),'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Trenches · Same commission</title><style>body{max-width:820px;margin:auto;padding:20px;font:16px/1.5 system-ui;background:#fbf9f1;color:#282820}section div{display:grid;grid-template-columns:1fr 1fr;gap:16px}figure{margin:0}img{width:100%;display:block}h2{text-transform:capitalize}p{max-width:72ch}</style><h1>One commission, two game versions</h1><p>“'+previous.brief+'” The left papers belong to the archived local review round. The right papers use the same seed, source rooms, rule, motif and stories with game v3. Both sets use the same SVG press.</p>'+rows.join(''));
