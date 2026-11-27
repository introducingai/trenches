import {studies} from './characters-studies.mjs';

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
  },
  vandal: {
    name: 'Vandal', patron: 'Dr. Graft', tool: 'Flat brush', material: 'Pigment and stitched canvas',
    gesture: 'Graft and overpaint', silhouette: 'Peaked mask and wrap coat', fit: 'native', study: 'V1',
    voice: 'Splices a painted scrap into the coat and carries its loose thread back to the wall.',
    seed: 1201, inks: ['#ac5331','#a97a31','#63724f','#426b71']
  },
  captionist: {
    name: 'Captionist', patron: 'Console', tool: 'Three-slot metal instrument', material: 'Type metal and proof paper',
    gesture: 'Redact and retitle', silhouette: 'Broad mask and folded forearms', fit: 'jersey', study: 'C2',
    voice: 'Strikes a line out of the proof, sets a replacement beneath it, and keeps both readings.',
    seed: 1204, inks: ['#963f42','#84536c','#536777','#79703d']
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
// The two fitted plates reuse the actual outlines and facial landmarks of the
// CSC pilot. Printed clothing, tools and shop marks are drawn in its 100-unit frame.
function vandalMarks(ink, count, shift) {
  let marks=path('M35 3L61 -2 55 10 45 17 40 30 35 25Z',ink)
    +path('M20 49L41 42 54 52 66 41 82 54 73 71 81 99 21 99Z',ink)
    +path('M43 40L51 54 44 70 41 67 47 54 38 43Z M59 39L65 41 49 71 44 76 45 67Z',paper)
    +path('M27 45Q34 47 39 56L34 71 33 83 27 89 23 67Z',dark)
    +path('M39 73Q52 69 66 72L65 80 38 80Z',dark);
  for(let i=0;i<3;i++)marks+=line(42,74+i*2,62,73+i*2,'#b39168',.5);
  // An inset canvas patch with a visible sawtooth edge and cotton ties.
  const x=54+shift, y=56;
  marks+=path('M'+x+' '+y+'l11 -4 4 10 -3 1 1 2 -3 -1 -2 3 -2 -2 -4 1Z','#584b42');
  for(let i=0;i<count;i++) {
    const t=i/(count-1);
    marks+=line(x+1+t*11,y-1-t*3,x+3+t*11,y+1-t*3,paper,.75);
  }
  marks+=path('M32 46L29 43 30 40 32 37 34 36 37 37 37 39 34 39 34 40 38 40 38 42 35 42 35 43 37 43 36 46Z','#de6933');
  marks+=path('M32.8 20.6L36 20.4 36.1 26 33.5 26.6Z',paper)
    +path('M32.7 20.3L36 20.1 35.6 22.1 34.8 21.6 33.8 23.1Z','#b84530')
    +line(33.5,27.2,36.2,26.8,'#caa67b',1.1)+line(35,28.5,35.4,35.9,'#b78651',1.2);
  return marks;
}

function captionistMarks(ink,count,shift) {
  let marks=path('M27 5L57 -2 72 6 61 14 58 26 51 35 47 38 42 27Z','#b27c70')
    +path('M32 9Q46 3 64 8L61 10Q47 7 39 12Z','#ce9b86')
    +path('M27 45L48 38 58 40 72 42 79 58 75 83 63 96 30 97 37 83 25 77Z',ink)
    +path('M35 40L40 38 69 68 64 73Z M28 67L33 62 64 94 57 96Z',paper)
    +path('M58 95L67 88 71 94 64 98Z',dark)
    +path('M63 68L73 70 67 81 62 83 42 83 33 85 31 82 34 78 53 76Z','#b27c70')
    +path('M26 76L31 62 31 52 30 50 32 46 35 45 37 47 38 52 35 59 35 72 33 79 31 82 28 80Z','#c18a78')
    +path('M26 31L29.6 35.7 30 37.4 28.8 36.5Z',paper)
    +path('M29.8 37.2L31.2 36.8 34.4 43.7 32.7 44.7Z','#bd9e71');
  for(let i=0;i<3;i++)marks+=line(30.6+i*.72,37.9+i*1.55,31.35+i*.72,37.55+i*1.55,dark,.6);
  // Type slugs stitched into a pocket in the jersey's lower panel.
  marks+=path('M39 86l17 -2 2 8 -18 2Z',dark);
  for(let i=0;i<count;i++) {
    const x=40+i*14/(count-1);
    const y=86-(x-40)*.11;
    marks+=line(x,y,x+.8,y+3.5+(i+shift)%2,'#c9ad85',.9);
  }
  return marks;
}

function fittedPlate(family,e,seed,receipt) {
  const study=studies.find(s=>s.id===e.study);
  const vandal=family==='vandal';
  const fingerprint=receipt?parseInt(receipt.imageSha256.slice(0,8),16):0;
  let state=(Math.imul(seed+1,2654435761)^fingerprint)>>>0;
  function pick(n){state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n);}
  const ink=e.inks[pick(e.inks.length)], count=3+pick(6), shift=pick(5);
  const outline=study.record.rig.outline;
  const id=e.study+'-'+seed;
  let plate='<defs><clipPath id="'+id+'"><path d="'+outline+'" clip-rule="evenodd"/></clipPath></defs>';
  plate+=path(outline,dark,'fill-rule="evenodd"');
  plate+='<g clip-path="url(#'+id+')">';
  plate+=vandal?vandalMarks(ink,count,shift):captionistMarks(ink,count,shift);
  for(let i=0;i<32;i++){
    const x=22+pick(56),y=42+pick(52);
    plate+=line(x,y,x+1+pick(3),y-1-pick(2),i%2?dark:paper,.35);
  }
  for(const mark of study.record.sourceGeometry.paths.slice(1)){
    if(mark.role==='eyes') {
      plate+=path(mark.d,'#eed9a9','stroke="'+dark+'" stroke-width=".65"');
    }else if(mark.role==='mask'){
      plate+=path(mark.d,vandal?paper:dark);
    }else if(mark.role==='mask-aperture'){
      plate+=path(mark.d,'#ccac80');
    }else if(mark.role==='mask-signature'){
      plate+=path(mark.d,'none','stroke="'+ink+'" stroke-width="1.4"');
      for(let i=0;i<4;i++)plate+=line(48.5+i*.49,28+i*1.65,50.2+i*.49,27.8+i*1.65,dark,.46);
    }else{
      plate+=path(mark.d,'none','stroke="'+dark+'" stroke-width=".7"');
    }
  }
  plate+='</g>';
  let margin='';
  if(vandal){
    for(let i=0;i<count;i++){const x=25+i*4; margin+=line(x,204+(i%3)*2,x+12,193+(i%2)*3,ink,2);}
  }else{
    for(let i=0;i<3;i++){const y=192+i*7; margin+=line(26,y,49+(i+shift)%3*4,y,i===1?ink:dark,i===1?3:1);}
    margin+=path('M50 201l5 -5 4 3m-4 -3v13','none','stroke="'+ink+'" stroke-width="1.4"');
  }
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><rect width="256" height="256" fill="'+paper+'"/>'
    +line(21,29,233,29,ink,1)+margin+'<g transform="translate(16 37) scale(2.04)">'+plate+'</g>'
    +line(21,238,233,238,dark,1)+'</svg>';
  return {
    svg,
    recipe:{renderer:'trenches-fitted-plate/1',family,seed,study:study.id,sourceRecipeSha256:study.record.birthRecipeSha256,impression:receipt},
    attributes:[['Role',e.name],['Chamber',e.patron],['Silhouette',e.silhouette],['Tool',e.tool],['Material',e.material],
      ['Gesture',e.gesture],['Ink',ink],[vandal?'Patch stitches':'Type slugs',count],['Fit',study.fit],
      ['Impression',receipt?'From a chamber print':'Birth']].map(([trait_type,value])=>({trait_type,value}))
  };
}
export function composePlate(family,seed,receipt=null) {
  const e=Object.hasOwn(editions,family) && editions[family];
  if(!e || !Number.isInteger(seed) || seed<0 || seed>65535) throw Error('Invalid plate birth');
  if(receipt && (!/^[0-9a-f]{64}$/.test(receipt.commitment) || !/^[0-9a-f]{64}$/.test(receipt.imageSha256))) throw Error('Invalid impression');
  if(e.study)return fittedPlate(family,e,seed,receipt);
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
