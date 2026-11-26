// A portable print plate. All visible marks are primitives in the SVG itself.
export const editions = {
  billposter: {
    name: 'Billposter', patron: 'Avózinha', tool: 'Paste brush', material: 'Wheatpaste and torn notices',
    gesture: 'Overpaste', silhouette: 'Broad apron and trapezoid hat',
    voice: 'Covers a notice while leaving its torn edge legible. Who gets to overwrite a public wall?',
    seed: 1193, inks: ['#996833','#93553f','#716338','#a87639']
  },
  splicer: {
    name: 'Splicer', patron: 'Lobo', tool: 'Splice jig', material: 'Film leader and oxidized brass',
    gesture: 'Cut and rejoin', silhouette: 'Twin reels and a split coat',
    voice: 'Joins two incompatible frames and leaves the seam visible. Who decides which version survives the cut?',
    seed: 1198, inks: ['#70463f','#465851','#724f32','#5d4854']
  }
};
const paper = '#e8ddc6', dark = '#302d29';
const path = (d,fill,extra='') => '<path d="'+d+'" fill="'+fill+'" '+extra+'/>';
const circle = (x,y,r,fill) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
const line = (x,y,u,v,stroke,w=2) => '<path d="M'+x+' '+y+' L'+u+' '+v+'" fill="none" stroke="'+stroke+'" stroke-width="'+w+'"/>';
function reel(x,y,r,turn) {
  let out=circle(x,y,r,dark)+circle(x,y,r-3,'#ac9367')+circle(x,y,5,dark);
  for(let i=0;i<6;i++){
    const angle=(i*60+turn)*Math.PI/180;
    out+=circle(x+Math.round(Math.cos(angle)*r*.6),y+Math.round(Math.sin(angle)*r*.6),r*.21,dark);
  }
  return out;
}
export function composePlate(family,seed,receipt=null) {
  const e=Object.hasOwn(editions,family) && editions[family];
  if(!e || !Number.isInteger(seed) || seed<0 || seed>65535) throw Error('Invalid plate birth');
  if(receipt && (!/^[0-9a-f]{64}$/.test(receipt.commitment) || !/^[0-9a-f]{64}$/.test(receipt.imageSha256))) throw Error('Invalid impression');
  const variation=seed ^ (receipt ? parseInt(receipt.imageSha256.slice(0,4),16) : 0);
  const ink=e.inks[variation%4], count=3+((variation>>2)%6), offset=(variation>>5)%17;
  let art='';
  if(family==='billposter'){
    for(let i=0;i<count;i++){
      const x=51+i*4, y=73-i*3;
      art+=path('M'+x+' '+y+' l125 -5 3 105 -24 -4 -16 6 -21 -4 -21 5 -43 -5z',i%2?ink:paper,'stroke="'+dark+'" stroke-width="2"');
    }
    art+=path('M91 197l21 1 -2 38 -32 0 1 -8 12 -4z M129 197l20 -2 8 32 14 4 0 7 -39 -1z',dark);
    art+=path('M95 111l39 -10 24 18 10 82 -84 7 -5 -43 -17 15 -11 -13z',ink,'stroke="'+dark+'" stroke-width="3"');
    for(let i=0;i<count;i++)art+=line(90,140+i*7,149-i%3*7,136+i*7,paper,2);
    art+=path('M99 79l40 -3 -3 30 -13 14 -22 -10z','#ad936d')+path('M81 85l23 -37 30 -6 23 32 15 5 -1 6 -88 5z',dark);
    art+=path('M98 95l38 -6 -1 12 -15 6 -19 -2z',paper)+line(107,98,129,94,ink);
    art+=line(153,156,180,103,dark,5)+path('M171 112l9 -26 18 8 -12 23z',ink,'stroke="'+dark+'" stroke-width="2"');
    art+=path('M48 184q12 -24 25 0 M44 183h34l-4 31 -26 -2z',dark,'stroke="'+ink+'" stroke-width="3"');
  }else{
    art+=path('M112 164l11 0 -8 68 -22 3 3 -7 8 -3z M135 161l11 -2 13 63 12 7 0 6 -24 -2z',dark);
    art+=path('M111 84l24 -6 17 26 -3 36 21 66 -36 -10 -8 -34 -12 37 -34 6 23 -78z',dark);
    art+=path('M117 95l15 9 -7 53 -22 40 11 -51z',ink)+path('M133 88l14 6 -5 35 -10 -13z',paper);
    art+=path('M110 76l3 -24 16 -11 16 9 0 13 8 8 -11 2 -4 13 -15 4z','#a18a6b')+path('M107 68l-5 -14 14 -17 22 -3 7 12 -21 6 -6 19z',dark);
    art+=reel(91,103,22,offset)+reel(157,91,18,offset+20);
    art+=path('M79 117q-27 98 5 81t12 -79 M161 108q49 74 17 82t-15 -77','none','stroke="'+ink+'" stroke-width="4"');
    art+=line(107,124,150,143,'#a18a6b',7)+path('M135 140l47 -8 2 8 -44 9z',dark);
    for(let i=0;i<count;i++)art+=line(84+i%2*2,130+i*7,89+i%2*2,129+i*7,paper,2);
  }
  // Each birth gets a repeatable tear or film-edge scratch. Impressions re-ink the same matrix.
  let noise=seed+1, edge='';
  for(let i=0;i<14;i++){
    noise=(Math.imul(noise,1664525)+1013904223)>>>0;
    const y=(family==='billposter'?172:187)+(noise%9);
    const x=(family==='billposter'?91:81)+i*4;
    edge+=line(x,y,x+4,y-((noise>>>12)%5),paper,1);
  }
  art+=edge;
  let rule='';
  for(let i=0;i<12;i++)rule+=line(26+17*i,244,26+17*i,247+(i%3===0?3:0),dark,1);
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><rect width="256" height="256" fill="'+paper+'"/>'+line(21,29,233,29,ink,1)+art+rule+'</svg>';
  return {svg,recipe:{renderer:'trenches-plate/1',family,seed,impression:receipt},attributes:[
    ['Role',e.name],['Chamber',e.patron],['Silhouette',e.silhouette],['Tool',e.tool],['Material',e.material],
    ['Gesture',e.gesture],['Ink',ink],[family==='splicer'?'Film perforations':'Paper layers',count],
    ['Impression',receipt?'From a chamber print':'Birth']
  ].map(([trait_type,value])=>({trait_type,value}))};
}
export async function tokenRecord(family,seed,receipt=null) {
  const {svg,recipe,attributes}=composePlate(family,seed,receipt);
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(svg));
  const sha256=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  return {name:editions[family].name+' / '+seed,description:editions[family].voice,
    image:'data:image/svg+xml;base64,'+btoa(svg),attributes,properties:{recipe,sha256}};
}
