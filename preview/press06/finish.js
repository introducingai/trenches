const oldFace=people.render,sourceCoast=land.render;let lastId,lastSvg;function oldCoast(i){if(i!==lastId){lastSvg=sourceCoast(i);lastId=i}return lastSvg}
const founders=new Set([6,9,43,3132])
function rng(id,salt){
 let state=(Math.imul(id,0x9e3779b1)^salt)>>>0
 return n=>{state^=state<<13;state^=state>>>17;state^=state<<5;return Math.floor((state>>>0)/4294967296*n)}
}
function setting(id){
 const r=rng(id,832088)
 return {place:['tidal pools','harbour','headland'][r(3)],sky:['moonlight','first light','rain'][r(3)]}
}
function finishFace(id){
 let svg=oldFace(id)
 if(founders.has(id))return svg
 const g=people.rows[id-1],k=g.kin,r=rng(id,9256),dark=k==='cowl'||k==='crest'
 const tone=['b77546','629989','ac7c89','6385ad'][r(4)]
 const shapes={
  anvil:'M295 236Q347 259 370 248L404 284Q333 288 295 236',
  fan:'M288 226L360 243Q388 248 404 287L330 269Z',
  spire:'M310 219Q383 245 404 288Q327 273 310 219',
  heart:'M309 244Q370 223 403 286Q343 298 309 244',
  hook:'M294 250Q368 222 403 284Q373 263 353 277Z',
  cowl:'M301 232Q384 223 404 287Q339 290 301 232',
  dome:'M300 238C325 248 377 230 403 290C380 271 346 294 300 238Z',
  crest:'M286 225L359 247 398 274 404 289Q356 287 286 225'
 }
 const gold=dark?'f2ad67':'a56342',cream=dark?'ffe1a1':'fff1d5'
 const line=(c,w,d)=>'<path fill="none" stroke="#'+c+'" stroke-width="'+w+'" d="'+d+'"/>'
 const fill=(c,d)=>'<path fill="#'+c+'" d="'+d+'"/>'
 let gaze='<g id="eyes">'+fill(gold,'M290 216Q389 205 413 286Q371 218 290 216M425 279Q438 226 468 228L458 239Z')
 gaze+=fill('100f1c',shapes[k]) +fill('15131f','M425 290Q438 244 468 244Q467 277 425 290')
 gaze+=line(cream,2,'M316 230Q373 219 402 272M431 263Q446 234 467 240')
 gaze+=line(tone,4,'M346 252Q341 264 360 271M448 260Q447 271 457 266')
 gaze+=fill(cream,'M350 253l6 -2 4 5 -5 5 -6 -3ZM451 257l6 -3 3 5 -6 4Z')
 gaze+=line(gold,2,'M320 269Q358 295 390 288M436 290L458 280')+'</g>'
 svg=svg.replace(/<g id="eyes">[\s\S]*?<\/g>/,()=>gaze)
 const glazes=['ffe3bd e9b991 99684c','ffebd1 dba98c 855260','f7dbbd bfa28f 826357','f6dcba d89668 89413a'][r(4)].split(' ')
 if(!dark)svg=svg.replace(/<g id="neck">[\s\S]*?<g id="eyes">/,s=>s.replace(/#(ffe3bd|ffe4be|d6a17a|d5a982|a56e51|936449)/ig,(_,c)=>'#'+glazes[['ffe3bd','ffe4be','d6a17a','d5a982','a56e51','936449'].indexOf(c.toLowerCase())>>1]))
 let detail=''
 if(k==='heart'||k==='hook'||k==='anvil'||k==='dome'){
  const start=k==='dome'?57:k==='anvil'?105:204
  for(let j=0;j<3;j++){
   const x=start+j*17,y=(k==='anvil'?144:128)+r(12)
   detail+=fill(tone,'M'+x+' '+y+'l19 4 7 -2 11 8 14 3 15 13 -25 -11 -5 1 -10 -9 -8 1Z')
  }
 }else if(k==='spire'||k==='fan')detail+=line('ffeacc',2,'M251 181L295 209 266 194M302 128L331 189 366 213')
 else detail+=line('cf9256',2,'M234 218Q271 167 324 173M239 225Q265 194 288 190')
 svg=svg.replace(/<g transform="translate\(397 262\)/,detail+'<g transform="translate(397 262)')
 const material=r(3)
 let threads='',buttons=''
 for(let j=0;j<30;j++){
  const x=89+r(93),y=550+r(68)
  threads+='M'+x+' '+y+(material===0?'l7 -4':material===1?'l2 6':'l3 2 3 -3')
 }
 for(const [x,y] of [[95,533],[136,553],[176,573]])buttons+=fill('201929','M'+x+' '+y+'l6 -5 6 6 -6 6Z')+line('f7d798',2,'M'+x+' '+y+'l6 -4 5 5')
 const seams=line('eebc88',1.2,threads)+line('281f32',2,'M78 524Q139 543 209 585M90 519L209 575')+buttons
 svg=svg.replace('<g id="trade">',seams+'<g id="trade">')
 return svg
}
