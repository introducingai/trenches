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
 const {composeScene,remember}=await import('../field/web/cut-room-tools.mjs');
 const source=path.join(out,'commission.json');
 const scene=composeScene(key,recipe,fs.existsSync(source)?JSON.parse(fs.readFileSync(source,'utf8')):null);const c=createCanvas(1080,1080),ctx=c.getContext('2d');
 ctx.fillStyle=scene.background;ctx.fillRect(0,0,1080,1080);
 for(const s of scene.strokes){ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=s.color;ctx.lineWidth=s.size;ctx.beginPath();ctx.moveTo(s.points[0],s.points[1]);for(let i=2;i<s.points.length;i+=2)ctx.lineTo(s.points[i],s.points[i+1]);ctx.stroke();}
 for(const n of scene.nodes){
  if(n.type==='asset'){
    const bytes=await sharp(root+n.assetUrl,{density:240}).resize(n.width,n.height,{fit:'fill'}).png().toBuffer();const img=await loadImage(bytes);ctx.save();ctx.translate(n.x,n.y);ctx.rotate(n.rotation*Math.PI/180);
    ctx.drawImage(img,-n.width/2,-n.height/2,n.width,n.height);ctx.restore();continue;
  }
  const font=n.fontFamily==='Arial'?'Liberation Sans':'Liberation Mono';
  ctx.font='bold '+n.fontSize+'px "'+font+'", "Noto Color Emoji"';ctx.fillStyle=n.fill;ctx.textAlign='center';ctx.textBaseline='middle';
  const w=ctx.measureText(n.text).width;
  if(w>708){n.fontSize=Math.floor(n.fontSize*708/w);ctx.font='bold '+n.fontSize+'px "'+font+'", "Noto Color Emoji"';}
  ctx.save();ctx.translate(n.x,n.y-20+n.fontSize/2);ctx.scale(n.scaleX??1,1);ctx.fillText(n.text,0,0);ctx.restore();
 }
 fs.writeFileSync(path.join(out,key+'.json'),JSON.stringify(scene));
 fs.writeFileSync(path.join(out,key+'.png'),c.toBuffer('image/png'));
 fs.writeFileSync(path.join(out,key+'-choices.json'),JSON.stringify(remember(scene)));
}
const roles=['vandal','captionist','billposter','splicer'];
const selected=Object.keys(recipe).length?roles.filter(role=>recipe[role]):roles.slice(0,2);
Promise.all(selected.map(render)).catch(e=>{console.error(e);process.exitCode=1});
