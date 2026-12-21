globalThis.openStudio70=function openStudio70(o){
'use strict'
const {target:T,lang:L,images,submit,exit,award}=o,S=Scene70,voice=MemeVoice;
const pt=L==='pt',t=(a,b)=>pt?b:a,esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const $=s=>T.querySelector(s),$$=s=>[...T.querySelectorAll(s)],cp=s=>JSON.parse(JSON.stringify(s)),cl=S.limit;
const notify=o.toast, save=o.save,blank=()=>({ratio:'square',bg:o.topic==='deal'?'deal':'photo',fry:0,layers:[]})
const roles=voice.names,penColors=S.colors, library=new Map(Object.entries(images)),media=new Map(),recentKey='ms70-recent',draftKey=submit?'battle-'+o.topic:'quote'
const icons={
 text:'M4 6V4h16v2M12 4v16M8 20h8',
 bases:'M3 3h18v18H3zM3 9h18M10 9v12',
 assets:'M5 3h14q2 0 2 2v9l-7 7H5q-2 0-2-2V5q0-2 2-2Zm9 18v-5q0-2 2-2h5M8 9v1m7-1v1m-8 3q2 3 5 2',
 draw:'M4 20l1-5L17 3l4 4L9 19zM14 6l4 4M13 21h8',
 media:'M3 5h18v14H3z M4 16l5-6 4 5 3-3 5 5 M16 8h1v1h-1z',
 layers:'m2 7 10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',
 fx:'M12 2q0 7-9 9 9 1 9 10 1-9 9-10-9-2-9-9ZM3 3v4M1 5h4m14 11v6m-3-3h6',
 ai:'M5 6h14a2 2 0 0 1 2 2v11H3V8a2 2 0 0 1 2-2ZM12 6V2m-2 0h4M8 11v2m8-2v2M9 16h6M1 11v3m22-3v3'
}
const tabs={bases:t('Layout','Base'),text:t('Text','Texto'),assets:t('Stickers','Figuras'),draw:t('Draw','Riscar'),media:t('Media','Mídia'),layers:t('Layers','Pilha'),fx:'FX',ai:t('Artist','Artista')}
let state=blank(),sel=-1,tab='assets',hist=[],redo=[],past,boxes=[],tick=0,playing=true,live=true,raf,sub='all',color='#ff3425',pen=16,tool='pen',gesture=null,pts=new Map(),dirty=false,typing=null,stashTimer,idle,role=o.role||'Trickster',tone='dry',take=0,custom='',topic=submit?o.topic:'',src='',bank=[],recent=[],picked=null,draftData=null,exporting=false;
const b=(id,label,cls='',attr='')=>'<button data-act="'+esc(id)+'" class="sbtn '+cls+'" '+attr+'>'+label+'</button>'
const row=(...a)=>'<div class="sbuttons">'+a.join('')+'</div>'
const pop=(html)=>{closePop();const x=document.createElement('div');x.className='smodal';x.innerHTML='<section class="ssheet" role="dialog" aria-modal="true">'+html+'</section>';$('.g70').appendChild(x);x.addEventListener('click',e=>{if(e.target===x&&!exporting)closePop()})}
const closePop=()=>$('.smodal')?.remove()
const title=s=>'<div class="sline"><h3>'+s+'</h3>'+b('close','×','ico','aria-label="Close"')+'</div>'
const opt=(id,txt,flag)=>b(id,txt,flag?'on':'')
const alpha73=new Map()
function solid73(i,x,y,q){
 const l=state.layers[i]
 if(l.kind!=='image'||!l.value.startsWith('ct:'))return true
 if(!alpha73.has(l.value)){
  const g=document.createElement('canvas');g.width=g.height=100
  const c=g.getContext('2d');c.drawImage(library.get(l.value),0,0,100,100);alpha73.set(l.value,c.getImageData(0,0,100,100).data)
 }
 const u=cl(Math.floor(50+100*x*(l.flip?-1:1)/q.w),0,99),v=cl(Math.floor(50+100*y/q.h),0,99)
 return alpha73.get(l.value)[(u+100*v)*4+3]>12
}
const small=()=>matchMedia('(max-width:850px)').matches
const range=(key,label,val,min,max,unit='')=>'<label class="ssize"><span>'+label+'</span><input type="range" data-key="'+key+'" aria-label="'+label+'" min="'+min+'" max="'+max+'" value="'+Math.round(val)+'"><output>'+Math.round(val)+unit+'</output></label>'
const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
T.innerHTML='<section class="g70"><div class="sbar"><div class="sform">'+b('exit','‹','ico','aria-label="'+t('Back','Voltar')+'"')+'<span class="sh">'+(submit?'MEME SURGERY':'QUOTE STUDIO')+'</span>'+b('undo','↶','ico','aria-label="Undo"')+b('redo','↷','ico','aria-label="Redo"')+'</div><div class="sform">'+b('file','•••','','aria-label="'+t('Projects','Projetos')+'"')+b('out',t('Export','Exportar'),submit?'':'green')+(submit?b('submit',t('Enter →','Entrar →'),'green'):'')+'</div></div>'+
 '<div class="swork"><div class="sleft"><div class="squick"></div><div class="sarea"><div class="swrap"><canvas width="1080" height="1080" aria-label="'+t('Meme canvas','Tela do meme')+'"></canvas></div></div><div class="stools"></div></div>'+
 '<aside class="saside"><div class="stabs">'+Object.keys(tabs).map(k=>'<button data-act="tab:'+k+'">'+svg(k)+tabs[k]+'</button>').join('')+'</div><div class="spane"></div></aside></div></section>'+
 '<input type="file" class="supload" accept="image/jpeg,image/png,image/webp,image/gif" hidden><input type="file" class="sload" accept="application/json,.json" hidden>'
const pane=$('.spane'),can=$('.swrap canvas'),area=$('.sarea'),canvas=()=>document.createElement('canvas'),base=canvas(),raw=canvas();
const height=()=>S.modes[state.ratio],a=()=>state.layers[sel],textual=l=>l&&['text','emoji'].includes(l.kind)
function resize(){
 const h=height(),margin=small()?14:40,k=Math.max(.03,Math.min((area.clientWidth-margin)/1080,(area.clientHeight-margin)/h))
 let w=$('.swrap');w.style.width=k*1080+'px';w.style.height=k*h+'px'
 if(can.height!==h)can.height=h;draw()
}
const res=new ResizeObserver(resize);res.observe(area)
function makeBase(canvas,key,ratio){
 const h=S.modes[ratio];canvas.width=1080;canvas.height=h;const c=canvas.getContext('2d')
 const fit=(im,y,dh)=>{if(!im)return;const w=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,k=Math.max(1080/w,dh/ih);c.save();c.beginPath();c.rect(0,y,1080,dh);c.clip();c.drawImage(im,(1080-w*k)/2,y+(dh-ih*k)/2,w*k,ih*k);c.restore()}
 c.fillStyle=['cream','photo','split','news'].includes(key)?'#fff1d6':'#101412';c.fillRect(0,0,1080,h)
 if(Wire73.places.includes(key))fit(images['ct:'+key],0,h)
 else if(['wedding','deal','coast'].includes(key))fit(images[key],0,h)
 else if(key==='photo')fit(images.wedding,h/3,2*h/3)
 else if(key==='split'){fit(images.wedding,0,h*.49);fit(images.deal,h*.51,h*.49)}
 else if(key==='news'){fit(images.coast,0,h*.65);c.fillStyle='#ff4d23';c.fillRect(0,h*.59,545,72);c.fillStyle='white';c.font='54px Barlow';c.fillText(t('BREAKING NEWS','ÚLTIMA HORA'),24,h*.59+56)}
 else if(!['cream','black'].includes(key)){
  const sq=document.createElement('canvas');sq.width=sq.height=1080;drawCard(sq,{style:key,en:'',pt:''},L,images);const s=Math.min(1080,h);c.drawImage(sq,(1080-s)/2,(h-s)/2,s,s)
 }
}
function rebase(){makeBase(base,state.bg,state.ratio);raw.width=1080;raw.height=height();resize()}
function frameFor(v,ms){
 const asset=media.get(v);if(!asset?.frames)return library.get(v)
 let tick=ms%asset.duration;for(const f of asset.frames){tick-=f.ms;if(tick<0)return f.image}return asset.frames[0].image
}
function render(c,sec,update=false){
 const g=raw.getContext('2d');g.drawImage(base,0,0)
 const box=state.layers.map(l=>l.hidden?null:S.paint(g,l,frameFor(l.value,sec*1000),sec))
 if(update)boxes=box
 c.save();c.scale(c.canvas.width/1080,c.canvas.height/height())
 const f=state.fry
 if(f&&'filter' in c)c.filter='contrast('+(1+f*.44)+') saturate('+(1+f*.89)+')'
 c.drawImage(raw,0,0);c.restore()
 if(f){
  c.save();c.globalCompositeOperation='overlay';c.globalAlpha=.16*f;c.drawImage(raw,0,0,c.canvas.width,c.canvas.height);c.restore()
  c.save();c.globalAlpha=.055*f;c.globalCompositeOperation='screen';c.fillStyle='#ff3600';c.fillRect(0,0,c.canvas.width,c.canvas.height);c.restore()
 }
}
function draw(){
 if(!live||!base.width)return
 const g=can.getContext('2d');render(g,tick,true);const box=boxes[sel]
 if(!box||tab==='draw'||$('.g70').classList.contains('pure'))return
 const k=1080/Math.max(200,can.clientWidth)
 g.save();g.translate(box.x,box.y);g.rotate(box.angle*Math.PI/180)
 g.lineWidth=1.5*k;g.strokeStyle='#9afec9';g.shadowColor='#141818';g.shadowBlur=2*k
 g.strokeRect(-box.w/2,-box.h/2,box.w,box.h)
 if(!a().locked)for(const [x,y] of [[-1,-1],[1,1],[-1,1],[1,-1]]){
   g.beginPath();g.arc(x*box.w/2,y*box.h/2,6*k,0,Math.PI*2);g.fillStyle='#fff4df';g.fill();g.stroke()
 }
 g.restore()
}
function animated(){return state.layers.some(l=>!l.hidden&&((l.motion&&l.motion!=='still')||media.get(l.value)?.frames))}
let last=0
function frame(ms){if(!live)return;if(!document.hidden&&playing&&!gesture&&!exporting&&animated()&&ms-last>55){tick+=Math.min(.12,(ms-last)/1000);draw();last=ms}raf=requestAnimationFrame(frame)}
function stashDB(k,v){
 return new Promise(resolve=>{
 try{let db=indexedDB.open('meme-surgery-studio70',1);db.onupgradeneeded=()=>db.result.createObjectStore('projects');db.onblocked=db.onerror=()=>resolve(false);db.onsuccess=()=>{let conn=db.result,tx=conn.transaction('projects',v===undefined?'readonly':'readwrite'),store=tx.objectStore('projects'),q=v===undefined?store.get(k):v===null?store.delete(k):store.put(v,k);tx.onabort=tx.onerror=()=>resolve(false);tx.oncomplete=()=>{conn.close();resolve(q.result??true)}}}catch{resolve(false)}
 })
}
function bundle(){
 const used=new Set(state.layers.filter(x=>x.kind==='image').map(x=>x.value))
 return {version:'meme-surgery/70',scene:cp(state),files:Object.fromEntries([...media].filter(([k])=>used.has(k)).map(([k,m])=>[k,m.data])),topic,source:src,role,tone}
}
function stash(){clearTimeout(stashTimer);if(dirty&&!submit)stashDB('last-'+draftKey,bundle()).then(ok=>{if(!ok&&live)notify(t('Auto-save unavailable. Export a project.','Sem salvamento. Exporte o projeto.'))})}
function changed(){dirty=true;clearTimeout(stashTimer);if(!submit)stashTimer=setTimeout(stash,600);draw();tools()}
function undoRecord(){return {s:cp(state),i:sel,topic,src,role,current,choice}}
function savePoint(){hist.push(undoRecord());if(hist.length>45)hist.shift();redo.length=0;past=null}
function alter(fn,refresh=true){savePoint();fn();changed();if(refresh)refreshUI()}
function historyStep(from,to){if(!from.length)return;to.push(undoRecord());let x=from.pop();state=x.s;sel=x.i;topic=x.topic;src=x.src;role=x.role;current=x.current;choice=x.choice;deck();rebase();changed();refreshUI()}
function goTab(k){tab=k;refreshUI()}
function layerName(l){
 return textual(l)?l.value||t('Text','Texto'):l.kind==='ink'?t('Drawing','Desenho'):labelFor(l.value)
}
function tools(){
 $('[data-act=undo]').disabled=!hist.length;$('[data-act=redo]').disabled=!redo.length;
 const l=a(),dup=t('Copy','Duplicar')
 $('.squick').innerHTML=tab==='draw'?'<span>'+t('Draw directly on the image. Each stroke is a layer.','Desenhe na imagem. Cada traço vira uma camada.')+'</span>':l?
 (l.locked?b('lock',t('Unlock','Destravar')):b('props',t('Edit','Editar'))+b('duplicate',dup)+b('flip',t('Flip','Virar'))+b('up','↑','','aria-label="Forward"')+b('down','↓','','aria-label="Back layer"')+b('remove',t('Delete','Apagar'),'red')):
 '<span>'+t('Drag to place · Pinch or pull a corner to resize','Arraste pra mover · Use dois dedos ou puxe um canto')+'</span>'
 $('.stools').innerHTML=(submit?'<span class="hint">'+t('BATTLE · SQUARE','BATALHA · QUADRADO')+'</span>':(o.desk?b('empty73',t('Blank','Limpar'))+b('look73',t('Direct','Dirigir'),'mobile73'):'')+b('ratio',({square:'1:1',story:'9:16',portrait:'4:5',wide:'16:9'})[state.ratio]+' ⌄'))+'<span class="hint">'+state.layers.length+' '+(state.layers.length===1?t('layer','camada'):t('layers','camadas'))+'</span>'+b('play',playing?t('Ⅱ Motion','Ⅱ Animar'):t('▶ Motion','▶ Animar'),animated()?'on':'')+b('full',$('.g70').classList.contains('pure')?t('Tools','Ferramentas'):t('Preview','Prévia'))
}
function add(l,k='object'){
 if(state.layers.length>=64)return notify(t('64 layers reached.','Limite de 64 camadas.'))
 alter(()=>{state.layers.push({x:540,y:height()/2,angle:0,size:370,...l});sel=state.layers.length-1;tab=k})
}
function newText(){
 const bg=state.bg,light=['bill','photo','cream','tokens','graph','news'].includes(bg),first=!state.layers.some(textual)
 let y=first?({photo:height()/6,bill:height()/2-140,graph:height()/2-285,tokens:height()/2-140,news:height()*.82}[bg]||height()*.25):height()*.72
 if(height()<850)y=cl(y,100,height()-100)
 add({kind:'text',value:'',size:light?74:94,y,font:light?'Sans':'Barlow',color:light?'#101412':'#fff4df',...(light?{}:{stroke:'#101412'})},'text')
 $('#sText')?.focus()
}
function fitLayer(l){
 l.x=cl(l.x,0,1080);l.y=cl(l.y,0,height());l.angle=((l.angle+540)%360+360)%360-180;l.size=cl(l.size,10,l.kind==='text'?620:3300)
}
function coord(e){const r=can.getBoundingClientRect();return [(e.clientX-r.left)*1080/r.width,(e.clientY-r.top)*height()/r.height]}
function hit(p){
 const b=boxes[sel],k=1080/Math.max(200,can.clientWidth)
 if(b&&!a().locked){const [x,y]=S.local(...p,b);if(Math.hypot(Math.abs(x)-b.w*.5,Math.abs(y)-b.h*.5)<24*k)return [sel,'scale']}
 for(let i=boxes.length-1;i>=0;i--){const q=boxes[i];if(!q||state.layers[i].locked)continue;const [x,y]=S.local(...p,q);if(Math.abs(x)<=q.w/2+5*k&&Math.abs(y)<=q.h/2+5*k&&solid73(i,x,y,q))return [i,'move']}
 return [-1,'']
}
can.onpointerdown=e=>{
 if(e.button!==0||$('.g70').classList.contains('pure'))return
 e.preventDefault();const p=coord(e);can.setPointerCapture(e.pointerId);pts.set(e.pointerId,p)
 if(pts.size>1){if(pts.size===2&&a()&&!a().locked&&tab!=='draw'){if(!gesture)savePoint();gesture={how:'pinch',l:{...a()},pairs:[...pts.values()]}}return}
 if(tab==='draw'){
  if(tool==='rub'){const [i]=hit(p);if(i>=0&&state.layers[i].kind==='ink')alter(()=>{state.layers.splice(i,1);sel=-1});return}
  if(state.layers.length>=64)return notify(t('64 layers reached.','Limite de 64 camadas.'))
  savePoint();state.layers.push({kind:'ink',value:'ink',x:0,y:0,size:1080,angle:0,path:p,color,pen});sel=state.layers.length-1;gesture={how:'draw'}
 }else{
  let [i,how]=hit(p);sel=i
  if(i<0){if(tab==='object'||tab==='text')tab='assets';refreshUI();return}
  savePoint();gesture={how,l:{...a()},p,visible:boxes[i]};tab=textual(a())?'text':'object';refreshUI()
 }
 draw()
}
can.onpointermove=e=>{
 if(!pts.has(e.pointerId)||!gesture||!a())return
 const p=coord(e);pts.set(e.pointerId,p);const q=gesture,l=a()
 if(q.how==='draw'){if(l.path.length<6000)l.path.push(...p)}
 else if(q.how==='pinch'){if(pts.size===2)Object.assign(l,S.pinch(q.l,q.pairs,[...pts.values()]))}
 else if(q.how==='scale'){
  const u=q.visible,d=(z)=>Math.hypot(z[0]-u.x,z[1]-u.y),r=z=>Math.atan2(z[1]-u.y,z[0]-u.x)
  l.size=q.l.size*d(p)/Math.max(1,d(q.p));l.angle=q.l.angle+(r(p)-r(q.p))*180/Math.PI
 }else {l.x=q.l.x+p[0]-q.p[0];l.y=q.l.y+p[1]-q.p[1]}
 if(q.how!=='draw')fitLayer(l)
 draw()
}
function endStroke(e){
 if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);if(!gesture)return
 if(gesture.how==='draw'&&a()){
  const l=a(),px=l.path.filter((_,i)=>i%2===0),py=l.path.filter((_,i)=>i%2)
  l.x=(Math.min(...px)+Math.max(...px))*.5;l.y=(Math.min(...py)+Math.max(...py))*.5
  l.path=l.path.map((n,i)=>n-(i%2?l.y:l.x))
 }
 gesture=null;changed();refreshUI()
}
can.onpointercancel=can.onlostpointercapture=can.onpointerup=endStroke


