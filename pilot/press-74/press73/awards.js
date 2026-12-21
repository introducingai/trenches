/* CT Awards · Local retrospective. No social APIs, payouts or identity claims. */
;(()=>{
'use strict'
const schema='ct-awards/nomination/1'
const quotationSchema='trenches/quotation/1'
function post(raw){
 const url=String(raw||'').trim()
 const m=/^https:\/\/(?:(?:www|mobile)\.)?(?:x|twitter)\.com\/(?:([a-z0-9_]{1,15})\/status|i\/web\/status)\/([1-9][0-9]{0,19})\/?(?:[?#][^\s]*)?$/i.exec(url)
 if(!m)throw Error('url')
 return 'https://x.com/'+(m[1]||'i')+'/status/'+m[2]
}
const postId=url=>post(url).split('/').pop()
function nomination({source,quote,credit,image},existing=[]){
 source=post(source);quote=post(quote)
 const id=postId(quote)
 if(id===postId(source))throw Error('same')
 if(existing.some(x=>x.id===id))throw Error('duplicate')
 if(typeof credit!=='string'||!credit.trim()||credit.length>64||/[\p{Cc}\p{Bidi_Control}]/u.test(credit))throw Error('credit')
 if(typeof image!=='string'||image.length>12000000||!/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(image))throw Error('img')
 return {id,source,quote,credit:credit.trim(),image,reviewed:false,views:null,reviewedAt:null}
}
function review(row,value,now=new Date()){
 const input=String(value??'').trim()
 if(input!==''&&(!/^\d+$/.test(input)||!Number.isSafeInteger(Number(input))))throw Error('count')
 const {evidence,...local}=row
 return {...local,reviewed:true,views:input===''?null:Number(input),reviewedAt:now.toISOString()}
}
// An editable file can support a review. It cannot substitute for a judge's
// inspection of the original post, quote, artwork and credit.
function quoteReport(row,packet){
 const p=packet?.post
 if(packet?.schema!==quotationSchema||!['file','x'].includes(packet.origin)||!p)throw Error('report')
 if(packet.sourceId!==postId(row.source))throw Error('sourceMismatch')
 if(p.id!==row.id||postId(row.quote)!==p.id)throw Error('quoteMismatch')
 if(typeof p.handle!=='string'||!/^[A-Za-z0-9_]{1,15}$/.test(p.handle)||
    p.url!=='https://x.com/'+p.handle+'/status/'+p.id)throw Error('quoteMismatch')
 const owner=post(row.quote).split('/')[3].toLowerCase()
 if(owner!=='i'&&owner!==p.handle.toLowerCase())throw Error('quoteMismatch')
 if(packet.quoteOnly!==true)throw Error('relation')
 if(packet.hasMedia!==true)throw Error('media')
 const stamp=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s
 if(!stamp(packet.asOf)||!stamp(p.createdAt)||Date.parse(p.createdAt)>Date.parse(packet.asOf)||
  (p.views!==null&&(!Number.isSafeInteger(p.views)||p.views<0)))throw Error('report')
 return {views:p.views,evidence:{origin:packet.origin,asOf:packet.asOf}}
}
function reviewWithFile(row,packet,now=new Date()){
 const result=quoteReport(row,packet)
 return {...review(row,result.views,now),...result}
}
function share({source,quote,credit,image}){return JSON.stringify({schema,source,quote,credit,image})}
function shortlist(rows){return rows.filter(x=>x.reviewed)}
function reach(rows){return shortlist(rows).filter(x=>x.views!==null).sort((a,b)=>b.views-a.views)}
function pick(rows,id){const pool=shortlist(rows);if(pool.length<2||!pool.some(x=>x.id===id))throw Error('pool');return id}
if(typeof module!=='undefined'&&module.exports)module.exports={post,nomination,review,share,shortlist,reach,pick,quoteReport,reviewWithFile}
function database(){
 return new Promise((resolve,reject)=>{
  const r=indexedDB.open('ms-ct-awards',1)
  r.onupgradeneeded=()=>{r.result.createObjectStore('noms',{keyPath:'id'});r.result.createObjectStore('result')}
  r.onerror=r.onblocked=()=>reject(Error('db'));r.onsuccess=()=>resolve(r.result)
 })
}
function io(db,store,method,...args){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(store,method.startsWith('get')?'readonly':'readwrite')
  const rq=tx.objectStore(store)[method](...args)
  tx.oncomplete=()=>resolve(rq.result)
  tx.onabort=()=>reject(Error(tx.error?.name==='ConstraintError'?'duplicate':'db'))
 })
}
async function preview(src){
 if(typeof src!=='string'||!/^data:image\/(png|webp|jpeg);base64,/.test(src)||src.length>18000000)throw Error('img')
 const im=new Image();im.src=src
 try{await im.decode()}catch{throw Error('img')}
 const w=im.naturalWidth,h=im.naturalHeight
 if(!w||!h||w*h>32000000)throw Error('img')
 const c=document.createElement('canvas'),s=Math.min(1,1200/Math.max(w,h))
 c.width=Math.max(1,Math.round(w*s));c.height=Math.max(1,Math.round(h*s))
 const g=c.getContext('2d');g.fillStyle='#101310';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height)
 return c.toDataURL('image/jpeg',.91)
}
function fileUri(file){
 return new Promise((resolve,reject)=>{
  if(!file||file.size>12000000)return reject(Error('img'))
  const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('img'));reader.readAsDataURL(file)
 })
}
globalThis.enterAwards=async function({target,lang='en',sourceUrl,image,author,onExit,onAir}){
 const t=(en,pt)=>lang==='pt'?pt:en
 const safe=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 let db,rows=[],champion=null,closed=false,draft=''
 const errors={
  url:t('Paste two complete X post links.','Cole dois links completos de posts do X.'),
  same:t('Use different links for the original and quote.','Use links diferentes para o original e o quote.'),
  img:t('Choose a JPEG, WebP or PNG up to 12 MB and 32 MP.','Escolha JPEG, WebP ou PNG de até 12 MB e 32 MP.'),
  duplicate:t('This quote is already nominated.','Este quote já foi indicado.'),
  credit:t('Enter a creator credit.','Dê o crédito ao autor.'),
  count:t('Enter a whole number or leave it blank.','Informe um número inteiro ou deixe em branco.'),
  file:t('Choose a CT nomination or quote report in JSON.','Escolha uma indicação CT ou um relatório de quote em JSON.'),
  report:t('Use a quote report from the scouts CLI, up to 512 KiB. Demo records are excluded.','Use um relatório de quote dos scouts de até 512 KiB. Amostras fictícias não são aceitas.'),
  missing:t('Nominate this quote with an image and credit first.','Primeiro indique esse quote com imagem e crédito.'),
  sourceMismatch:t('Wrong original post. Check the source ID in the report.','Post original diferente. Confira o ID da fonte no relatório.'),
  quoteMismatch:t('Wrong quote or author. Check the post link and handle.','Quote ou autor diferente. Confira o link e o perfil.'),
  relation:t('The report does not show a direct quote of this original.','O relatório não indica um quote direto deste original.'),
  media:t('The report shows no matching attached media. Check the quote itself.','O relatório não indica mídia anexada ao quote. Confira o post.'),
  db:t('Local storage unavailable. Check browser settings or available space.','Sem armazenamento local. Confira o navegador e o espaço disponível.')
 }
 target.innerHTML=`<style>
 .ct-wrap{background:#101310;color:#fff3dc;overflow-y:auto;overscroll-behavior:contain;width:100%;height:100%;min-height:0;position:absolute;inset:0}
 .ct-body{max-width:890px;margin:auto;padding:calc(17px + env(safe-area-inset-top)) 18px calc(50px + env(safe-area-inset-bottom))}
 .ct-bar,.ct-tools{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.ct-bar{padding:0 0 14px;border-bottom:1px solid #3c413b;margin-bottom:19px}.ct-tools{justify-content:start;margin:14px 0}
 .ct-wrap h2{font:40px Barlow}.ct-wrap h3{font:32px Barlow;margin:12px 0}.ct-wrap p{margin:9px 0}.ct-wrap b{overflow-wrap:anywhere}.ct-wrap input:not([type=checkbox]){width:100%;padding:11px 10px;border:1px solid #596359;border-radius:8px;font:16px Body;background:#1c221d;color:#fff3dc;display:block;margin:4px 0}
 .ct-wrap .ct-note{font:14px Mono;color:#9dfac9}.ct-msg:not(:empty){background:#511e18;color:#fff3dc;border-radius:6px;padding:10px;position:sticky;top:10px;z-index:2}
 .ct-wrap .ct-grid{display:grid;gap:15px;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr))}
 .ct-wrap .ct-tile{padding:14px;background:#19201c;border-radius:10px}.ct-tile img,.ct-wrap .ct-cover{display:block;max-height:43svh;width:100%;object-fit:contain;border-radius:8px;background:#0e110e;margin-bottom:10px}
 .ct-wrap form{max-width:620px;margin:auto}.ct-wrap label{font:16px Sans;display:block;margin:13px 0}.ct-wrap input[type=checkbox]{width:19px;height:19px;vertical-align:middle;accent-color:#9dfac9}.ct-wrap [hidden]{display:none!important}
 .ct-wrap .ct-slot{display:block;margin:8px 0}.ct-wrap .ct-danger{color:#ff977a}.ct-wrap button{overflow-wrap:anywhere}
 </style><section class="ct-wrap"><div class="ct-body"><div class="ct-bar"><h2>CT AWARDS</h2><button class="btn sm" data-ct="exit">${t('Close','Fechar')} ×</button></div><div role="alert" class="ct-msg"></div><div class="ct-content"></div></div></section>`
 const el=s=>target.querySelector(s),box=el('.ct-content'),wrap=el('.ct-wrap'),msg=el('.ct-msg')
 const button=(id,text,main=false)=>'<button type="button" class="btn sm '+(main?'main':'')+'" data-ct="'+id+'">'+text+'</button>'
 const tools=content=>'<div class="ct-tools">'+content+'</div>'
 const bind=(s,fn)=>el('[data-ct="'+s+'"]').onclick=run(fn)
 function run(fn){return async e=>{msg.textContent='';try{await fn(e)}catch(err){msg.textContent=errors[err.message]||errors.db}}}
 function draw(html){box.innerHTML=html;msg.textContent='';wrap.scrollTop=0}
 const leave=()=>{closed=true;db?.close();target.innerHTML='';onExit()}
 bind('exit',leave)
 const playButton=x=>x&&typeof onAir==='function'?tools(button('onAir',t('Play this in Resonance','Tocar na Ressonância'),true)):''
 function bindPlay(x){
  if(x&&typeof onAir==='function')bind('onAir',()=>{leave();return onAir(x.image,x.credit,x.quote)})
 }
 const back=()=>tools(button('board','← '+t('Nominations','Indicações')))
 const label=x=>!x.reviewed?t('Pending review','Aguardando revisão'):x.evidence?t('Local review · imported report','Revisão local · relatório importado'):t('Local review · manual','Revisão local · manual')
 const photo=x=>'<img alt="Meme" src="'+x.image+'">'
 const card=x=>'<div class="ct-tile">'+photo(x)+'<b>'+safe(x.credit)+'</b><span class="ct-slot ct-note">'+label(x)+'</span>'
 async function reload(){
   rows=await io(db,'noms','getAll');champion=await io(db,'result','get','local')
 }
 function board(){
  const ok=shortlist(rows),winner=ok.find(x=>x.id===champion)
  draw('<div class="ct-note">'+t('AFTER THE POST · THIS DEVICE','DEPOIS DO POST · NESTE APARELHO')+'</div><h3>'+t('Which meme deserved more love?','Qual meme merecia mais atenção?')+'</h3><p>'+t('Nominate a meme already posted as a quote on X. Check each entry, then hand this device to a judge.','Indique um meme já publicado como quote no X. Revise as indicações e passe o aparelho para um juiz.')+'</p>'+
  tools(button('add','+ '+t('Nominate','Indicar'),true)+button('load',t('Import JSON','Importar JSON'))+'<input type="file" hidden accept=".json,application/json" data-ct-file>')+
  '<p>'+t('Import a nomination or a scout report for a quote already nominated.','Importe uma indicação ou o relatório dos scouts de um quote já indicado.')+'</p>'+
  (winner?'<div class="ct-note">'+t('Last local pick · ','Última escolha local · ')+safe(winner.credit)+'</div>'+playButton(winner):'')+
  (rows.length?tools((ok.length>=2?button('judge',t('Blind vote','Voto às cegas'),true):'<p>'+ok.length+'/2 '+t('reviews to start voting','revisões para votar')+'</p>')+button('reach',t('View counts','Ver impressões'))):'')+
  '<div class="ct-grid">'+rows.map((x,i)=>card(x)+tools(button('r'+i,t('Review','Revisar'))+button('s'+i,t('Export','Exportar')))+ '</div>').join('')+'</div><p>'+t('Local rehearsal only. No money, automatic checks or posts. The jury chooses on merit. Views have no voting power.','Ensaio local. Sem dinheiro, checagem automática ou postagem. O júri escolhe por mérito. Impressões não valem votos.')+'</p>')
  bindPlay(winner)
  bind('add',form);if(ok.length>=2)bind('judge',vote);if(rows.length)bind('reach',views)
  const file=el('[data-ct-file]');bind('load',()=>file.click())
  file.onchange=run(async()=>{
   const f=file.files[0];file.value='';if(!f)return
   if(f.size>12000000)throw Error('file')
   let x;try{x=JSON.parse(await f.text())}catch{throw Error('file')}
   if(x?.schema===quotationSchema){
    if(f.size>524288)throw Error('report')
    const match=rows.find(r=>r.id===x.post?.id)
    if(!match)throw Error('missing')
    reviewPage(match,x);return
   }
   if(x?.schema!==schema)throw Error('file')
   const row=nomination(x,rows);row.image=await preview(row.image);await add(row)
  })
  rows.forEach((x,i)=>{
   bind('r'+i,()=>reviewPage(x))
   bind('s'+i,()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([share(x)],{type:'application/json'}));a.download='CT-'+x.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)})
  })
 }
 async function add(x){
  await io(db,'noms','add',x);await reload();image=null;sourceUrl=null;author=null;reviewPage(x)
 }
 const linkField=(n,title)=>'<label>'+title+'<input type="url" name="'+n+'" required maxlength="500" placeholder="https://x.com/…/status/…"></label>'
 async function form(){
  draft=''
  draw(back()+'<form><h3>'+t('Nominate a quote','Indicar um quote')+'</h3>'+linkField('source',t('Original post on X','Post original no X'))+linkField('quote',t('Published quote with the meme','Quote publicado com o meme'))+'<label>'+t('Credit the creator or AI Resident','Crédito do autor ou Residente de IA')+'<input type="text" maxlength="64" name="credit" required></label><img hidden class="ct-cover" alt="Meme"><label>'+t('Image used in the quote','Imagem usada no quote')+'<input type="file" name="pic" accept="image/jpeg,image/png,image/webp"></label><p>'+t('The export contains a resized copy, credit and both links. Export only with permission.','A exportação inclui cópia reduzida, crédito e os dois links. Exporte só com permissão.')+'</p><button class="btn main" type="submit">'+t('Save for review','Salvar para revisão')+'</button></form>')
  bind('board',board)
  const f=el('form'),p=el('.ct-cover'),b=f.querySelector('button')
  f.elements.credit.value=String(author||'').slice(0,64)
  try{f.elements.source.value=post(sourceUrl)}catch{}
  async function show(file){
   b.disabled=true;draft='';p.hidden=true;f.elements.pic.disabled=true
   try{draft=await preview(typeof file==='string'?file:await fileUri(file));p.src=draft;p.hidden=false}
   finally{f.elements.pic.disabled=false;b.disabled=false}
  }
  f.elements.pic.onchange=run(async()=>{if(f.elements.pic.files[0])await show(f.elements.pic.files[0])})
  f.onsubmit=run(async e=>{e.preventDefault();if(b.disabled)return;b.disabled=true
   try{await add(nomination({...Object.fromEntries(new FormData(f)),image:draft},rows))}finally{b.disabled=false}})
  if(image)await show(image)
 }
 function reviewPage(x,packet,manual=false){
  const link=(url,s)=>'<a href="'+post(url)+'" rel="noopener noreferrer" target="_blank">'+s+' ↗</a>'
  const report=packet?quoteReport(x,packet):x.evidence&&!manual?x:null
  const status=report?
   '<span class="ct-slot ct-note">'+t('Imported report · ','Relatório importado · ')+
    (report.evidence.origin==='x'?t('labeled X API','rótulo X API'):t('saved response','resposta salva'))+
    ' · '+safe(new Date(report.evidence.asOf).toLocaleString(lang))+'</span>'+
   '<p>'+t('The file reports a direct quote and attached media. Anyone can edit a file. Check the actual posts, image and credit.','O arquivo indica um quote direto com mídia. Qualquer pessoa pode editar o arquivo. Confira os posts, a imagem e o crédito.')+'</p>'+
   '<p>'+t('Reported impressions · ','Impressões informadas · ')+(report.views===null?t('unknown','desconhecidas'):report.views.toLocaleString(lang))+'</p>':
   '<label>'+t('Manual impressions · optional','Impressões manuais · opcional')+
    '<input inputmode="numeric" type="text" name="views" maxlength="16" value="'+(x.evidence?'':x.views??'')+'"></label>'
  draw(back()+'<form>'+card(x)+tools(link(x.source,t('Original','Original'))+link(x.quote,t('Quote','Quote')))+ '</div>'+
    tools(button('report',t('Load quote report','Abrir relatório do quote'))+(report?button('manual',t('Use manual review','Usar revisão manual')):'')+
    '<input type="file" hidden accept=".json,application/json" data-ct-report>')+
    status+'<p>'+t('Impressions may include paid views. They never count as votes.','As impressões podem incluir mídia paga. Elas não contam como votos.')+'</p>'+
    '<label><input type="checkbox" required> '+t('I checked that the quote links to the original, uses this meme and gives the right credit.','Conferi o link entre os posts, a imagem e a autoria.')+'</label>'+
    tools('<button class="btn main" type="submit">'+t('Mark reviewed','Marcar como revisado')+'</button>'+button('drop',t('Remove','Remover')))+'</form>')
  bind('board',board)
  const input=el('[data-ct-report]')
  bind('report',()=>input.click())
  if(report)bind('manual',()=>reviewPage(x,null,true))
  input.onchange=run(async()=>{
   const f=input.files[0];input.value='';if(!f)return
   el('form input[type=checkbox]').checked=false
   if(f.size>524288)throw Error('report')
   let data;try{data=JSON.parse(await f.text())}catch{throw Error('report')}
   if(input.isConnected){if(!data)throw Error('report');reviewPage(x,data)}
  })
  bind('drop',async()=>{if(confirm(t('Remove this nomination from this device?','Remover a indicação deste aparelho?'))){await io(db,'noms','delete',x.id);if(champion===x.id)await io(db,'result','delete','local');await reload();board()}})
  el('form').onsubmit=run(async e=>{
    e.preventDefault()
    const checked=packet?reviewWithFile(x,packet):report?{...x,reviewed:true,reviewedAt:new Date().toISOString()}:review(x,e.target.elements.views.value)
    await io(db,'noms','put',checked);await reload();board()
  })
 }
 function views(){
  const list=reach(rows)
  draw(back()+'<h3>'+t('Reported impressions','Impressões informadas')+'</h3><p>'+t('Manual or imported figures. Post age, paid distribution and repeated views vary. No prize for reach.','Dados manuais ou importados. A idade do post, mídia paga e visualizações repetidas variam. Sem prêmio por alcance.')+'</p>'+(list.length?'<div class="ct-grid">'+list.map(x=>card(x)+'<h3>'+x.views.toLocaleString(lang)+'</h3><p>'+new Date(x.evidence?.asOf||x.reviewedAt).toLocaleString(lang)+'</p></div>').join('')+'</div>':'<p>'+t('No counts recorded.','Nenhum registro.')+'</p>'))
  bind('board',board)
 }
 function vote(){
  const group=shortlist(rows)
  for(let i=group.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[group[i],group[j]]=[group[j],group[i]]}
  draw(back()+'<h3>'+t('Which would you send?','Qual você mandaria?')+'</h3><p>'+t('One local judge. A new pick replaces the previous one.','Um juiz local. A escolha nova substitui a anterior.')+'</p><div class="ct-grid">'+group.map((x,i)=>'<div class="ct-tile">'+photo(x)+button('p'+i,t('Pick ','Escolher ')+(i+1),true)+'</div>').join('')+'</div>')
  bind('board',board)
  group.forEach((x,i)=>bind('p'+i,async()=>{
   const id=pick(rows,x.id);await io(db,'result','put',id,'local');champion=id
   draw(back()+'<h3>'+t('Local jury pick','Escolha do júri local')+'</h3>'+card(x)+playButton(x)+'</div>');bindPlay(x);bind('board',board)
  }))
 }
 try{db=await database();if(closed){db.close();return}await reload();if(image)await form();else board()}catch(e){msg.textContent=errors[e.message]||errors.db}
}
})()
