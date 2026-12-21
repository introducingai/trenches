// A portable, bounded layer format used by the studio and Resident direction.
globalThis.Scene70=(()=>{
const colors=['#fff4df','#101412','#ff3425','#a8ffd7','#fff018','#f690ec','#3979ff','#ff8d25']
const marks=['ring','arrow','stamp','laser','candles','x','tear','crown','pixel','up','down','bar']
const limit=(x,a,b)=>Math.min(b,Math.max(a,x)),deg=Math.PI/180
const modes={square:1080,story:1920,portrait:1350,wide:608}
const bgKeys=['photo','wedding','deal','coast','bill','graph','tokens','bounce','bag','type','alert','black','cream','news','split','casino','beach','jungle','hell','heaven','x-feed','ig-feed','four-panel-grid','horizontal-split-grid']
const fonts=['Barlow','Sans','Mono','Book','Impact']
const layers=['text','image','emoji','mark','ink']
const validColor=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)
const animation=['still','bounce','pulse','wiggle','spin']
function check(s,assets){
 const ok=x=>{if(!x)throw Error('Invalid scene')}
 ok(s&&Object.hasOwn(modes,s.ratio)&&bgKeys.includes(s.bg)&&Array.isArray(s.layers)&&s.layers.length<=64&&[0,1,2,3].includes(s.fry))
 for(const a of s.layers){
  ok(a&&layers.includes(a.kind)&&typeof a.value==='string'&&[...a.value].length<=280)
  for(const prop of ['x','y','size','angle'])ok(Number.isFinite(a[prop])&&Math.abs(a[prop])<=8000)
  ok(a.size>=1&&a.size<=4000)
  for(const k of ['color','stroke','box'])if(a[k])ok(validColor(a[k]))
  if(a.font)ok(fonts.includes(a.font))
  if(a.kind==='image')ok(assets.has(a.value))
  if(a.kind==='mark')ok(marks.includes(a.value))
  if(a.motion)ok(animation.includes(a.motion))
  if(a.kind==='ink')ok(Array.isArray(a.path)&&a.path.length>=2&&a.path.length<=6000&&a.path.length%2===0&&a.path.every(x=>Number.isFinite(x)&&Math.abs(x)<=4096)&&Number.isFinite(a.pen)&&a.pen>0&&a.pen<=180)
  if(a.opacity!=null)ok(Number.isFinite(a.opacity)&&a.opacity>=0&&a.opacity<=1)
  if(a.align)ok(['left','right','center'].includes(a.align))
 }
 return s
}
function pose(a,time){
 let p={x:a.x,y:a.y,angle:a.angle,size:a.size},d=time*2*Math.PI,b=Math.sin(d)
 if(a.motion==='spin')p.angle+=time*180
 if(a.motion==='bounce')p.y-=Math.abs(b)*.21*p.size
 if(a.motion==='pulse')p.size*=1+.17*b
 if(a.motion==='wiggle')p.angle+=b*16
 return p
}
function rotate(x,y,theta){const a=theta*deg;return [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]}
function local(x,y,pose){return rotate(x-pose.x,y-pose.y,-pose.angle)}
function pinch(a,start,end){
 const mid=p=>[(p[0][0]+p[1][0])*.5,(p[0][1]+p[1][1])*.5],diff=p=>[p[1][0]-p[0][0],p[1][1]-p[0][1]]
 const A=diff(start),B=diff(end),theta=(Math.atan2(B[1],B[0])-Math.atan2(A[1],A[0]))/deg
 const u=mid(start),v=mid(end),factor=limit(Math.hypot(...B)/Math.max(1,Math.hypot(...A)),14/a.size,(a.kind==='text'?620:3300)/a.size)
 const [x,y]=rotate((a.x-u[0])*factor,(a.y-u[1])*factor,theta)
 return {x:v[0]+x,y:v[1]+y,size:a.size*factor,angle:(a.angle+theta)%360}
}
function shape(c,a,r){
 const line=(x,y,x1,y1)=>{c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke()}
 c.save();c.scale(r/100,r/100);c.lineWidth=6;c.strokeStyle=c.fillStyle=a.color||'#ff3425';c.lineCap=c.lineJoin='round'
 const poly=(...p)=>{c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()}
 switch(a.value){
 case 'ring':c.beginPath();c.ellipse(0,0,47,40,-.14,.25,6.99);c.stroke();break
 case 'arrow':case 'up':case 'down':if(a.value==='up')c.rotate(-.7);if(a.value==='down')c.rotate(.7);poly(-50,-6,10,-6,10,-21,50,0,10,21,10,6,-50,6);break
 case 'laser':c.shadowColor=c.strokeStyle;c.shadowBlur=19;line(-48,0,48,0);c.strokeStyle='white';c.lineWidth=2;line(-48,0,48,0);break
 case 'x':c.lineWidth=11;line(-40,-40,40,40);line(-40,40,40,-40);break
 case 'bar':c.fillRect(-50,-10,100,20);break
 case 'stamp':c.lineWidth=3;c.strokeRect(-48,-16,96,32);c.textAlign='center';c.textBaseline='middle';c.font='24px Barlow';c.fillText('REKT',0,-1);break
 case 'pixel':for(let i=0;i<8;i++)for(let j=0;j<4;j++){c.fillStyle=['#100e0f','#777777','#363333','#222222'][(i*j+3*i+j)%4];c.fillRect(i*12.5-50,j*12.5-25,12.8,12.8)}break
 case 'tear':c.beginPath();c.moveTo(0,-49);c.bezierCurveTo(12,-15,32,-7,32,10);c.arc(0,10,32,0,Math.PI);c.quadraticCurveTo(-32,-7,0,-49);c.fill();break
 case 'crown':poly(-50,-30,-23,-3,0,-46,23,-3,50,-30,37,32,-37,32);break
 case 'candles':for(let i=0;i<6;i++){c.strokeStyle=c.fillStyle=i===2||i===4?'#ff4328':'#13ff85';let x=i*16-40,y=[28,17,23,4,9,-23][i];c.lineWidth=2;line(x,y-20,x,y+17);c.fillRect(x-6,y-12,12,22)}break
 }c.restore()
}
function typeset(c,a,size){
 const emoji=a.kind==='emoji'
 c.font=size+'px '+(emoji?'"Apple Color Emoji","Noto Color Emoji","Segoe UI Emoji",sans-serif':a.font==='Impact'?'Impact,Barlow,sans-serif':(a.font||'Sans')+',sans-serif')
 const rows=[],w=1000
 const seg=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null
 for(let r of a.value.split('\n')){
  if(emoji){rows.push(r);continue}
  let l=''
  for(let word of r.split(/(\s+)/)){
   if(l&&c.measureText(l+word).width>w){rows.push(l.trimEnd());l='';word=word.trimStart()}
   if(c.measureText(word).width>w)for(let k of seg?[...seg.segment(word)].map(q=>q.segment):[...word]){
    if(l&&c.measureText(l+k).width>w){rows.push(l);l=''}l+=k
   }else l+=word
  }
  rows.push(l)
 }
 let width=Math.max(24,...rows.map(l=>c.measureText(l).width)),h=size*1.12
 return {rows,width,h}
}
function paint(c,a,img,t=0){
 const p=pose(a,t);let w=p.size,h=w
 c.save();c.translate(p.x,p.y);c.rotate(p.angle*deg);if(a.flip)c.scale(-1,1);c.globalAlpha=a.opacity??1
 if(a.kind==='text'||a.kind==='emoji'){
  const {rows,width,h:lh}=typeset(c,a,w)
  w=width;h=lh*rows.length
  c.lineJoin='round';c.textAlign=a.align||'center';c.textBaseline='middle'
  const x=a.align==='left'?-w/2:a.align==='right'?w/2:0
  if(a.box){c.fillStyle=a.box;c.fillRect(-w/2-15,-h/2-6,w+30,h+12)}
  rows.forEach((row,i)=>{
   const y=(i-(rows.length-1)/2)*lh
   if(a.stroke){c.lineWidth=Math.max(3,.104*p.size);c.strokeStyle=a.stroke;c.strokeText(row,x,y)}
   c.fillStyle=a.color||'#fff4df';c.fillText(row,x,y)
  })
 }else if(a.kind==='mark')shape(c,a,w)
 else if(a.kind==='ink'){
  c.scale(w/1080,w/1080);c.strokeStyle=a.color;c.lineJoin=c.lineCap='round';c.lineWidth=a.pen;c.beginPath()
  const pts=a.path;c.moveTo(pts[0],pts[1]);c.lineTo(pts[0]+.01,pts[1]+.01)
  let mx=0,my=0
  for(let j=0;j<pts.length;j+=2){c.lineTo(pts[j],pts[j+1]);mx=Math.max(mx,Math.abs(pts[j]));my=Math.max(my,Math.abs(pts[j+1]))}
  c.stroke();h=(my*2+a.pen)*w/1080;w*=(mx*2+a.pen)/1080
 }else if(img){
  h=w*(img.naturalHeight||img.height)/(img.naturalWidth||img.width)
  c.drawImage(img,-w/2,-h/2,w,h)
 }
 c.restore()
 return {...p,w:Math.max(w,40),h:Math.max(h,40)}
}
return {colors,marks,modes,fonts,limit,animation,bgKeys,check,pose,local,rotate,pinch,paint}
})()
