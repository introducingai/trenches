const fs = require('fs');
const path = require('path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const sharp=require('sharp');
const root=path.resolve(__dirname,'../cut-room/public');
const out=process.argv[2];
if (!out) throw new Error('Supply an output directory and optionally a caption recipe JSON path.');
fs.mkdirSync(out,{recursive:true});
const recipe=process.argv[3]?JSON.parse(fs.readFileSync(process.argv[3],'utf8')):{};
async function render(key){
 const {composeScene,remember,chooseRevision,kitForBrief}=await import('../field/web/cut-room-tools.mjs');
 const source=path.join(out,'commission.json');
 const commission=fs.existsSync(source)?{catalogueVersion:1,...JSON.parse(fs.readFileSync(source,'utf8'))}:null;
 const revision=process.argv[4]==='--revise';
 const draftFile=path.join(out,key+'-draft.json');
 let scene,decision;
 if(revision){
   const {rule}=JSON.parse(fs.readFileSync(path.join(out,'midpoint.json'),'utf8'));
   const span=JSON.parse(fs.readFileSync(draftFile,'utf8'));
   const reply=JSON.parse(fs.readFileSync(path.join(out,key+'-reply.json'),'utf8'));
   decision=chooseRevision(key,span,reply,rule,commission?.studioKit??kitForBrief(commission?.prompt??''));
   scene=decision.scene;
 }else{
   scene=composeScene(key,recipe,commission);
   fs.writeFileSync(draftFile,JSON.stringify(scene));
   fs.writeFileSync(path.join(out,key+'-reply.json'),JSON.stringify(composeScene(key,recipe,{...commission,candidate:'reply'})));
   fs.writeFileSync(path.join(out,key+'-choices.json'),JSON.stringify(remember(scene)));
 }
 const c=createCanvas(1080,1080),ctx=c.getContext('2d');
 ctx.fillStyle=scene.background;ctx.fillRect(0,0,1080,1080);
 for(const s of scene.strokes){ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=s.color;ctx.lineWidth=s.size;ctx.beginPath();ctx.moveTo(s.points[0],s.points[1]);for(let i=2;i<s.points.length;i+=2)ctx.lineTo(s.points[i],s.points[i+1]);ctx.stroke();}
 for(const n of scene.nodes){
  if(n.type==='asset'){
    let image=sharp(root+n.assetUrl,{density:240}).resize(n.width,n.height,{fit:'fill'});
    if(n.grayscale)image=image.grayscale();
    if(n.inverted)image=image.negate({alpha:false});
    const bytes=await image.png().toBuffer();const img=await loadImage(bytes);ctx.save();ctx.translate(n.x,n.y);ctx.rotate(n.rotation*Math.PI/180);ctx.scale(n.scaleX??1,n.scaleY??1);
    ctx.drawImage(img,-n.width/2,-n.height/2,n.width,n.height);ctx.restore();continue;
  }
  const font=n.fontFamily==='Arial'?'Liberation Sans':'Liberation Mono';
  ctx.font='bold '+n.fontSize+'px "'+font+'", "Noto Color Emoji"';ctx.fillStyle=n.fill;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.save();ctx.translate(n.x,n.y-20+n.fontSize/2);ctx.scale(n.scaleX??1,1);ctx.fillText(n.text,0,0);ctx.restore();
 }
 fs.writeFileSync(path.join(out,key+'.json'),JSON.stringify(scene));
 const png=c.toBuffer('image/png');
 fs.writeFileSync(path.join(out,key+'.png'),png);
 if(!revision)fs.writeFileSync(path.join(out,key+'-draft.png'),png);
 if(revision){
   const memory=JSON.parse(fs.readFileSync(path.join(out,key+'-choices.json'),'utf8'));
   memory.revision={layout:decision.index?'B':'A',action:decision.action,scores:decision.scores};
   memory.carried=remember(scene).carried;
   memory.assets=scene.nodes.filter(n=>n.type==='asset').map(n=>n.materialAssetId);
   fs.writeFileSync(path.join(out,key+'-choices.json'),JSON.stringify(memory));
 }
}
const roles=['vandal','captionist','billposter','splicer'];
const selected=Object.keys(recipe).length?roles.filter(role=>recipe[role]):roles.slice(0,2);
Promise.all(selected.map(render)).catch(e=>{console.error(e);process.exitCode=1});
