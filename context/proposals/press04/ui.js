const $=q=>document.querySelector(q),all=q=>document.querySelectorAll(q)
let id=6,mode='pair',list=land.rows.map(t=>t.id),urls=[]
const drafts=new Map()
const url=(data,type='image/svg+xml')=>{const u=URL.createObjectURL(new Blob([data],{type}));urls.push(u);return u}
const title=x=>x[0].toUpperCase()+x.slice(1)
const num=n=>'#'+String(n).padStart(4,'0')
const link=(u,f,label)=>'<a download="'+f+'" href="'+u+'">'+label+'</a>'
const fig=(u,name,sub,f)=>'<figure><img alt="'+name+'" src="'+u+'"><figcaption>'+name+'<br><small>'+sub+'</small></figcaption>'+link(u,f,'Save SVG')+'</figure>'
const table=o=>'<dl>'+Object.entries(o).map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl>'
function stop(){for(const a of all('audio'))a.pause();urls.forEach(x=>URL.revokeObjectURL(x));urls=[]}
function paint(){
 stop()
 const {g,t,a}=pair(id),n=g.name||title(g.kin)+' '+title(g.craft),i=list.indexOf(id)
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
  note='Field preview · The overhead plan reads the compact parcel recipe. The surface adds scenery and lighting.'
 }else if(mode==='strata'){
  const data={status:'unsigned-fit-only',ticket:id,trench:t,resident:g,recipeSha256:keys[id],archive:a?Object.values(a).map(x=>x.manifest):null}
  html='<figure><img alt="Resident" src="'+url(people.render(id))+'"></figure><aside><h2>Study record</h2>'+table({Form:t.form,Stone:t.stone,Pigment:t.pigment,Kin:g.kin,Craft:g.craft,Garment:g.garment,Collar:g.collar,Mask:g.mask,Headgear:g.headgear||'None',Colourway:g.colourway})+'<small>STP1 · SHA-256</small><code>'+keys[id]+'</code>'+link(url(JSON.stringify(data,null,2),'application/json'),'Study-'+id+'.json','Save study record')+'</aside>'
  note='Strata preview · Local catalogue data only. No wallet, ownership or listing checks.'
 }else if(mode==='cut'){
  html=resident()+'<aside><h2>Round notebook</h2>'+table({Craft:g.craft,Tool:g.tool,Home:t.form})+'<label>Scene<textarea id="setup" rows="3" maxlength="240"></textarea></label><label>Resident response<textarea id="reply" rows="3" maxlength="240"></textarea></label><a id="save" download="Draft-'+id+'.json">Save draft</a><p>Drafts stay in this tab until you close or refresh it. Save a copy to keep one.</p></aside>'
  note='Meme Surgery · Private writing exercise. No submission, scoring or changes to birth art.'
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
 if(mode==='cut'){
  const d=drafts.get(id)||{setup:'',reply:''}
  let old
  function save(){
   if(old){URL.revokeObjectURL(old);urls.pop()}
   drafts.set(id,d)
   old=URL.createObjectURL(new Blob([JSON.stringify({ticket:id,craft:g.craft,tool:g.tool,canSubmit:false,...d},null,2)],{type:'application/json'}))
   urls.push(old);$("#save").href=old
  }
  for(const key of ['setup','reply']){const el=$('#'+key);el.value=d[key];el.oninput=()=>{d[key]=el.value;save()}}
  save()
 }
 for(const img of all('figure img'))img.onclick=()=>{$('dialog img').src=img.src;$('dialog').showModal()}
 for(const el of all('audio')){el.volume=.12;el.onplay=()=>{for(const other of all('audio'))if(other!==el)other.pause()}}
}
function reset(){for(const k of ['kin','form'])$('#'+k).value='';list=land.rows.map(t=>t.id)}
function jump(n){reset();id=n;paint()}
for(const x of all('[data-mode]'))x.onclick=()=>{mode=x.dataset.mode;paint()}
for(const x of all('[data-id]'))x.onclick=()=>jump(Number(x.dataset.id))
for(const [k,rows] of [['kin',people.rows],['form',land.rows]]){
 const el=$('#'+k)
 for(const v of [...new Set(rows.map(x=>x[k]))].sort())el.add(new Option(title(v),v))
 el.onchange=()=>{
  list=land.rows.filter(t=>(!$('#form').value||t.form===$('#form').value)&&(!$('#kin').value||people.rows[t.id-1].kin===$('#kin').value)).map(t=>t.id)
  if(!list.length){reset();paint();$('#notice').textContent='No matches. Filters reset.';return}
  if(!list.includes(id))id=list[0]
  paint()
 }
}
$('form').onsubmit=e=>{e.preventDefault();jump(Number($('#number').value))}
$('#clear').onclick=()=>jump(id)
$('dialog').onclick=()=>$('dialog').close()
for(const [s,d] of [['#prev',-1],['#next',1]])$(s).onclick=()=>{id=list[(list.indexOf(id)+d+list.length)%list.length];paint()}
paint()
