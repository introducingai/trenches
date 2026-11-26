const fs = require('fs');
const path = require('path');
const {randomUUID}=require('crypto');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const sharp=require('sharp');
const root=path.resolve(__dirname,'../cut-room/public');
const out=process.argv[2];
if (!out) throw new Error('Supply an output directory and optionally a caption recipe JSON path.');
fs.mkdirSync(out,{recursive:true});
const recipe=process.argv[3]?JSON.parse(fs.readFileSync(process.argv[3],'utf8')):{};
const pink='#d49b67',ink='#1b1817', ivory='#f4e7d1', ochre='#d1ac59';
function txt(text,x,y,size,fill,font='Arial') { return {id:randomUUID(),type:'text',text,x,y,fill,fontSize:size,fontFamily:font,strokeEnabled:false,rotation:0}; }
function asset(suffix,name,rel,category,x,y,width,height){
 return {id:randomUUID(),type:'asset',materialAssetId:'10000000-0000-4000-8000-00000000'+suffix,name,assetUrl:'/assets/dead-internet-office/'+rel,category,x,y,width,height,rotation:0};
}
function line(color,size,points){return {id:randomUUID(),color,size,points}}
const lineH=(color,y,l=65,r=1015,size=3)=>line(color,size,[l,y,r,y]);
const lineV=(c,x,y1,y2)=>line(c,3,[x,y1,x,y2]);
function poster(role){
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
 const captions=recipe[role];
 if(captions){
   const words=nodes.filter(n=>n.type==='text');
   if(!Array.isArray(captions)||captions.length!==words.length||captions.some(v=>typeof v!=='string'||v.length>120))throw new Error('Provide five strings per character.');
   words.forEach((n,i)=>n.text=captions[i]);
 }
 return {version:1,width:1080,height:1080,background:paper,nodes,strokes};
}
async function render(key){
 let scene=poster(key);const c=createCanvas(1080,1080),ctx=c.getContext('2d');
 ctx.fillStyle=scene.background;ctx.fillRect(0,0,1080,1080);
 for(const s of scene.strokes){ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=s.color;ctx.lineWidth=s.size;ctx.beginPath();ctx.moveTo(s.points[0],s.points[1]);ctx.lineTo(s.points[2],s.points[3]);ctx.stroke();}
 for(const n of scene.nodes){
  if(n.type==='asset'){
    const bytes=await sharp(root+n.assetUrl,{density:240}).resize(n.width,n.height,{fit:'fill'}).png().toBuffer();ctx.drawImage(await loadImage(bytes),n.x-n.width/2,n.y-n.height/2,n.width,n.height);continue;
  }
  const font=n.fontFamily==='Arial'?'Liberation Sans':'Liberation Mono';
  ctx.font='bold '+n.fontSize+'px "'+font+'"';ctx.fillStyle=n.fill;ctx.textAlign='center';ctx.textBaseline='middle';
  const w=ctx.measureText(n.text).width;
  if(w>708){n.fontSize=Math.floor(n.fontSize*708/w);ctx.font='bold '+n.fontSize+'px "'+font+'"';}
  ctx.save();ctx.translate(n.x,n.y-20+n.fontSize/2);ctx.scale(n.scaleX??1,1);ctx.fillText(n.text,0,0);ctx.restore();
 }
 fs.writeFileSync(path.join(out,key+'.json'),JSON.stringify(scene));
 fs.writeFileSync(path.join(out,key+'.png'),c.toBuffer('image/png'));
}
const roles=['vandal','captionist','billposter','splicer'];
const selected=Object.keys(recipe).length?roles.filter(role=>recipe[role]):roles.slice(0,2);
Promise.all(selected.map(render)).catch(e=>{console.error(e);process.exitCode=1});
