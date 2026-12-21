;(() => {
'use strict'
const registry = Room73.rooms.map(r => [Number(r.id), r.recipe, ...[...r.signature, r.fieldHz].map(x => Math.round(100*x))])
const score = '0xd14dc4739dd86388c4fdcdfc9fa9eb4bee3ce904227c1f3e1be35ab3d852cae3'
const opening = '0xff2d21d1ab098a404fff091c34051f53d92622a7205557e16e8f1fd50e71ed48'
const schema = 'trenches/counterpoint/73', limit = 32
const row = id => registry.find(r => r[0] === id)
const accepts = (id,hz) => !!row(id)?.slice(2).includes(hz)
const check = (ok,error='Invalid score') => { if(!ok)throw Error(error) }
const hex = x => [...new Uint8Array(x)].map(v => v.toString(16).padStart(2,'0')).join('')
const digest = async x => '0x'+hex(await globalThis.crypto.subtle.digest('SHA-256',typeof x==='string'?new TextEncoder().encode(x):x))
const bytes = s => Uint8Array.from(s.slice(2).match(/../g),k => parseInt(k,16))
const number = (n,b) => bytes('0x'+n.toString(16).padStart(2*b,'0'))
const empty = () => ({schema,score,turns:[]})
const headOf = tape => tape.turns.at(-1) || {head:opening,room:6,hz:20326,turn:0}

// Rounded rational sine on a half-period grid. All products stay below 2^53.
// The 48,000 Hz grid carries a phase increment in integer hundredths of Hz.
function tone(phase) {
  const p = phase % 4800000
  const x = Math.floor((p%2400000)/100), z = x*(24000-x)
  return (p<2400000?1:-1)*Math.floor(16*32767*z/(5*24000*24000-4*z))
}
function perform(from,input,room,hz) {
  check(accepts(from,input)&&accepts(room,hz)&&from!==room)
  const n=230400, left=new Int32Array(n), right=new Int32Array(n)
  function strike(f,start,end,attack,gain,pan) {
    const total=end-start
    for(let i=0;i<total;i++) {
      const k=i+start
      const shape=Math.min(65536,Math.floor(i*65536/attack),Math.floor((total-i)*65536/28800))
      const decay=32768+Math.floor((total-i)*32768/total)
      const sample=Math.trunc(tone(i*f)*gain*shape/65536)
      const env=Math.trunc(sample*decay/65536)
      left[k]+=Math.trunc(env*(100-pan)/10000)
      right[k]+=Math.trunc(env*pan/10000)
    }
  }
  // Incoming mode enters slightly left. Both modes meet in the centre.
  // The second strike at each entrance uses the room's own other modes.
  strike(input,0,178800,1200,67,42)
  strike(row(from)[5],0,38400,180,14,35)
  strike(row(from)[4],1200,21600,120,9,65)
  strike(hz,50400,n,1440,67,58)
  strike(row(room)[5],50400,92400,180,14,68)
  strike(row(room)[4],51600,76800,120,9,42)
  strike(input,96000,169200,480,15,44)
  strike(hz,144000,n,480,19,56)
  const pcm=[left,right].map(c=>Float32Array.from(c,x=>x/32768))
  return Room73.wav(pcm)
}
async function seal(prev,room,hz) {
  const {room:from,hz:input,head:parent}=prev, turn=prev.turn+1
  const wav=perform(from,input,room,hz)
  const wavSha256=await digest(wav)
  const head=await digest(Uint8Array.from([84,55,51,82,...bytes(parent),...number(turn,4),...number(from,2),...number(input,4),...number(room,2),...number(hz,4),...bytes(wavSha256)]))
  return {turn:{parent,turn,from,input,room,hz,wavSha256,head},wav}
}
async function verify(tape) {
  check(await digest(JSON.stringify(registry))===score&&await digest('T73G'+score)===opening, 'Score revision')
  check(tape?.schema===schema && tape.score===score && Array.isArray(tape.turns) && tape.turns.length<=limit)
  let clean=empty(),wav
  for(const record of tape.turns){
    const r=await seal(headOf(clean),record.room,record.hz)
    check(Object.keys(r.turn).every(k=>record[k]===r.turn[k]) && Object.keys(record).length===Object.keys(r.turn).length)
    clean.turns.push(r.turn)
    wav=r.wav
  }
  return {tape:clean,wav}
}
async function append(tape,room,hz) {
  const v=await verify(tape)
  check(v.tape.turns.length<limit,'32 turns')
  const s=await seal(headOf(v.tape),room,hz)
  v.tape.turns.push(s.turn)
  return {tape:v.tape,wav:s.wav}
}
function mount(host,lang='en',onTake){
  const t=(a,b)=>lang.startsWith('pt')?b:a
  const hz=v=>(v/100).toFixed(2).replace('.',t('.',','))+' Hz', id=n=>'#'+String(n).padStart(4,'0')
  const $=key=>host.querySelector('[data-cp="'+key+'"]')
  host.innerHTML=`
    <style>
    .cp73{padding:18px 0 4px;border-top:1px solid #38433c;margin-top:20px}
    .cp73 .cp73row{display:flex;gap:7px;flex-wrap:wrap;align-items:center;margin:10px 0}
    .cp73 p{font:15px/1.45 Body,sans-serif;color:#d5d7cd;max-width:675px;margin:8px 0}
    .cp73 .cp73row select{font:15px Sans,sans-serif;min-height:44px;background:#1b211d;color:#fff3dc;padding:5px 8px;border-radius:8px;border:1px solid #49584e;width:auto}
    .cp73 .cp73row button{font:15px Sans,sans-serif;width:auto;min-width:80px}
    .cp73 [data-cp=listen]{background:var(--gr);color:#111713}
    .cp73 [data-cp=in]{font:clamp(22px,4vw,34px) Barlow,sans-serif}
    .cp73 [data-cp=msg]{font:13px/1.5 Mono,monospace;color:var(--gr);display:block;min-height:20px}
    .cp73 .cp73row button[data-cp=reset]{background:transparent;border-color:transparent;text-decoration:underline}
    </style>
    <div class="cp73 room73">
      <div class="r73tag">${t('Pass a note · local duet','Passe uma nota · dueto local')}</div>
      <div data-cp="in"></div>
      <p>${t('The last room leaves a note. Choose a room and pitch to answer it. Listen for a pulse when the two notes meet.','A última sala deixa uma nota. Escolha outra sala e uma frequência para responder. Ouça a pulsação quando as notas se encontram.')}</p>
      <div class="cp73row">
        <select data-cp="room" aria-label="${t('Reply room','Sala da resposta')}"></select>
        <select data-cp="mode" aria-label="${t('Reply frequency','Frequência da resposta')}"></select>
        <button data-cp="listen"></button>
        <button data-cp="keep">${t('Keep this take','Guardar esta versão')}</button>
      </div>
      <span data-cp="msg" role="status" aria-live="polite"></span>
      <div class="cp73row">
        <button data-cp="last" hidden></button>
        <button data-cp="wav">↓ WAV</button>
        <button data-cp="json">↓ ${t('Score','Partitura')} JSON</button>
        <button data-cp="open">↑ ${t('Answer a score','Responder a uma partitura')}</button>
        <button data-cp="reset">${t('Restart','Recomeçar')}</button>
      </div>
      <p>${t('Keep a take to save its WAV and score. Pass the JSON to a friend to continue from your closing note. Reloading clears this session. No blockchain submission.','Guarde uma versão para baixar o WAV e a partitura. Passe o JSON a alguém para continuar a partir da sua última nota. Recarregar apaga a sessão. Nada é enviado à blockchain.')}</p>
      <input hidden type="file" data-cp="file" accept="application/json,.json">
    </div>`
  const audio = new Audio()
  let tape=empty(),wav=null,url=null,disposed=false,playing=''
  const hint=msg=>{$('msg').textContent=msg}
  const first=()=>headOf(tape)
  function stop(){
    audio.pause()
    if(url){URL.revokeObjectURL(url);url=null;audio.removeAttribute('src')}
    playing=''
    $('listen').textContent=t('▶ Play reply','▶ Ouvir resposta')
    $('last').textContent=t('▶ Last take','▶ Última versão')
  }
  audio.onended=stop
  window.addEventListener('room73-play',stop)
  const rooms=$('room'),modes=$('mode')
  function interval(){
    stop()
    const d=Math.abs(first().hz-Number(modes.value))
    hint((d<1500?t('Pulse','Pulso'):t('Interval','Diferença'))+' · '+hz(d))
  }
  function choose(){
    modes.replaceChildren(...row(Number(rooms.value)).slice(2).map(n=>new Option(hz(n),n)))
    interval()
  }
  function refresh(){
    if(typeof onTake==='function')onTake(wav?tape:null,host)
    const a=first()
    $('in').textContent=id(a.room)+'  ·  '+hz(a.hz)+'   →   '+t('Take ','Versão ')+String(a.turn+1).padStart(2,'0')
    rooms.replaceChildren(...registry.filter(r=>r[0]!==a.room).map(r=>new Option(id(r[0]),r[0])))
    $('wav').disabled=$('json').disabled=!wav
    $('last').hidden=!wav
    $('keep').disabled=a.turn>=limit
    choose()
    if(a.turn===limit)hint(t('32 takes. Save your score to start again.','32 versões. Baixe a partitura antes de recomeçar.'))
  }
  rooms.onchange=choose
  modes.onchange=interval
  function take(){const p=first();return perform(p.room,p.hz,Number(rooms.value),Number(modes.value))}
  $('listen').onclick=()=>audition('listen')
  $('last').onclick=()=>audition('last')
  function audition(which){
    if(playing===which)return stop()
    stop()
    playing=which
    window.dispatchEvent(new Event('relay73-play'))
    url=URL.createObjectURL(new Blob([which==='last'?wav:take()],{type:'audio/wav'}))
    const pending=url
    audio.src=url;audio.volume=.52
    $(which).textContent=t('■ Stop','■ Parar')
    audio.play().catch(()=>{if(url===pending){stop();hint(t('Could not play audio.','Erro ao tocar áudio.'))}})
  }
  async function run(work){
    const locked=[...host.querySelectorAll('select,button')]
    const old=locked.map(el=>el.disabled)
    locked.forEach(el=>el.disabled=true)
    stop()
    hint(t('Checking score…','Conferindo partitura…'))
    try{
      const result=await work()
      if(disposed)return
      tape=result.tape;wav=result.wav
      locked.forEach((el,i)=>el.disabled=old[i])
      refresh()
      hint(t('Saved in session','Guardado na sessão')+' · '+first().turn+' · '+first().head.slice(0,14)+'…')
    }catch{
      if(disposed)return
      locked.forEach((el,i)=>el.disabled=old[i])
      hint(!globalThis.crypto?.subtle?t('Use a secure browser to save.','Use um navegador seguro para salvar.'):t('Invalid score. No changes.','Partitura inválida. Nenhuma alteração.'))
    }
  }
  $('keep').onclick=()=>run(()=>append(tape,Number(rooms.value),Number(modes.value)))
  function save(data,mime,ext){
    const a=document.createElement('a'),link=URL.createObjectURL(new Blob([data],{type:mime}))
    a.href=link;a.download='Counterpoint-'+first().turn+'-'+first().head.slice(2,10)+ext;host.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(link),30000)
  }
  $('wav').onclick=()=>save(wav,'audio/wav','.wav')
  $('json').onclick=()=>save(JSON.stringify(tape,null,2),'application/json','.json')
  const confirmReplace=()=>!tape.turns.length||confirm(t('Replace this local score?','Substituir a partitura desta sessão?'))
  $('reset').onclick=()=>{if(confirmReplace()){tape=empty();wav=null;refresh()}}
  $('open').onclick=()=>$('file').click()
  $('file').onchange=e=>{
    const f=e.target.files[0];e.target.value=''
    if(f&&confirmReplace())run(async()=>{
      check(f.size<=32768)
      const data=JSON.parse(await f.text());check(data?.turns?.length>0)
      return verify(data)
    })
  }
  refresh()
  return ()=>{disposed=true;window.removeEventListener('room73-play',stop);audio.onended=null;stop();host.replaceChildren()}
}
globalThis.Resonator73=Object.freeze({mount,empty,append,verify,perform,accepts,headOf,opening,score})
})()
