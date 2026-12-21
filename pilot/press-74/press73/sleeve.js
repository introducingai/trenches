// A self-contained cut. The WAV and the reply score stay byte-for-byte exportable.
globalThis.Sleeve73=(()=>{
 const html=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 function encode(a){const v=new Uint8Array(a);let s='';for(let k=0;k<v.length;k+=16384)s+=String.fromCharCode(...v.subarray(k,k+16384));return btoa(s)}
 async function press(image,credit,url,tape,lang){
  if(!/^data:image\/(?:png|webp|jpeg);base64,[a-z0-9+/]+=*$/i.test(image)||image.length>12e6||!tape?.turns?.length)throw Error('Missing cover or music')
  const r=await Resonator73.verify(tape),head=r.tape.turns.at(-1),link=Wire73.source(url),pt=lang==='pt',w='data:audio/wav;base64,'+encode(r.wav),t='data:application/json;base64,'+encode(new TextEncoder().encode(JSON.stringify(r.tape,null,2)))
  const n=k=>'#'+String(k).padStart(4,'0'),f=k=>(k/100).toFixed(2)+' Hz'
  return '<!doctype html><html lang="'+(pt?'pt-BR':'en')+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; media-src data:; style-src \'unsafe-inline\'"><title>'+html(credit)+' · The Trenches</title><style>*{box-sizing:border-box}body{background:#101310;color:#fff2da;max-width:720px;margin:auto;font:15px/1.4 monospace;padding:22px}b{color:#90ffbf}img{display:block;max-width:100%;max-height:57vh;margin:19px auto}h1{font:bold clamp(28px,5vw,52px)/1 Arial;margin:15px auto;overflow-wrap:anywhere}audio{width:100%}a{display:inline-block;padding:10px;color:#91fdbe}aside{word-break:break-all;font-size:12px;color:#a3b3a5}</style><b>THE TRENCHES &nbsp; / &nbsp; 73 &nbsp; / &nbsp; '+String(head.turn).padStart(2,'0')+'</b><h1>'+html(credit)+'</h1>'+n(head.from)+' · '+f(head.input)+' → '+n(head.room)+' · '+f(head.hz)+'<img alt="Cover" src="'+image+'"><audio controls loop src="'+w+'"></audio><p><a href="'+w+'" download="counterpoint.wav">WAV ↓</a><a href="'+t+'" download="counterpoint.json">'+(pt?'Partitura':'Score')+' ↓</a>'+(link?'<a href="'+html(link)+'" rel="noreferrer">X ↗</a>':'')+'</p><p>'+(pt?'Abra o JSON em Ressonância para responder à última nota.':'Open the score in Resonance to answer the last note.')+'</p><aside>WAV · SHA-256 &nbsp; '+head.wavSha256+'</aside></html>'
 }
 return {press}
})()
