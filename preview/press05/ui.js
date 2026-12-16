const $=q=>document.querySelector(q),all=q=>document.querySelectorAll(q)
let id=6,mode='pair',list=land.rows.map(t=>t.id),urls=[]
const drafts=new Map()
const url=(data,type='image/svg+xml')=>{const u=URL.createObjectURL(new Blob([data],{type}));urls.push(u);return u}
const title=x=>x[0].toUpperCase()+x.slice(1)
const num=n=>'#'+String(n).padStart(4,'0')
const link=(u,f,label)=>'<a download="'+f+'" href="'+u+'">'+label+'</a>'
const fig=(u,name,sub,f)=>'<figure><img alt="'+name+'" src="'+u+'"><figcaption>'+name+'<br><small>'+sub+'</small></figcaption>'+link(u,f,'Save SVG')+'</figure>'
const table=o=>'<dl>'+Object.entries(o).map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl>'
function stop(){for(const a of all("audio"))a.pause();urls.forEach(x=>URL.revokeObjectURL(x));urls=[]}
function paint(){
 stop()
 history.replaceState(null,'','#'+mode+'/'+id)
 const {g,t,e,market}=record(id),a=archive[id],n=g.name||title(g.kin)+' '+title(g.craft),i=list.indexOf(id)
 const resident=()=>fig(url(people.render(id)),n,[g.kin,g.craft,g.garment,g.mask].join(' · '),'Resident-'+id+'.svg')
 const trench=()=>fig(url(land.render(id)),t.form,[t.stone,t.pigment,t.study].join(' · '),'Trench-'+id+'.svg')
 $('h1').textContent=num(id)+'　'+n
 $('#number').value=id
 $('#count').textContent=(i+1)+' / '+list.length+'　·　'+num(id)
 for(const x of all('[data-mode]'))x.setAttribute('aria-pressed',x.dataset.mode===mode)
 for(const x of all('[data-id]'))x.setAttribute('aria-pressed',Number(x.dataset.id)===id)
 let html='',note=''
 if(mode==='pair'){
  html=resident()+trench()
  note='Resident and home study · Select either image to enlarge it.'
 }else if(mode==='field'){
  const p=plan(id)
  html=trench()+fig(url(p.svg),'Measured cut',p.size+' B STP1 · '+p.points+' route points · '+p.rooms+' rooms · '+p.slots+' slots','Plan-'+id+'.svg')
  html+=fig(url(Field.planSvg(e)),'Field catalogue',e.evidence.site+' · '+e.form,'Field-'+id+'.svg')+resident()
  note='Field · Compare the illustrated surface, measured cut and original catalogue plan.'
 }else if(mode==='strata'){
  const data={status:'unsigned-fit-only',ticket:id,source:market.site,fitting:market.fitting,trench:t,resident:g,recipeSha256:keys[id],archive:a?Object.values(a).map(x=>x.manifest):null}
  html='<figure><img alt="Resident" src="'+url(people.render(id))+'"></figure><aside><h2>Study record</h2>'+table({Form:t.form,Stone:t.stone,Pigment:t.pigment,Kin:g.kin,Craft:g.craft,Garment:g.garment,Collar:g.collar,Mask:g.mask,Headgear:g.headgear||'None',Colourway:g.colourway})+'<small>STP1 · SHA-256</small><code>'+keys[id]+'</code>'+link(url(JSON.stringify(data,null,2),'application/json'),'Study-'+id+'.json','Save study record')+'</aside>'
  html+=trench()+fig(url(market.reliefSvg),'Strata relief',market.fitting+' · '+market.site,'Relief-'+id+'.svg')
  note='Strata · Catalogue parcel with a test Resident. No custody or listing is implied.'
 }else if(mode==='cut'){
  html='<canvas width="1080" height="1080" aria-label="Draft print"></canvas><aside><h2>Meme Surgery</h2>'+table({Craft:g.craft,Tool:g.tool,Home:t.form})+'<label>Caption<input id="caption" maxlength="42" placeholder="Write a line"></label><label>Deep fry<select id="level">'+Fry.DEEP_FRY_PRESETS.map(x=>'<option value="'+x.level+'">'+x.label+'</option>').join('')+'</select></label><div class="rail"><a id="png" download="Print-'+id+'.png">Save print</a><a id="save" download="Scene-'+id+'.json">Save scene</a></div><p>Drafts stay in this tab until refresh. Export the scene to keep the layers.</p></aside>'
  note='Private two-layer composition · Cut Room effects · No round submissions.'
 }else if(a){
  note='Original archive plates and their stereo XY traces · 1.024 seconds each. Start at low volume. Playback loops.'
  for(const kind of ['resident','trench']){
   const x=a[kind],m=x.manifest,u=url(bytes(x.wav),'audio/wav')
   html+='<figure><img alt="'+kind+' archive plate" src="'+url(bytes(x.svg))+'"><figcaption>'+title(kind)+' · '+m.studyKey+'</figcaption><div class="scope">'+scope(x.xy)+'<audio loop controls preload="metadata" src="'+u+'"></audio></div>'+link(u,m.studyKey+'.wav','Save WAV')+'<details><summary>Original file hashes</summary>Plate<code>'+m.artSha256+'</code>Recording<code>'+m.wavSha256+'</code></details></figure>'
  }
 }else{
  note='No verified audio is attached to this ticket. Select a founder above to hear an original recording.'
  html=resident()+trench()
 }
 $('#notice').textContent=note
 $('article').innerHTML=html
 if(mode==='cut')editor()
 for(const img of all('figure img'))img.onclick=()=>{$('dialog img').src=img.src;$('dialog').showModal()}
 for(const el of all('audio')){el.volume=.12;el.onplay=()=>{for(const other of all('audio'))if(other!==el)other.pause()}}
}
function reset(){for(const k of ['kin','form','garment'])$('#'+k).value='';list=land.rows.map(t=>t.id)}
function jump(n){reset();id=n;paint()}
for(const x of all('[data-mode]'))x.onclick=()=>{mode=x.dataset.mode;paint()}
for(const x of all('[data-id]'))x.onclick=()=>jump(Number(x.dataset.id))
for(const [k,rows] of [['kin',people.rows],['form',land.rows],['garment',people.rows]]){
 const el=$('#'+k)
 for(const v of [...new Set(rows.map(x=>x[k]))].sort())el.add(new Option(title(v),v))
 el.onchange=()=>{
  list=land.rows.filter(t=>(!$('#form').value||t.form===$('#form').value)&&(!$('#garment').value||people.rows[t.id-1].garment===$('#garment').value)&&(!$('#kin').value||people.rows[t.id-1].kin===$('#kin').value)).map(t=>t.id)
  if(!list.length){reset();paint();$('#notice').textContent='No matches. Filters reset.';return}
  if(!list.includes(id))id=list[0]
  paint()
 }
}
$('form').onsubmit=e=>{e.preventDefault();jump(Number($('#number').value))}
$('#clear').onclick=()=>jump(id)
$('dialog').onclick=()=>$('dialog').close()
for(const [s,d] of [['#prev',-1],['#next',1]])$(s).onclick=()=>{id=list[(list.indexOf(id)+d+list.length)%list.length];paint()}
async function drawScene(d){
 const canvas=$('canvas'),ticket=id
 const current=++revision
 const doc=scene(ticket,d.caption,d.level)
 const images=await Promise.all(doc.nodes.slice(0,2).map(async node=>{
  const im=new Image();im.src=node.assetUrl;await im.decode();return im
 }))
 if(current!==revision||!canvas.isConnected)return
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 doc.nodes.slice(0,2).forEach((node,i)=>ctx.drawImage(images[i],node.x-node.width/2,node.y-node.height/2,node.width,node.height))
 const text=doc.nodes[2]
 ctx.font='900 60px Impact, sans-serif';ctx.textBaseline='top'
 ctx.textAlign="center";ctx.lineWidth=9;ctx.strokeStyle='#171621';ctx.fillStyle=text.fill
 ctx.strokeText(text.text,text.x,text.y-20,720);ctx.fillText(text.text,text.x,text.y-20,720)
 if(d.level)ctx.drawImage(Fry.deepFryCanvas(canvas,d.level),0,0)
 $('#png').href=canvas.toDataURL('image/png')
 if(d.url)URL.revokeObjectURL(d.url)
 d.url=URL.createObjectURL(new Blob([JSON.stringify(doc)],{type:'application/json'}))
 $('#save').href=d.url
}
let revision=0
function editor(){
 const d=drafts.get(id)||{caption:'',level:0}
 drafts.set(id,d)
 $('#caption').value=d.caption;$('#level').value=d.level
 function update(){
  d.caption=$('#caption').value;d.level=+$('#level').value
  for(const x of ['#save','#png'])$(x).removeAttribute('href')
  drawScene(d).catch(()=>{if(mode==='cut')$('#notice').textContent='Image export failed. Retry with another ticket.'})
 }
 $('#caption').oninput=update;$('#level').onchange=update;update()
}

const target=location.hash.match(/^#(pair|field|strata|cut|audio)\/(\d{1,4})$/)
if(target&&+target[2]>=1&&+target[2]<=4000){mode=target[1];id=+target[2]}
paint()
