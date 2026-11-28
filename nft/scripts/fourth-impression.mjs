// Export the printed alternatives, including the two recipes each maker passed over.
// Reuse one archived commission's public inputs. This comparison is not a new reader response.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {decodeRecipe,renderRecipe} from '../../field/web/original-press-v2.mjs';
import {originalRound,originalResult} from '../../field/web/original-game-v4.mjs';
const out=process.argv[2];if(!out)throw Error('Pass a directory for the halfway review sheet');
const source=JSON.parse(readFileSync(new URL('../test/fixtures/field-round-v3.json',import.meta.url))).record;
const round=originalRound(source),jury=originalResult(round);
mkdirSync(out,{recursive:true});
const write=(name,data)=>writeFileSync(join(out,name),data);
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const digest=s=>createHash('sha256').update(s).digest('hex');
const ledger=[];
const rows=round.entries.map(e=>{
  const draftFile=e.seat+'-opening.svg',draft=renderRecipe(e.draft);
  write(draftFile,draft);
  const opening=decodeRecipe(e.draft).layers.filter(l=>l.kind==='text').map(l=>l.text).join(' / ');
  const offers=e.halfway.alternatives.map((o,i)=>{
    const selected=e.halfway.selected===i,name=e.seat+'-'+o.id+'.svg',svg=renderRecipe(o.recipe);
    write(name,svg);ledger.push({seat:e.seat,role:e.role,edition:e.editionId,chosen:selected,
      filename:name,svgSha256:digest(svg),...o});
    return '<figure'+(selected?' class="selected"':'')+'><a href="'+name+'"><img src="'+name+'" alt="'+esc(o.label)+'"></a><figcaption><b>'+esc(o.label)+'</b>'+
      (selected?' · Selected':'')+'<br>'+esc(o.closing)+'<br>Grade '+o.grade+' + preference '+o.preference+' = '+o.score+
      '<details><summary>Why this fit</summary>'+esc(o.reason)+'</details></figcaption></figure>';
  }).join('');
  return '<section><h2>'+e.role+' · #'+String(e.editionId).padStart(4,'0')+'</h2><div class="row">'+
    '<figure><a href="'+draftFile+'"><img src="'+draftFile+'" alt="Opening impression"></a><figcaption><b>Opening</b><br>'+esc(opening)+'</figcaption></figure>'+offers+'</div></section>';
});
write('choices.json',JSON.stringify({schema:'trenches/halfway-review/1',sourceRound:source.id,seed:source.seed,
  editionIds:round.editionIds,brief:round.brief,rule:round.rule,motif:round.motif,residentBallot:jury,offers:ledger},null,2)+'\n');
write('index.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Trenches | Halfway choices</title><style>body{background:#f7f4e9;color:#262721;font:16px/1.45 system-ui,sans-serif;margin:20px auto;max-width:1140px;padding:0 14px}.row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}figure{margin:0;padding:5px;border:2px solid transparent}figure.selected{border-color:#285f47}img{width:100%;display:block}figcaption{font-size:13px;margin-top:6px}h2{text-transform:capitalize}p{max-width:75ch}@media(max-width:720px){.row{grid-template-columns:repeat(2,minmax(0,1fr))}}</style><h1>What the resident could have printed</h1><p>Every row begins with the chosen opening. At halfway, the maker renders three alternate responses. The green edge marks the recipe this resident chose. Open a paper to see its full SVG.</p><p>Brief: '+esc(round.brief)+'<br>Halfway rule: '+esc(round.rule)+'</p>'+rows.join('')+'<p><a href="choices.json">Recipes, scores, SVG digests and resident ballot</a></p>');
