const pink='#d49b67',ink='#1b1817', ivory='#f4e7d1', ochre='#d1ac59';
function txt(text,x,y,size,fill,font='Arial') { return {id:crypto.randomUUID(),type:'text',text,x,y,fill,fontSize:size,fontFamily:font,strokeEnabled:false,rotation:0}; }
function asset(suffix,name,rel,category,x,y,width,height){
 return {id:crypto.randomUUID(),type:'asset',materialAssetId:'10000000-0000-4000-8000-00000000'+suffix,name,assetUrl:'/assets/dead-internet-office/'+rel,category,x,y,width,height,rotation:0};
}
function line(color,size,points){return {id:crypto.randomUUID(),color,size,points}}
const lineH=(color,y,l=65,r=1015,size=3)=>line(color,size,[l,y,r,y]);
const lineV=(c,x,y1,y2)=>line(c,3,[x,y1,x,y2]);
export function composeScene(role,recipe,commission){
 const vandal=role==='vandal',paper=role==='billposter'?'#cfb16b':role==='splicer'?'#c6b6ac':vandal?pink:ivory;
 const nodes=[txt('FIELD REHEARSAL     /     TYPE DEPARTMENT',540,67,22,ink,'Courier New')];
 if(role==='billposter'){
  nodes.push(txt('PASTE',540,132,122,ink),txt('OVER',540,270,111,ink),
    asset('0206','Folder Icon','ui/folder.svg','ui-elements',445,578,600,370),
    asset('0204','Warning Banner','ui/warning-banner.svg','ui-elements',620,625,620,142),
    txt('NOTICE',540,825,100,ink),txt('KEEP THE EDGE.',540,1004,26,ink));
 }else if(role==='splicer'){
  nodes.push(txt('CUT',540,134,130,ink),txt('REJOIN',540,273,111,ink),
    asset('0103','Corrupted Browser Window','backgrounds/corrupted-browser.svg','backgrounds',340,578,365,270),
    asset('0501','Scanlines','effects/scanlines.svg','effects',733,578,365,270),
    txt('TAKE TWO',540,825,96,ink),txt('KEEP THE SPLICE.',540,1004,26,ink));
 }else if(vandal){
  nodes.push(txt('OFFICE',540,132,136,ink),txt('HOURS',540,264,107,ink),asset('0401','Printer','office/printer.svg','office-objects',540,573,530,487),txt('FOREVER.',540,827,112,ink),txt('A PRINT JOB IS STILL A JOB.',540,1004,29,ink,'Courier New'));
 }else{
  nodes.push(txt('OUT OF OFFICE.',540,145,101,ink),txt('MY REPLY',540,271,113,ink),asset('0202','Loading Bar','ui/loading-bar.svg','ui-elements',540,535,795,330),asset('0205','Cursor','ui/cursor.svg','ui-elements',796,691,128,128),txt('IS LOADING.',540,825,108,ink),txt('ESTIMATED WAIT: ONE MORE ROUND.',540,1004,26,ink,'Courier New'));
 }
 const strokes=[lineH(ink,101),lineH(ink,968),lineV(ink,62,432,719),lineV(ink,1018,432,719)];
 for(const x of [62,1018])for(let y=432;y<=720;y+=48){strokes.push(line(ink,2,[x+(x===62?0:-13),y,x+(x===62?13:0),y]));}
 if(role==='splicer') for(let x=158;x<=910;x+=42) strokes.push(line(ink,9,[x,412,x+17,412]),line(ink,9,[x,750,x+17,750]));
 if(role==='billposter') for(let i=0;i<5;i++) strokes.push(line(i%2?ochre:ink,8,[125+i*12,730+i*6,935-i*16,755+i*7]));
 const seat=commission?.seats.find(s=>s.character===role);
 const captions=recipe[role]?.slice();
 if(seat?.editionId && captions){
   const matrix=((seat.editionId-1)*2389+1637)%4096;
   const shift=((matrix&7)-3.5)*21;
   const frames=nodes.filter(n=>n.type==='asset');
   frames.forEach((n,i)=>{n.x+=i%2?-shift:shift;n.y+=(((matrix>>3)&7)-3.5)*12;});
   // Choose an actual kit object by the subject of this round's brief.
   const brief=commission.prompt.toLowerCase();
   const found=/meal|table/.test(brief)?['0405','Coffee Cup','office/coffee-cup.svg','office-objects']:
     /broadcast|rumor/.test(brief)?['0201','Error Popup','ui/error-popup.svg','ui-elements']:
     /repair|edit/.test(brief)?['0503','Cracked Glass','effects/cracked-glass.svg','effects']:
     ['0402','Badge','office/badge.svg','office-objects'];
   nodes.splice(3,0,asset(...found,238+((matrix>>6)&7)*85,608,162,135));
   captions[0]='TRENCH '+String(seat.editionId).padStart(4,'0')+' / '+seat.name.toUpperCase()+' / FIELD '+commission.fieldRound;
 }

 if(captions){
   const words=nodes.filter(n=>n.type==='text');
   if(!Array.isArray(captions)||captions.length!==words.length||captions.some(v=>typeof v!=='string'||v.length>120))throw new Error('Provide five strings per character.');
   words.forEach((n,i)=>n.text=captions[i]);
 }
 return {version:1,width:1080,height:1080,background:paper,nodes,strokes};
}
