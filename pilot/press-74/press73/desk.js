// Press 73. Source material and art direction are separate from the finished pixels.
globalThis.Wire73=(()=>{
const places=['casino','beach','jungle','hell','heaven','x-feed','ig-feed','four-panel-grid','horizontal-split-grid']
const statusUrl=/^https:\/\/(?:www\.)?(?:x|twitter)\.com\/([a-z0-9_]{1,15})\/status\/([0-9]{1,20})(?:[?#][^\s]*)?$/i
function source(s){
 const m=typeof s==='string'&&s.match(statusUrl)
 return m?'https://x.com/'+m[1]+'/status/'+m[2]:''
}
function compiled(take,lang='en'){
 const [top,bottom]=take[lang]
 const pic=(value,x,y,size,angle=0,flip=false)=>({kind:'image',value:value.startsWith('office:')?value:'ct:'+value,x,y,size,angle,...(flip?{flip:true}:{})})
 const label=(value,y,size=90,dark=false)=>({kind:'text',font:dark?'Sans':'Impact',color:dark?'#101412':'#ffffff',stroke:dark?null:'#080907',value,x:540,y,size:Math.min(size,Math.floor((dark?1650:1960)/Math.max(1,value.length)* (value.length>28?1.57:1))),angle:0})
 let bg=take.place,layers=[]
 const face=take.face
 if(take.layout==='poster'){
   layers=[pic(face,550,547,945,-8),label(top,121,118),label(bottom,939,136)]
 }else if(take.layout==='split'){
   bg='cream'
   layers=[pic('stickman-wave-body',540,332,143),pic(face==='blonde-elf'?'lavender-student':'blonde-elf',539,174,258,5),pic('stickman-rage-body',542,858,165),pic(face,540,700,252,-8),
    label(top,468,64,true),label(bottom,1000,62,true)]
 }else{
   bg='black'
   layers=[pic(take.place,540,540,1080),pic('glasses-wojak',202,572,512,4),pic(face,824,608,627,6,true),label(top,126,94),label(bottom,958,94)]
 }
 return {bg,ratio:'square',fry:0,layers}
}
function quick(url,s){
 const input=String(s).trim().replace(/\s+/g,' ').slice(0,180)
 if(!input)throw Error('Missing premise')
 let compact=input.replace(/https?:\/\/\S+/g,'').trim().slice(0,44).replace(/\s+\S*$/,'')
 if(input.length<45)compact=input
 if(!compact)compact=input.slice(0,36)
 const n=input.match(/(?:[$€£]|R\$)?\s?\d+(?:[.,]\d+)?(?:\s?(?:%|BTC|ETH|USD|SOL|K|M|B))?\b/i)?.[0].trim()
 const who=input.match(/@[A-Za-z0-9_]{1,15}|\$[A-Za-z]{2,12}/)?.[0]
 const kind=/\b(bot|agent[s]?|agente[s]?|AI|IA|GPT)\b/i.test(input)?1:/\b(dump|crash|down|liquidat\w*|rekt|queda|caiu|perdeu|perdas)\b/i.test(input)?2:0
 const face=['lavender-student','blonde-elf','crying-blonde'][kind],place=['jungle','casino','hell'][kind]
 const a=[['already in the price apparently','aparentemente já tava no preço'],['my laptop just asked for equity','meu notebook quer participação'],['so we’re here for the tech again','voltamos pela tecnologia']][kind]
 const b=[['“I read the whole thread”','“li a thread toda”'],['the intern we replaced','o estagiário que a gente demitiu'],['me explaining my portfolio','eu explicando minha carteira']][kind]
 return {url:source(url),en:input,pt:input,local:true,takes:[
 {role:'Trickster',place,face,layout:'poster',en:[compact,a[0]],pt:[compact,a[1]]},
 {role:'Archivist',place:'beach',face:'glasses-wojak',layout:'split',en:[n?'the headline said '+n:compact,n?'I had ' + n + ' once':'my dad just sent me this'],pt:[n?'a manchete dizia '+n:compact,n?'já tive '+n+' um dia':'meu pai acabou de me mandar isso']},
 {role:'Fryer',place:'hell',face:'devil-girl',layout:'strip',en:[b[0],who?'now employed by '+who:compact],pt:[b[1],who?'trabalha pra '+who+' agora':compact]}]}
}
function batch(q){
 if(q?.schema!=='trenches/scouts/1'||!['file','x','demo'].includes(q.origin)||!Array.isArray(q.posts)||q.posts.length>100||!Number.isFinite(Date.parse(q.asOf)))throw Error('Bad packet')
 return q.posts.map(p=>{
  if(!p||typeof p.text!=='string'||!source(p.url)||source(p.url).split('/').pop()!==p.id||!Number.isFinite(p.score)||p.score<0||p.score>100)throw Error('Bad post')
  const draft=quick(q.origin==='demo'?'':p.url,p.text)
  return {...draft,stats:{origin:q.origin,asOf:q.asOf,score:Math.round(p.score),views:Number.isSafeInteger(p.views)&&p.views>=0?p.views:null,lanes:(Array.isArray(p.lanes)?p.lanes:[]).slice(0,3).map(x=>String(x).slice(0,26))}}
 }).sort((a,b)=>b.stats.score-a.stats.score)
}
function pattern(state,assets){
 const item=JSON.parse(JSON.stringify(Scene70.check(state,assets)))
 if(item.ratio!=='square'||item.layers.some(l=>l.kind==='image'&&!l.value.startsWith('ct:')&&!l.value.startsWith('office:')&&!/^(?:Trickster|Archivist|Fryer|react[0-8])$/.test(l.value)||l.hidden||l.kind==='ink'))throw Error('Use built-ins')
 const captions=item.layers.filter(l=>l.kind==='text').sort((a,b)=>a.y-b.y)
 if(captions.length!==2||item.layers.length<3||item.layers.some(l=>l.kind==='emoji'&&[...l.value].length>12))throw Error('Two captions')
 captions.forEach(l=>{l.value='';l.locked=false})
 return item
}
function dress(template,take,L){
 if(!template)return compiled(take,L)
 const copy=JSON.parse(JSON.stringify(template))
 const lines=copy.layers.filter(l=>l.kind==='text').sort((a,b)=>a.y-b.y)
 lines.forEach((l,i)=>{l.value=take[L][i];l.size=Math.min(l.size,Math.floor((['Impact','Barlow'].includes(l.font)?1980:1440)/Math.max(1,l.value.length)*(l.value.length>28?1.54:1)))})
 return copy
}
return {source,places,compiled,quick,batch,pattern,dress}
})()
function openStudio73(project,selected,choice){
 audio.pause();expand(false)
 const ov=overlay70()
 openStudio70({...ov,lang,images,toast,save:saveFile,read:storeRead,write:storeWrite,topic:'',role:'Trickster',project,
 desk:{selected,choice,reopen:(j,k,c)=>{ov.onExit();lang=lang==='pt'?'en':'pt';storeWrite('ms-language',lang);home();openStudio73(j,k,c)}},
 exit:()=>{ov.onExit();home()},award:awards70,club:club70})
}
function openResonance73(image,credit,url,award=true){
 const ov=overlay70(),t=lang==='pt'
 ov.target.innerHTML='<div class="return73"><button>‹ '+(t?'Voltar à tela':'Back to canvas')+'</button> <span>THE TRENCHES &nbsp; / &nbsp; 73</span></div><div class="rr73"></div>'
 if(image){
 const tag=document.createElement('div');tag.className='sleeve73'
 tag.innerHTML='<img alt=""><div><small>'+(award?'CT AWARDS':'MEME SURGERY')+' &nbsp; / &nbsp; '+(t?'CAPA DA SESSÃO':'SESSION COVER')+'</small><strong></strong><a target="_blank" rel="noreferrer noopener">Quote ↗</a><p>'+(t?'Desça até Passe uma nota. Guarde uma versão e baixe a capa com o dueto.':'Scroll to Pass a note, keep a take and download the cover with the duet.')+'</p></div>'
 tag.querySelector('img').src=image;tag.querySelector('strong').textContent=credit
 const u=Wire73.source(url)
 if(u){tag.querySelector('a').href=u;if(!award)tag.querySelector('a').textContent='X ↗'}else tag.querySelector('a').remove()
 ov.target.querySelector('.rr73').before(tag)
 }
 function onTake(tape,host){
  let panel=host.querySelector('.pressRecord')
  if(!panel){panel=document.createElement('div');panel.className='pressRecord';host.querySelector('.cp73').appendChild(panel)}
  panel.innerHTML='<button></button><span></span>'
  const btn=panel.querySelector('button'),hint=panel.querySelector('span')
  btn.disabled=!tape;btn.textContent=t?'↓ Capa + dueto em HTML':'↓ Cover + duet as HTML'
  hint.textContent=tape?(t?'Inclui arte, crédito, link, WAV e partitura.':'Includes artwork, credit, link, WAV and score.'):(t?'Guarde uma versão para juntar sua arte com o dueto.':'Keep a take to pair your artwork with the duet.')
  btn.onclick=async()=>{try{btn.disabled=true;saveFile(await Sleeve73.press(image,credit,url,tape,lang),'Trenches-'+tape.turns.at(-1).head.slice(2,10)+'.html','text/html')}catch{hint.textContent=t?'Falha na exportação.':'Export failed.'}finally{btn.disabled=false}}
 }
 let close=Room73.mount(ov.target.querySelector('.rr73'),lang,image?onTake:undefined)
 ov.target.querySelector('button').onclick=()=>{if(typeof close==='function')close();ov.onExit()}
}
