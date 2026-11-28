// Recompose the seven actual impressions on the editorial comparison sheet.
// Run from field/: node scripts/ferry-formats.mjs /tmp/ferry-formats.svg
// inkscape /tmp/ferry-formats.svg --export-width=1440 --export-filename=fixtures/themes/ferry-formats.png
import {writeFile} from 'node:fs/promises';
import {resolveThemeBundle} from '../web/theme-catalogue.mjs';
import {buildThemeRound} from '../web/theme-game.mjs';
import {renderRecipe} from '../web/original-press-v2.mjs';

const output=process.argv[2];
if(!output)throw Error('Pass an output SVG file.');
const bundle=resolveThemeBundle('after-the-last-ferry',1);
const input={seed:1,briefId:'unclaimed-window',ruleId:'paperless-pier',editionIds:[697,3106,3,852],
  loadoutIds:['vandal','splicer','night-clerk','captionist']};
const clerk=options=>buildThemeRound(bundle,options).entries.find(entry=>entry.loadoutId==='night-clerk');
const paper=clerk(input),{alternatives,selected}=paper.halfway,chosen=alternatives[selected];
const formats=['exchange','notice','strip'];
const ink='#202724',green='#135246',paperTone='#f7f5ed',muted='#51594f',border='#a2a698';
const esc=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const label=(x,y,words,size=17,fill=ink,bold=false)=>
  '<text x="'+x+'" y="'+y+'" font-family="DejaVu Sans, sans-serif" font-size="'+size+'" fill="'+fill+'" font-weight="'+(bold?'bold':'normal')+'">'+esc(words)+'</text>';
const rule=(y)=>'<line x1="30" x2="1090" y1="'+y+'" y2="'+y+'" stroke="'+border+'"/>';
function mount(recipe,x,y,size){
  // The recipe renderer emits exactly one complete 240-unit SVG. Rescale the
  // whole artwork so comparison labels never alter the print or its geometry.
  const actual=renderRecipe(recipe);
  return '<svg x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" viewBox="0 0 240 240">'+actual.slice(actual.indexOf('>')+1,actual.lastIndexOf('</svg>'))+'</svg>'+
    '<rect x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" fill="none" stroke="'+border+'"/>';
}
const upper=formats.map((templateId,i)=>{
  const x=30+i*362,entry=clerk({...input,templateId});
  const alt=entry.halfway.alternatives.find(a=>a.id===chosen.id);
  const tmpl=bundle.templates.find(t=>t.id===templateId);
  return label(x,198,tmpl.title,20,ink,true)+mount(alt.recipe,x,215,336);
}).join('');
const works=[{name:'Opening draft',recipe:paper.draft},...alternatives.map((a,i)=>{
  const tool=bundle.tools.find(t=>t.id===a.id);
  const names={mark:'Mark',paste:'Paste',splice:'Splice',voice:'Speech'};
  return {name:names[tool.operation]+' / '+tool.target+(i===selected?' (chosen)':''),recipe:a.recipe,chosen:i===selected};
})];
const lower=works.map((o,i)=>{
  const x=30+270*i;
  return label(x,674,o.name,17,o.chosen?green:ink,true)+mount(o.recipe,x,690,250);
}).join('');
const content=[
 '<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="1002" viewBox="0 0 1120 1002" role="img">',
 '<title>After the Last Ferry: one paper in three formats, followed by its opening and three possible revisions</title>',
 '<desc>The Night Clerk, working in trench 0003, revises the paper from a lost queue ticket. Each printed page comes from its compact relief recipe.</desc>',
 '<rect width="1120" height="1002" fill="'+paperTone+'"/>',
 label(30,38,'THE TRENCHES  /  NIGHT CLERK, TRENCH 0003',15,green,true),
 '<text x="28" y="104" fill="'+ink+'" font-family="DejaVu Serif, serif" font-size="58">After the Last Ferry</text>',
 label(31,142,'One lost queue ticket, the same tool and the same words printed in three formats.',20),
 rule(161),upper,rule(581),
 label(30,625,'What the Night Clerk could have printed',27,ink,true),
 label(30,650,'At halfway, tear up the ticket and write the last call by hand.',17,muted),
 lower,rule(960),
 label(30,984,'Guest pack by Codex  •  Market woodblocks by The Trenches studio  •  Local trial, seed 1',15,muted),'</svg>'
].join('');
await writeFile(output,content);
console.log(paper.sceneId+' · '+paper.templateId+' · '+chosen.id+' · '+chosen.closing);