const emojis='💀 🤡 🗿 🧠 🥶 🤝 🔥 🫡 🥴 💩 👀 🪦 🫠 💸 🙏 🐋 🚀 🫵 😭 🙃 🫥 🤨 😵‍💫 🥲 🧢 🫶 🫂 🐀 🦐 🐂 🐻 🐸 🐕 🐣 👽 💊 ⚰️ 💎 📈 📉 👑 🚩 🧻 🍿 💍 🔊 🛒 💰 🗑️ 🌊 🫦 💯 🧯 🛟 🏴‍☠️'.split(' ')
const reacts=pt?['Liquidado','Malandro','Bot exausto','Palhaço','Derreteu','Faliu','Já era','Fogo','Camarão CEO']:['Rekt','Shady','Bot burnout','Clown','Meltdown','Money gone','RIP','On fire','Shrimp CEO']
// The CT desk shares the editor's existing history and project format.
const wire=Wire73, ct=Object.keys(A.stickers), heads=ct.slice(0,21),ctgroups=[ct.slice(0,25),ct.slice(34,38),ct.slice(38),ct.slice(25,34)]
let current=o.desk?.selected||A.pitches[0], choice=o.desk?.choice??0, feed=[...A.pitches], imports=[], plays=[],loaded=false
const looks={}
for(const artist of ['Trickster','Fryer','Archivist']){
 try{const p=o.read('ms73-'+artist,null);if(p)looks[artist]=wire.pattern(p,library)}catch{}
}
function look73(){
 const artist=current.takes[choice].role
 pop(title(esc(artist))+'<p>'+t('Keep the composition for this artist. Each new post replaces the two captions. Use a square with built-in stickers and exactly two text layers. Your uploads stay out.','Guarde o visual deste artista. Cada nova pauta troca as duas legendas. Use um quadrado com figuras do acervo e dois textos. Suas fotos ficam de fora.')+'</p>'+row(b('storeLook',t('Keep this look','Guardar visual'),'green'),b('clearLook',t('Reset look','Restaurar visual')))+row(b('pref73',weight(artist)?t('★ Leads the next post','★ Abre a próxima pauta'):t('☆ Lead the next post','☆ Abrir a próxima pauta')))+'<p>'+t('Saved on this device.','Salvo neste aparelho.')+'</p>')
}
let prefs=o.read('ms73-style',{})
if(!prefs||typeof prefs!=='object')prefs={}
const weight=k=>Number.isInteger(prefs[k])?cl(prefs[k],0,100):0
const byRole=(c=current)=>c.takes.map((x,i)=>i).sort((i,j)=>weight(c.takes[j].role)-weight(c.takes[i].role))
function faceSwap(value){const l=a();if(!l||l.locked||l.kind!=='image'||!ct.includes(value))return
 alter(()=>{l.value=value})
}
function ctstrip(){
 return '<div class="faceline">'+heads.map(v=>'<button data-act="swap:'+v+'" title="'+esc(labelFor(v))+'">'+thumb(v)+'</button>').join('')+'</div>'
}
function togglePreference(){
 const artist=current.takes[choice].role
 prefs=weight(artist)?{}:{[artist]:1};closePop()
 if(!o.write('ms73-style',prefs))notify(t('Session only','Só nesta sessão'))
 deck()
}
function placeDraft(c,k=byRole(c)[0],remember=true){
 const take=c.takes[k],next=wire.dress(looks[take.role],take,L)
 S.check(next,library)
 if(remember)savePoint()
 state=next;src=c.url;topic=c[L];role=take.role;current=c;choice=k;sel=-1;tab='assets';sub='all'
 rebase();refreshUI();deck()
 if(remember)changed()
}
function tiny73(can,take){
 const temp=canvas(),r=wire.dress(looks[take.role],take,L);makeBase(temp,r.bg,r.ratio)
 const ctx=temp.getContext('2d')
 for(const l of r.layers)S.paint(ctx,l,library.get(l.value),0)
 can.width=can.height=194;can.getContext('2d').drawImage(temp,0,0,194,194)
}
function deck(){
 if(!o.desk||!$('.pitch73'))return
 const name=current.url?'@'+current.url.split('/')[3]:t('Your premise','Seu assunto')
 const actor=current.takes[choice].role
 $('.pitch73').innerHTML='<button class="headline73" data-act="inbox"><span>'+esc(name)+' &nbsp;⌄</span><strong>'+esc(current[L])+'</strong></button><div class="takes73">'+current.takes.map((x,i)=>'<button class="'+(i===choice?'takeOn':'')+'" data-act="draft73:'+i+'"><canvas aria-hidden="true"></canvas><span>'+esc(x.role)+'<small>'+esc(x[L][1])+'</small></span></button>').join('')+'</div><div class="like73">'+b('look73',(weight(actor)?'★ ':'')+(looks[actor]?t('Saved look','Visual salvo'):t('Direct ','Dirigir ')+esc(actor)))+'<p>'+t('Save a look. This artist can reuse it on the next post.','Guarde um visual para o artista usar na próxima pauta.')+'</p></div>'
 $$('.takes73 canvas').forEach((c,i)=>tiny73(c,current.takes[i]))
}
function sourceList(){
 const box=$('.stories73');if(!box)return
 plays=[...imports,...feed]
 box.innerHTML=plays.map((c,i)=>{
   const st=c.stats,demo=st?.origin==='demo',url=wire.source(c.url)
   const tag=demo?t('Fictional sample','Amostra fictícia'):url?'@'+url.split('/')[3]:t('Your prompt','Sua pauta')
   const meta=st?esc(st.origin+' · '+new Date(st.asOf).toISOString().slice(0,16)+' UTC · '+st.lanes.join(' · '))+'<br>'+t('Heat','Ritmo')+' '+st.score+'/100 · '+(st.views??'—')+' '+t('views','views'):c.local?t('Local remix','Remix local'):t('Editorial pick · no live metrics','Escolha editorial · sem métricas ao vivo')
   return '<article><small>'+meta+'</small><button class="pick73" data-act="pick73:'+i+'"><b>'+esc(tag)+'</b><span>'+esc(c[L])+'</span></button>'+row(b('pick73:'+i,t('Try 3 cuts','Ver 3 versões'),'green'),url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+t('Post ↗','Post ↗')+'</a>':'',/^https:\/\/[a-z0-9.-]+\//i.test(c.ref||'')?'<a href="'+esc(c.ref)+'" target="_blank" rel="noopener noreferrer">'+t('Context ↗','Contexto ↗')+'</a>':'')+'</article>'
 }).join('')
}
function inbox(){
 pop(title(t('Find a post','Escolha um post'))+'<div class="scout73"><input id="customLink" type="url" placeholder="https://x.com/…/status/…"><textarea id="custom73" maxlength="180" placeholder="'+t('Paste the text or write the premise','Cole o texto ou escreva a ideia')+'"></textarea>'+row(b('make73',t('Make 3 cuts','Criar 3 versões'),'green'),b('add73',t('Import scout JSON','Importar JSON')))+'<p>'+t('Pasted posts get local, rule-based drafts. Import scored results from the X scouts. The editor never posts.','Textos colados geram versões por regras locais. Importe o resultado dos scouts do X. O editor não publica.')+'</p><div class="stories73"></div></div>')
 sourceList()
}
async function loadWire(){
 if(loaded||location.protocol==='file:')return
 loaded=true
 try{
 const r=await fetch('/api/pitches',{cache:'no-store'});if(!r.ok)throw Error('Private')
 const a=await r.json();if(!Array.isArray(a.entries))throw Error('data')
 const seen=new Set()
 feed=[...a.entries,...A.pitches].filter(c=>{const u=wire.source(c.url);if(!u||seen.has(u))return false;seen.add(u);return true})
 sourceList()
 if(feed[0]?.url!==current.url&&$('.inbox73')){
    if(!dirty&&!gesture&&!o.project&&!o.desk.selected&&!$('.smodal')&&tab==='assets'&&!T.inert&&sel===-1&&live)placeDraft(feed[0],byRole(feed[0])[0],false)
    else $('.inbox73').classList.add('fresh73')
 }
 }catch{loaded=false}
}
function startDesk(){
 const header=$('.sbar')
 header.querySelector('.sh').textContent='MEME SURGERY'
 header.insertAdjacentHTML('beforeend','<div class="nav73">'+b('inbox',t('X inbox','Pautas X'),'inbox73')+b('awards73','CT Awards')+b('room73',t('Resonance','Ressonância'))+b('lang73',pt?'EN':'PT')+'</div>')
 $('.g70').classList.add('press73')
 $('.swork').insertAdjacentHTML('afterbegin','<div class="pitch73"></div>')
 const f=document.createElement('input');f.type='file';f.hidden=true;f.className='drop73';f.accept='.json,application/json';T.appendChild(f)
 f.onchange=async()=>{
  const file=f.files[0];f.value='';if(!file)return
  try{
    if(file.size>2e6)throw Error()
    const raw=wire.batch(JSON.parse(await file.text()));if(!raw.length)return notify(t('No posts in that packet.','Pacote vazio.'))
    imports=raw;inbox();notify(t('Scout pack loaded','Pautas carregadas'))
  }catch{notify(t('Invalid scout packet','Arquivo de pautas inválido'))}
 }
 if(!o.project)placeDraft(current,o.desk?.choice??byRole()[0],false)
 else deck()
 loadWire()
}

const bgName=pt?['Legenda','Casamento','Mercado','Costa','Recibo','Carteiras','Compra','Queda','Bolsa','Tipo','Alerta','Preto','Creme','Plantão','Dupla']:['Caption','Wedding','Market','Coast','Receipt','Wallets','Shopping','Bounce','Bag','Type','Alert','Black','Cream','News','Split']
const all=[...Object.keys(A.stickers),...emojis.slice(0,3),...reacts.map((x,i)=>'react'+i),...Object.keys(A.office).map(k=>'office:'+k),...emojis.slice(3),...roles]
const labelFor=x=>x.startsWith('ct:')?A.stickers[x]:x.startsWith('office:')?A.office[x.slice(7)]?.[+pt]||x:x.startsWith('react')?reacts[Number(x.slice(5))]:x.startsWith('user-')?t('Your upload','Sua mídia'):x
const thumb=x=>emojis.includes(x)?'<span class="emoji">'+x+'</span>':'<img src="'+esc(library.get(x)?.src||'')+'" alt="">'
function tiles(vals){return vals.map(x=>'<button draggable="true" title="'+esc(labelFor(x))+'" class="'+(x.startsWith('office:')?'soff':'')+'" data-act="sticker:'+x+'">'+thumb(x)+'<span>'+esc(emojis.includes(x)?({'💀':t('Skull','Caveira'),'🤡':t('Clown','Palhaço'),'🗿':'Moai'}[x]||''):labelFor(x))+'</span></button>').join('')||'<p>'+t('No matches.','Nada por aqui.')+'</p>'}
function colors(val){return '<div class="scolors">'+S.colors.map(c=>'<button data-act="color:'+c+'" aria-label="'+c+'" style="background:'+c+'" class="'+(val===c?'sel':'')+'"></button>').join('')+'<input type="color" aria-label="Color" value="'+esc(val||color)+'" data-key="color"></div>'}
function controls(l){
 if(!l)return b('newText',t('+ Add text','+ Novo texto'),'green')
 if(l.locked)return b('lock',t('Unlock layer','Destravar camada'))
 const isT=textual(l)
 return (isT?'<textarea rows="2" id="sText" maxlength="280" aria-label="'+t('Text','Texto')+'" placeholder="'+t('Type text or emoji…','Digite texto ou emoji…')+'">'+esc(l.value)+'</textarea>':'')+
 range('size',t('Size','Tamanho'),l.size,12,l.kind==='text'?620:Math.max(l.size,1536))+
 (isT?row(b('newText',t('+ Text','+ Texto'),'green'),...S.fonts.map((f,i)=>opt('font:'+f,['Aa Bold','Sans','Mono','Italic','Impact'][i],l.font===f))):'')+
 (l.kind!=='image'?colors(l.color):'')+
 (isT?row(opt('outline',t('Outline','Contorno'),l.stroke),opt('box',t('Box','Caixa'),l.box),b('align',t('Align','Alinhar')),b('upper','aA')):'')+
 range('angle',t('Rotate','Ângulo'),l.angle,-180,180,'°')+range('opacity',t('Opacity','Opacidade'),100*(l.opacity??1),1,100,'%')+
 row(b('center',t('Center','Centrar')),b('fit',t('Fill','Preencher')),b('fx',t('Animate','Animar')),b('lock',t('Lock','Travar')))+
 b('tab:assets',t('＋ Stickers','＋ Figurinhas'))
}
function stickerList(q=''){
 const v=sub==='all'?all:sub.startsWith('ct')?ctgroups[+sub.slice(2)]:sub==='emoji'?emojis:sub==='office'?all.filter(x=>x.startsWith('office:')):sub==='recent'?recent:sub==='roles'?roles:all.filter(x=>x.startsWith('react'))
 return tiles(v.filter(x=>(x+' '+labelFor(x)+' '+(x==='💀'?'dead morte skull skulls caveira':'')).toLowerCase().includes(q.toLowerCase())))
}
function refreshUI(){
 const l=a(),show=tab==='object'?'layers':tab
 $$('.stabs button').forEach(el=>el.classList.toggle('chosen',el.dataset.act==='tab:'+show))
 let s=''
 if(tab==='assets'){
  s='<div class="sform"><input id="query" placeholder="'+t('Search stickers…','Buscar figurinhas…')+'" type="search">'+b('random',t('Shuffle','Surpresa'))+'</div>'+row(...['all','ct0','ct1','ct2','ct3','emoji','art','office','roles','recent'].map((k,i)=>opt('sub:'+k,(pt?['Tudo','Rostos','Balões','Moedas','Cenas','Emoji','Reações','Clássicos','Elenco','Recentes']:['All','Faces','Bubbles','Coins','Sets','Emoji','Reactions','Classics','Cast','Recent'])[i],sub===k)))+'<div class="sgrid results">'+stickerList()+'</div>'
 }else if(tab==='text'||tab==='object'){s=(l?.kind==='image'&&!l.locked&&heads.includes(l.value)?ctstrip():'')+controls(l)}
 else if(tab==='bases'){
  s='<div class="sline"><h3>'+t('Canvas','Tela')+'</h3>'+(!submit?b('ratio',state.ratio+' ⌄'):'')+'</div><div class="sgrid big">'+S.bgKeys.map((v,i)=>'<button data-act="bg:'+v+'" class="'+(state.bg===v?'sel':'')+'"><canvas data-thumb="'+v+'"></canvas>'+(bgName[i]||A.stickers['ct:'+v])+'</button>').join('')+'</div>'+row(b('myBg',t('Upload photo','Usar foto')),b('reset',t('Clear layers','Limpar camadas')))
 }else if(tab==='draw'){
  s=row(opt('tool:pen',t('Pen','Caneta'),tool==='pen'),opt('tool:rub',t('Erase stroke','Apagar traço'),tool==='rub'),b('undo',t('Undo','Desfazer')))+range('pen',t('Brush','Pincel'),pen,3,125)+colors(color)+'<div class="sgrid">'+S.marks.map((m,i)=>'<button data-act="mark:'+m+'"><canvas data-mark="'+m+'"></canvas>'+ (pt?['Círculo','Seta','Rekt','Laser','Gráfico','X','Gota','Coroa','Pixel','Alta','Queda','Censura'][i]:m)+'</button>').join('')+'</div>'
 }else if(tab==='media'){
  s='<h3>'+t('Camera roll','Galeria')+'</h3>'+row(b('upload',t('＋ Image or GIF','＋ Foto ou GIF'),'green'),b('myBg',t('Fill canvas','Preencher tela')))+'<p>'+t('Paste an image or drop a file. GIFs play on the canvas. Only use media you can remix.','Cole uma imagem ou solte um arquivo. Os GIFs rodam na tela. Use mídia que possa remixar.')+'</p><div class="sform"><input type="search" id="giphy" placeholder="'+t('Reaction to look up','Buscar reação')+'">'+b('search','GIPHY ↗')+'</div><p class="hint">'+t('Opens GIPHY in a new tab. No automatic import.','Abre o GIPHY em nova aba. Sem importação automática.')+'</p><hr><div class="sgrid">'+tiles(['wedding','coast','deal',...roles])+'</div>'
 }else if(tab==='layers'){
  s='<div class="sline"><h3>'+t('Layers','Camadas')+'</h3>'+b('newText',t('+ Text','+ Texto'))+'</div>'+
  (state.layers.map((x,i)=>'<div class="slayer '+(i===sel?'now':'')+'"><button class="name" data-act="sel:'+i+'">'+(i+1)+' · '+esc(layerName(x))+'</button>'+b('eye:'+i,x.hidden?t('Show','Ver'):t('Hide','Ocultar'))+b('pin:'+i,x.locked?t('Unlock','Soltar'):t('Lock','Fixar'))+'</div>').reverse().join('')||'<p>'+t('Add a layer from the tools above.','Adicione uma camada pelas ferramentas acima.')+'</p>')+
  (l?'<hr>'+controls(l):'')
 }else if(tab==='fx'){
  s='<h3>Deep Fry</h3>'+row(...['Clean','Crispy','Burnt','Nuclear'].map((f,i)=>opt('fry:'+i,f,state.fry===i)))+'<p>'+t('Motion applies to your selected layer. Export as GIF to keep it moving.','O movimento vale pra camada selecionada. Exporte como GIF pra manter a animação.')+'</p>'+
   (l&&!l.locked?row(...S.animation.map((k,i)=>opt('motion:'+k,(pt?['Parar','Pular','Pulso','Agitar','Girar']:['Still','Bounce','Pulse','Shake','Spin'])[i],(l.motion||'still')===k))):b('tab:layers',t('Select a layer','Selecione a camada')))+row(b('out','GIF →','green'))
 }else if(tab==='ai'){
  s='<div class="sline"><h3>'+esc(role)+'</h3>'+b('taste',t('Taste bank','Acervo'))+'</div>'+
   '<p>'+esc(voice.bio(role,L))+'</p><div class="sbuttons">'+roles.map(k=>'<button style="flex:none;width:64px;font:12px Body;color:'+(k===role?'#9dfac9':'inherit')+'" data-act="role:'+k+'"><img alt="" style="width:48px;height:48px;display:block;margin:auto auto 4px;border-radius:50%;border:2px solid '+(k===role?'#9dfac9':'transparent')+'" src="'+library.get(k).src+'">'+k+'</button>').join('')+'</div>'+
   row(...['dry','feral','retro'].map((v,i)=>opt('tone:'+v,(pt?['Seco','Caótico','Retrô']:['Dry','Feral','Retro'])[i],tone===v)),b('riff',t('Remix →','Remixar →'),'green'))+
   (!submit?'<label>'+t('Premise','Assunto')+'</label><input id="sTopic" type="text" maxlength="180" value="'+esc(topic)+'" placeholder="'+t('What happened?','O que rolou?')+'">':'')+
   '<label>'+t('Your line (optional)','Sua piada (opcional)')+'</label><textarea id="sCustom" rows="2" maxlength="128">'+esc(custom)+'</textarea><p class="hint">'+t('Offline studio riffs. Remix replaces the board. Undo restores it.','Variações locais. Remixar troca a tela. Desfazer restaura.')+'</p>'+row(b('like',t('Keep example','Guardar exemplo')),b('load',t('Import','Importar')))
 }
 pane.innerHTML=s;pane.scrollTop=0
 if(tab==='bases')$$('[data-thumb]').forEach(el=>makeBase(el,el.dataset.thumb,'square'))
 if(tab==='draw')$$('[data-mark]').forEach(el=>{el.width=el.height=128;S.paint(el.getContext('2d'),{kind:'mark',value:el.dataset.mark,color,x:64,y:64,size:104,angle:0})})
 tools();draw()
}
function loadImage(src){return new Promise((resolve,reject)=>{let i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Image'));i.src=src})}
const dataURL=f=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('File'));reader.readAsDataURL(f)})
async function register(k,data){
 if(!/^data:image\/(webp|png|jpeg|gif);base64,[a-z0-9+/=]+$/i.test(data)||data.length>14500000)throw Error('Media')
 const asset={data}
 if(data.startsWith('data:image/gif;')){
  const bytes=Uint8Array.from(atob(data.split(',')[1]),x=>x.charCodeAt(0));asset.frames=await MemeLoops.decode(new Blob([bytes],{type:'image/gif'}));asset.duration=asset.frames.reduce((n,f)=>n+f.ms,0);asset.img=asset.frames[0].image
 }else asset.img=await loadImage(data)
 if(asset.img.width*asset.img.height>4800000)throw Error('Size')
 media.set(k,asset);library.set(k,asset.img)
}
async function upload(f,fit){
 if(!f||!live)return
 try{
  if(f.size>10*1024*1024||!/^image\/(jpeg|webp|png|gif)$/.test(f.type)||media.size>=12)throw Error('Size')
  const id='user-'+Date.now()+'-'+Math.floor(Math.random()*1e5)
  let d=await dataURL(f)
  if(f.type!=='image/gif'){
   const image=await loadImage(d),scale=Math.min(1,1800/Math.max(image.width,image.height)),c=canvas()
   c.width=Math.max(1,Math.round(image.width*scale));c.height=Math.max(1,Math.round(image.height*scale));c.getContext('2d').drawImage(image,0,0,c.width,c.height)
   d=c.toDataURL('image/webp',.91)
  }else if([...media.values()].filter(x=>x.frames).length>=3)throw Error('GIF')
  await register(id,d);const im=library.get(id)
  if(!live)return
  add({kind:'image',value:id,size:fit?Math.min(3300,Math.max(1080,height()*im.width/im.height)):Math.min(820,height()*.8*im.width/im.height)})
  if(fit&&sel>0){state.layers.unshift(state.layers.pop());sel=0;changed();refreshUI()}
 }catch{notify(t('Use a smaller PNG, JPG, WebP or GIF (10 MB max).','Escolha PNG, JPG, WebP ou GIF menor (até 10 MB).'))}
}
function asExample(){
 const scene={bg:state.bg,layers:state.layers.filter(v=>!v.hidden).map(x=>Object.fromEntries(Object.entries(x).filter(([k,v])=>['kind','value','x','y','angle','size','color','font','stroke','box'].includes(k)&&v!==null&&v!=='')))}
 if(state.ratio!=='square'||state.fry||state.layers.some(x=>x.flip||x.motion&&x.motion!=='still'||x.opacity!=null&&x.opacity!==1))throw Error('Scene')
 return {role,lang:L,tone,scene:voice.check(scene)}
}
function keep(){
 try{const e=asExample();bank=[e,...bank.filter(x=>JSON.stringify(x)!==JSON.stringify(e))].slice(0,8);o.write('ms70-bank',bank);notify(t('Example saved in Taste bank','Exemplo salvo no acervo'))}
 catch{notify(t('For a taste example use a square Resident remix. Use Project for freeform work.','Use um remix quadrado de Residente. Pra criações livres, salve o projeto.'))}
}
function taste(){
 pop(title(t('Taste bank','Acervo'))+'<p>'+t('Keep up to eight examples you would send to a Resident. Share a pack, review someone else’s, then keep what you like. No training happens in the browser.','Guarde até oito exemplos para orientar o Residente. Troque pacotes, analise e escolha o que vale guardar. Sem treinamento no navegador.')+'</p>'+
 row(b('like',t('Keep this','Guardar este')),b('load',t('Import','Importar')),bank.length?b('shareTaste',t('Export','Exportar'),'green'):'')+
 bank.map((e,i)=>'<div class="slayer"><button class="name" data-act="example:'+i+'">'+esc(e.role)+' · '+esc(e.scene.layers.find(l=>l.kind==='text')?.value||e.tone)+'</button>'+b('forget:'+i,'×','ico')+'</div>').join(''))
}
function takeScene(scene){
 const s=cp(voice.check(scene));alter(()=>{state={...blank(),...s};sel=state.layers.length-1;rebase()})
}
async function importDoc(d){
 if(Array.isArray(d)){
  if(!d.length||d.length>8||!d.every(x=>roles.includes(x.role)&&['en','pt'].includes(x.lang)&&['dry','feral','retro'].includes(x.tone)&&voice.check(x.scene)))throw Error('Pack')
  picked=d;pop(title(t('Review pack','Revisar pacote'))+'<p>'+t('Open one example at a time. Keep it only after checking the artwork.','Abra um exemplo por vez. Guarde só depois de avaliar a arte.')+'</p>'+d.map((e,i)=>'<div class="slayer"><button class="name" data-act="review:'+i+'">'+esc(e.role+' · '+e.lang+' · '+e.tone+' / '+(e.scene.layers.find(l=>l.kind==='text')?.value||''))+'</button></div>').join(''));return
 }
 if(!d.version){takeScene(d);tab='layers';refreshUI();return}
 if(d.version!=='meme-surgery/70'||!d.files||Object.keys(d.files).length>12||submit&&d.scene.ratio!=='square')throw Error('Project')
 const files=Object.entries(d.files);if(files.filter(([,src])=>src.startsWith('data:image/gif;')).length>3)throw Error('GIF')
 for(const [k,v] of files){if(!/^user-[0-9-]{1,60}$/.test(k))throw Error('key');await register(k,v)}
 S.check(d.scene,library)
 alter(()=>{state=cp(d.scene);sel=state.layers.length-1;tab='layers';if(!submit){src=String(d.source||'').slice(0,400);topic=String(d.topic||'').slice(0,180)}
 if(roles.includes(d.role))role=d.role;if(['dry','retro','feral'].includes(d.tone))tone=d.tone;rebase()})
}


let fitUpload=false,snapshot=null,snapshotURL=null,alias=o.alias||''
function still(){const c=canvas();c.width=1080;c.height=height();render(c.getContext('2d'),tick);return c}
function caption(){return [...state.layers.filter(x=>!x.hidden&&textual(x)).map(x=>x.value).join(' ').trim()].slice(0,130).join('')}
function snap(){
 snapshot=still();snapshotURL=snapshot.toDataURL('image/jpeg',.91)
 return '<img src="'+snapshotURL+'" alt="'+t('Print preview','Prévia')+'">'
}
function out(){
 pop(title(t('Take it with you','Leve seu meme'))+snap()+
 row(b('png','PNG ↓','green'),b('gif','GIF ↓'),b('share',t('Share','Compartilhar')),b('project',t('Project ↓','Projeto ↓')))+
 '<p class="hint">'+t('PNG captures this frame. GIF loops 2.4 seconds. Project keeps editable layers.','PNG captura o instante. GIF repete 2,4 s. Projeto mantém as camadas.')+'</p><hr>'+
 '<label>'+t('Original X post','Post original no X')+'<input id="sSource" type="url" maxlength="400" placeholder="https://x.com/…/status/…" value="'+esc(src)+'"></label>'+
 (wire.places.includes(state.bg)||state.layers.some(l=>l.kind==='image'&&l.value.startsWith('ct:'))?'<p>'+t('Archive artwork · Check rights before public use.','Arte de acervo · Confira os direitos antes de publicar.')+'</p>':'')+row(b('original',t('Open to quote ↗','Abrir pra citar ↗')),b('award','CT Awards →'))+
 '<p>'+t('Save your image, open the post and attach it to your quote. Nominate it after publishing.','Salve a imagem, abra o post e anexe a arte ao quote. Indique depois de publicar.')+'</p><hr>'+b('club',t('Project in Club 0852 →','Projetar no Club 0852 →'),'on'))
}
function json(obj,n){save(JSON.stringify(obj),n+'.json','application/json')}
const invalid=()=>notify(t('Couldn’t open that file. Try a square project for battles.','Falha ao abrir o arquivo. Na batalha, use um projeto quadrado.'))
async function send(){
 const name=($('#sAlias').value.trim()||o.guest).trim().slice(0,22)
 const x=snapshotURL,img=await loadImage(x),line=caption()
 if(!live)return
 done();submit({alias:name,en:line,pt:line,style:'studio',strokes:[],print70:x},bundle(),img)
}
function done(){
 live=false;stash();res.disconnect();cancelAnimationFrame(raf);pts.clear();document.removeEventListener('keydown',keyboard);document.removeEventListener('paste',paste)
}
function changeRatio(v){
 if(!Object.hasOwn(S.modes,v)||submit)return
 closePop();alter(()=>{const h=height();state.ratio=v;for(const l of state.layers)l.y*=height()/h;rebase()})
}
function sticker(v,drop={}){
 if(ctgroups[3].includes(v)){alter(()=>{state.bg=v.slice(3);rebase()});return}
 const emoji=emojis.includes(v)
 if(!emoji&&!library.has(v))return
 recent=[v,...recent.filter(x=>x!==v)].slice(0,16);o.write(recentKey,recent)
 const im=library.get(v)
 add({kind:emoji?'emoji':'image',value:v,size:emoji?305:Math.min(v.startsWith('office:')?625:475,.82*height()*im.width/im.height),angle:0,...drop})
}
function setColor(v){if(tab==='draw'){color=v;refreshUI()}else if(a()&&!a().locked)alter(()=>a().color=v)}
function touch(x){if(typing!==x){savePoint();typing=x}}
T.addEventListener('focusout',()=>typing=null)
T.addEventListener('change',e=>{if(e.target.dataset.key)typing=null})
T.addEventListener('input',ev=>{
 const el=ev.target,k=el.dataset.key,v=el.value,l=a()
 if(el.id==='query')$('.results').innerHTML=stickerList(v)
 if(el.id==='sSource'){src=v.trim();changed()}
 if(el.id==='sTopic'){topic=v;changed()}
 if(el.id==='sCustom')custom=v
 if(el.id==='sText'&&textual(l)&&!l.locked){touch(el);l.value=v;changed()}
 if(!k)return
 if(el.type==='range')el.nextElementSibling.value=v+({angle:'°',opacity:'%'}[k]||'')
 if(k==='pen')pen=+v
 else if(k==='color'&&tab==='draw')color=v
 else if(l&&!l.locked&&['angle','size','opacity','color'].includes(k)){touch(el);l[k]=k==='color'?v:k==='opacity'?+v/100:+v;changed()}
})
$('.supload').onchange=e=>{const f=e.target.files[0];e.target.value='';upload(f,fitUpload)}
$('.sload').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>33554432)throw Error('Size');const d=JSON.parse(await f.text());closePop();await importDoc(d)}catch{invalid()}}
function paste(e){
 if(!live||T.inert||$('.smodal'))return
 const f=[...(e.clipboardData?.files||[])].find(k=>k.type.startsWith('image/'));if(f){e.preventDefault();upload(f,false)}
}
T.ondragover=e=>e.preventDefault()
T.ondragstart=e=>{
 const button=e.target.closest('[data-act^="sticker:"]')
 if(!button||!e.dataTransfer)return
 e.dataTransfer.setData('application/x-trench-sticker',button.dataset.act.slice(8));e.dataTransfer.effectAllowed='copy'
}
T.ondrop=e=>{
 e.preventDefault();if($('.smodal'))return
 const v=e.dataTransfer.getData('application/x-trench-sticker')
 if(v&&all.includes(v)){const [x,y]=coord(e);if(x>=0&&x<=1080&&y>=0&&y<=height())sticker(v,{x,y});return}
 if(e.dataTransfer.files[0])upload(e.dataTransfer.files[0],false)
}
function keyboard(e){
 if(!live||T.nextElementSibling?.classList.contains('room70')||exporting)return
 if(e.key==='Escape'){if($('.smodal'))closePop();else if($('.g70').classList.contains('pure'))$('.stools [data-act=full]').click();else if(a()){sel=-1;goTab('assets')}return}
 if(e.target.matches('input,textarea,select')||$('.smodal'))return
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();if(e.shiftKey)historyStep(redo,hist);else historyStep(hist,redo)}
 const l=a();if(!l||l.locked)return
 if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();$('[data-act=remove]')?.click()}
 if(e.key.startsWith('Arrow')){e.preventDefault();let n=e.shiftKey?30:4;alter(()=>{l.x+=n*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));l.y+=n*((e.key==='ArrowDown')-(e.key==='ArrowUp'));fitLayer(l)})}
}
document.addEventListener('keydown',keyboard);document.addEventListener('paste',paste)
function chooseExample(e){
 if(!e)return;closePop();role=e.role;tone=e.tone;takeScene(e.scene);goTab('ai')
}
T.onclick=async ev=>{
 const el=ev.target.closest('[data-act]');if(!el||exporting||!live||el.disabled)return
 let [key,...parts]=el.dataset.act.split(':'),v=parts.join(':'),l=a(),layers=state.layers
 typing=null
 try{
 switch(key){
 case 'inbox':inbox();loadWire();break
 case 'draft73':placeDraft(current,+v);break
 case 'swap':faceSwap(v);break
 case 'look73':look73();break
 case 'storeLook':{
  const who=current.takes[choice].role
  try{
   const p=wire.pattern(state,library)
   if(!o.write('ms73-'+who,p))throw Error('storage')
   looks[who]=p;deck();closePop();notify(t('New posts will use your look','As próximas pautas vão usar o seu visual'))
  }catch{notify(t('Try two captions and studio stickers on a square.','Use duas legendas e figuras do acervo num quadrado.'))}break
 }
 case 'clearLook':{const who=current.takes[choice].role;delete looks[who];o.write('ms73-'+who,null);closePop();placeDraft(current,choice);break}
 case 'pref73':togglePreference();break
 case 'add73':$('.drop73').click();break
 case 'make73':{
   const url=$('#customLink').value.trim(),body=$('#custom73').value.trim()
   if(!body||url&&!wire.source(url))return notify(t('Enter text and optionally a valid X link.','Inclua um texto e, se quiser, um link válido.'))
   const c=wire.quick(url,body);imports=[c,...imports].slice(0,100);closePop();placeDraft(c);break
 }
 case 'pick73':closePop();placeDraft(plays[+v]);$('.inbox73').classList.remove('fresh73');break
 case 'lang73':{const same=topic===current[L]&&src===current.url&&JSON.stringify(state)===JSON.stringify(wire.dress(looks[current.takes[choice].role],current.takes[choice],L)),p=bundle();done();o.desk.reopen(same?null:p,current,choice);break}
 case 'room73':openResonance73(still().toDataURL('image/jpeg',.92),role+' · '+t('Studio edit','Corte do estúdio'),src,false);break
 case 'awards73':award(still().toDataURL('image/jpeg',.9),src);break
 case 'empty73':alter(()=>{state={...blank(),bg:'cream'};sel=-1;tab='assets';rebase()});break
 case 'exit':done();exit();break
 case 'undo':historyStep(hist,redo);break
 case 'redo':historyStep(redo,hist);break
 case 'close':closePop();break
 case 'file':
  pop(title(t('Projects','Projetos'))+row(b('project',t('Save project ↓','Salvar projeto ↓'),'green'),b('load',t('Open file','Abrir arquivo')))+(!submit?'<p>'+t('The last quote draft on this device saves automatically.','O último rascunho do aparelho é salvo automaticamente.')+'</p>'+b('restore',t('Restore last draft','Recuperar rascunho')):'')+'<hr>'+row(b('taste',t('Taste bank','Acervo')),b('club','Club 0852 →')));break
 case 'load':$('.sload').click();break
 case 'restore':{const d=await stashDB('last-'+draftKey);if(!d?.version)return notify(t('No draft on this device','Nenhum rascunho'));closePop();await importDoc(d);break}
 case 'project':json(bundle(),'Meme-Surgery-Project');break
 case 'out':out();break
 case 'png':snapshot.toBlob(blob=>save(blob,'Meme.png'));break
 case 'share':{
  const c=snapshot,f=new File([await new Promise(ok=>c.toBlob(ok))],'Meme.png',{type:'image/png'})
  if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError')save(f,'Meme.png')}}else save(f,'Meme.png')
  break
 }
 case 'gif':{
  exporting=true
  try{
   const blob=await MemeLoops.encode(480,Math.round(height()*480/1080),24,100,(ctx,i)=>render(ctx,i/10),p=>{el.textContent=Math.round(p*100)+'%'})
   save(blob,'Surgery.gif')
  }catch{notify(t('GIF export failed. Try PNG.','Falha no GIF. Tente PNG.'))}finally{el.textContent='GIF ↓';exporting=false}
  break
 }
 case 'original':if(/^https:\/\/(?:(?:www|mobile)\.)?(?:x|twitter)\.com\/(?:[a-z0-9_]{1,15}|i\/web)\/status\/[1-9][0-9]{0,19}\/?(?:[?#]\S*)?$/i.test(src))window.open(src,'_blank','noopener,noreferrer');else{$('#sSource').focus();notify(t('Paste the original post link first.','Cole o link do post original.'))}break
 case 'award':award(snapshotURL,src);break
 case 'club':o.club(still().toDataURL('image/jpeg',.92),role);break
 case 'submit':{
  if(!layers.some(x=>!x.hidden&&x.value.trim()))return notify(t('Add a punchline, sticker or stroke first.','Adicione uma frase, figura ou traço.'))
  pop(title(t('Ready for the vote?','Pronto pra votar?'))+snap()+'<label>'+t('Name after reveal','Apelido depois do voto')+'<input id="sAlias" type="text" maxlength="22" value="'+esc(alias)+'" placeholder="'+esc(o.guest)+'"></label><p>'+t('The blind ballot uses this still frame.','O voto às cegas usa este quadro parado.')+'</p>'+b('confirm',t('Enter battle →','Competir →'),'green'));break
 }
 case 'confirm':el.disabled=true;await send();break
 case 'tab':
  if(v==='text'){if(!textual(l)||l.locked)newText();else{goTab('text');$('#sText')?.focus()}}
  else goTab(v);break
 case 'props':goTab(textual(l)?'text':'object');$('#sText')?.focus();break
 case 'lock':if(l)alter(()=>l.locked=!l.locked);break
 case 'duplicate':if(l){const copy=cp(l);copy.x+=29;copy.y+=38;fitLayer(copy);add(copy)}break
 case 'flip':alter(()=>l.flip=!l.flip);break
 case 'up':case 'down':{
  const dest=cl(sel+(key==='up'?1:-1),0,layers.length-1)
  if(dest!==sel)alter(()=>{layers.splice(sel,1);layers.splice(dest,0,l);sel=dest});break
 }
 case 'remove':if(l&&!l.locked)alter(()=>{layers.splice(sel,1);sel=-1;tab='assets'});break
 case 'play':playing=!playing;tools();break
 case 'full':$('.g70').classList.toggle('pure');tools();draw();break
 case 'ratio':pop(title(t('Canvas format','Formato'))+row(...Object.keys(S.modes).map((k,i)=>opt('setRatio:'+k,['1:1','9:16','4:5','16:9'][i],k===state.ratio))));break
 case 'setRatio':changeRatio(v);break
 case 'newText':newText();break
 case 'font':alter(()=>{l.font=v;l.kind='text'});break
 case 'color':setColor(v);break
 case 'outline':case 'box':alter(()=>{const k=key==='box'?'box':'stroke';l[k]=l[k]?null:l.color==='#101412'?'#fff4df':'#101412'});break
 case 'align':alter(()=>l.align=({left:'center',center:'right',right:'left'})[l.align||'center']);break
 case 'upper':alter(()=>l.value=(l.value.toUpperCase()===l.value?l.value.toLowerCase():l.value.toUpperCase()).slice(0,280));break
 case 'center':alter(()=>{l.x=540;l.y=height()/2});break
 case 'fit':alter(()=>{const r=boxes[sel];if(!r)return;l.size*=textual(l)?1000/r.w:Math.max(1080/r.w,height()/r.h);l.x=540;l.y=height()/2;fitLayer(l)});break
 case 'fx':goTab('fx');break
 case 'motion':alter(()=>l.motion=v);break
 case 'fry':alter(()=>state.fry=+v);break
 case 'sub':sub=v;refreshUI();break
 case 'random':sticker(all[Math.floor(Math.random()*all.length)]);break
 case 'sticker':sticker(v);break
 case 'mark':add({kind:'mark',value:v,color,size:490});break
 case 'tool':tool=v;refreshUI();break
 case 'upload':case 'myBg':fitUpload=key==='myBg';$('.supload').click();break
 case 'sel':sel=+v;goTab('object');break
 case 'pin':alter(()=>layers[+v].locked=!layers[+v].locked);break
 case 'eye':alter(()=>layers[+v].hidden=!layers[+v].hidden);break
 case 'reset':alter(()=>{state.layers=[];sel=-1});break
 case 'bg':alter(()=>{state.bg=v;rebase()});break
 case 'search':window.open('https://giphy.com/search/'+encodeURIComponent($('#giphy').value.trim()||'reaction'),'_blank','noopener,noreferrer');break
 case 'role':role=v;take=0;refreshUI();break
 case 'tone':tone=v;take=0;refreshUI();break
 case 'riff':takeScene(voice.make({role,lang:L,topic:topic.trim()||o.topic,custom,tone,take:take++}));break
 case 'taste':taste();break
 case 'like':keep();break
 case 'example':chooseExample(bank[+v]);break
 case 'review':chooseExample(picked[+v]);break
 case 'forget':bank.splice(+v,1);o.write('ms70-bank',bank);taste();break
 case 'shareTaste':json(bank,'Resident-examples');break
 }
 }catch(e){console.warn(e);invalid()}
}
try{recent=o.read(recentKey,[]).filter(x=>all.includes(x));bank=o.read('ms70-bank',[]).filter(e=>roles.includes(e.role)&&voice.check(e.scene))}catch{bank=[];recent=[]}
state.bg=submit?(o.topic==='deal'?'deal':o.topic==='wedding'?'wedding':'coast'):'bill'
if(!submit)state.layers.push({kind:'emoji',value:'💀💀💀',x:540,y:416,angle:-2,size:198})
rebase();refreshUI();raf=requestAnimationFrame(frame)
if(o.desk)startDesk()
if(o.project)importDoc(o.project).catch(invalid)
}
