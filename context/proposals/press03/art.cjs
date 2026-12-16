const ink='171526',iv='ffe3bd',sand='d6a17a',light='fff0d3',rust='b35133',mint='85d1af',red='F24723'
const P=(c,d,w=0)=>'<path fill="#'+c+'" d="'+d+'"'+(w?' stroke="#'+ink+'" stroke-width="'+w+'"':'')+'/>'
const L=(c,w,d,dash='')=>'<path fill="none" stroke="#'+c+'" stroke-width="'+w+'" d="'+d+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>'
const C=(c,x,y,r)=>'<circle fill="#'+c+'" cx="'+x+'" cy="'+y+'" r="'+r+'"/>'
const group=(name,s)=>'<g id="'+name+'">'+s+'</g>'
const palettes={
 'chalk':['182f50 94cbb6 f7ddbb 091a32','e6ceb2 305775 985547 996f55','1b5758 e4b367 fbe6c7 092e3b'],
 'grey marl':['36416a dba76c 99bbc3 1a1b35','913c2c fbd7ad d88737 491f2b','532f4a d4a888 e8d2b6 2a1c34'],
 'ironstone':['c27e29 fce0b7 a3472d 783528','1f3650 e1ad64 b95736 0f1e31','b85132 f5d8ae 184542 74292b'],
 'ochre shale':['21524e d8a14d e8c7a5 102e32','a36a43 8bcbb0 212b43 68303a','c99a67 822f35 344764 80503c']
}
function portrait(g,src){
const k=g.kin,dark=['crest','cowl'].includes(k),[body,trim,inner,shade]=palettes[g.bed][g.colourway.charCodeAt(0)-65].split(' ')
const part=(a,b)=>src.slice(src.indexOf('<g id="'+a+'"'),src.indexOf('<g id="'+b+'"'))
let s=src.slice(0,src.indexOf('<g id="orbit"'))
let back=C('161727',304,293,274)
for(let j=0;j<4;j++){
 const z=242-31*j
 const d=['M54 386L295 48 541 421 115 167 448 530 507 152 54 386','M58 291A246 246 0 1 0 550 291A246 246 0 1 0 58 291','M133 122H475V464H133Z','M135 110V480M183 83V510M231 73V522M279 64V534M327 66V532M375 73V522M423 86V510M471 110V480'][g.family]
 back+='<g transform="translate(304 293) scale('+(z/242).toFixed(3)+') translate(-304 -293)">'+L(j%2?'bd8860':trim,1.5,d)+'</g>'
}
for(let j=0;j<15;j++){
 let a=(j*24+g.trench%24)*Math.PI/180
 back+=C(j%3?trim:iv,Math.round(304+257*Math.cos(a)),Math.round(293+257*Math.sin(a)),j%3?2:4)
}
s+=group('disc',back)+P(shade,'M149 452L174 355Q272 339 429 426L415 515Z',3)+part('neck','dome')
const crown={
 hook:'M221 263C162 191 215 130 70 161C87 94 187 106 223 74C326 23 432 95 457 206',
 anvil:'M221 263C195 218 141 209 64 186Q0 155 62 125C145 81 228 116 301 88Q395 105 459 98Q529 96 556 146Q555 165 509 182L457 206',
 heart:'M221 263C181 216 95 171 155 93Q206 33 310 104C421 28 512 103 457 206',
 fan:'M221 263L74 239 114 207 66 177 113 163 87 121 152 119 130 78 210 99 201 50 273 76 292 45 348 95 365 83 435 147 457 206',
 spire:'M221 263L174 295 251 152 313 41 357 107 457 206',
 crest:'M221 263L177 188 54 132Q171 103 292 97L535 53Q444 152 457 206',
 cowl:'M221 263L142 247Q217 106 331 50L474 207 457 206'
}
let face=''
if(k==='dome')face=part('dome','eyes')
else{
 const base=dark?'624052':iv,mid=dark?'936071':sand,deep=dark?'331f39':'a56e51'
 face=P(base,crown[k]+'Q462 217 474 232Q476 244 470 259Q470 288 462 300C444 324 434 349 418 393Q413 410 397 401Q345 369 297 346L276 302Q234 280 221 263Z',2)
 face+=P(mid,'M221 263L192 181Q314 181 385 232Q326 206 280 224L297 267Q358 296 383 371L303 328Z')+P(deep,'M212 219Q278 236 285 275L353 337 273 292Z')+P(mid,'M279 284Q351 308 365 355L397 396 294 340Z')+P(deep,'M277 292L378 384 297 347Z')+P(dark?'d69e80':'f9cda3','M288 245Q336 297 390 290L416 329Q387 300 350 303Z')+P(deep,'M284 220Q382 193 414 290Q381 231 284 220M429 294Q436 231 471 231L468 251Z')+P(mid,'M431 302L465 278 445 308Z')
 if(k==='hook')face+=P(sand,'M70 161Q170 94 248 152L342 206Q254 164 221 232Q218 122 70 161')+P('99624b','M104 149Q214 129 215 216Q179 133 104 149')+L('b9815a',2,'M85 148Q162 104 247 130')
 if(k==='heart')face+=P(sand,'M150 111Q150 177 278 191Q229 204 206 239Q126 163 150 111')+L('754338',3,'M196 76Q284 61 315 183M309 105Q397 103 420 183','6 5')
 if(k==='anvil')face+=P('cc692e','M42 149Q159 128 260 207L219 258Q198 205 104 194ZM450 158L550 141 458 206Z')+P('8d3924','M69 163Q164 155 217 240Q155 193 69 163M472 177L537 150 466 193Z')+P('f1ba64','M65 141Q138 110 241 179Q136 143 65 141')
 if(k==='fan')for(let i=0;i<7;i++){
 const [x,y]=[[74,239],[66,177],[87,121],[130,78],[201,50],[292,45],[365,83]][i]
 face+=P(i%2?'e9bd8e':mint,'M'+x+' '+y+'l42 2L'+(270+i*28)+' '+(245-i*8)+'Z',1.4)+P(i%2?'ad7151':'326663','M'+x+' '+y+'L'+(248+i*28)+' '+(236-i*8)+'l22 9Z')
 }
 if(k==='spire')face+=P('eed2ac','M313 41L208 376 136 421Z',2)+P('b2724e','M272 136L187 384 156 406Z')+P(rust,'M313 41L333 146 376 180Z')
 if(k==='crest')face+=P('302137','M54 132Q227 122 535 53L388 148 351 228 238 189 221 263Z')+P('c17b29','M54 132L233 169 220 209ZM535 53L388 143 357 199 390 113Z')+L(iv,3,'M198 114Q267 112 315 202','3 6')
 if(k==='cowl')face+=P('155260','M152 263L326 49 474 207Q356 155 185 267L243 379Z',3)+P('347a78','M163 241L326 49 268 187Z')+P('0b283d','M179 251Q340 128 474 207Q340 180 216 269L246 359Z')+L(mint,3,'M155 254Q308 118 474 207')
}
const variants={heart:[1.06,1.16],hook:[.94,.88],fan:[1.03,.93],anvil:[1.1,1.04],crest:[1,.83],cowl:[1.02,1.03],spire:[.91,1.1],dome:[1,1]}
const [ex,ey]=variants[k]
const eyes=part('eyes','crown-veins').split('<path fill="#24161F"')[0]
const detail=dark?L('e8ac79',4,'M301 230Q390 197 412 282M429 281Q447 238 472 241')+L('c88859',2,'M321 254Q344 288 395 283'):L('fff2ce',2,'M298 231Q347 210 384 247M432 277Q442 248 467 241')
if(dark)s=s.replace(/<g id="neck">[\s\S]*?<\/g>/,v=>v.replace(/#(?:F6DBBA|FFE6C4|E2B98F|D8AE87|986C51)/g,x=>({'#F6DBBA':'#442d42','#FFE6C4':'#ad6f6c','#E2B98F':'#664052','#D8AE87':'#965764','#986C51':'#2b1c32'})[x]))
s+=group('anatomy',face+detail+'<g transform="translate(397 262) scale('+ex+' '+ey+') translate(-397 -262)">'+eyes+'</g></g>')
if(!g.mask)s+='<g><path fill="#24161F"'+part('eyes','crown-veins').split('<path fill="#24161F"')[1]
if(k==='anvil')s+=P('f4c38a','M68 136Q170 85 292 194Q147 118 68 136M352 177Q437 110 510 122Q434 128 424 206Z')+L('ae764a',2,'M210 106Q269 140 290 196M381 101Q409 142 413 170','2 5')
if(k==='fan')s+=L('fff1d3',2,'M102 129L264 220M165 93L294 204M226 63L344 185M303 56L376 152')

if(g.markings==='brow')s+=L(ink,5,'M307 203L320 222M325 202L338 221M342 201L355 222')
if(g.headgear==='mirror')s+=part('mirror','coat')
if(g.headgear==='shades')s+=P(ink,'M228 183L442 146 453 168 427 179Q385 237 353 190Q299 232 270 192Z',2)+P('42727e','M271 181L338 171Q324 208 289 197ZM362 168L427 157Q397 207 362 168')+L(light,3,'M288 186L324 178M374 174L411 164')
if(g.headgear==='dish')s+=L(ink,10,'M300 173L250 102')+L(sand,4,'M301 173L251 102')+C(ink,300,173,11)+C(iv,300,173,5)+P(sand,'M185 92Q214 155 304 53Z',3)+P(light,'M185 92Q196 56 304 53Q259 88 185 92',2)+L(ink,3,'M205 84L229 41 277 66')+C(ink,229,41,7)
s+=mask(g,dark)+coat(g,body,trim,shade,inner)+tool(g)
let seed=g.trench,grain=''
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)%627)
for(let j=0;j<270;j++)grain+='M'+rand()+' '+rand()+'l1 .4'
return s+L('bc8965',.65,grain)+'</svg>'
}
module.exports=portrait
function mask(g,dark){
 const k=g.mask
 if(!k)return ''
 const cloth=dark?'f2d2a8':k==='bandana'?'36565b':'22223a',seam=dark?ink:iv
 let s=P(cloth,'M232 260L296 292Q350 310 406 295L458 303 420 393 402 408 295 347 269 303Z',3)+P(dark?'c38f70':'101426','M241 270L308 315 403 402 294 346 268 302ZM413 306L458 303 420 393 402 407Z')+L(seam,2,'M276 290Q341 319 408 301L454 308','3 5')
 if(k==='pleated'||k==='bandana')s+=P(dark?'996652':'46536c','M290 309Q358 341 440 317L408 341ZM304 330L430 348 404 366ZM333 356L420 373 403 390Z')
 if(k==='bandana')s+=L(iv,2,'M339 330l13 -5 11 10 -11 6ZM377 355l11 -8 11 12 -11 6ZM397 321l12 -7 12 10 -12 8Z')
 if(k==='stitched')s+=L(seam,3,'M407 299L403 406M397 317l19 4M395 333l20 4M395 350l18 4M395 367l17 4M396 384l15 4')
 if(['grill','toothgrill','riveted','toothpick'].includes(k)){
 s+=P(k==='toothgrill'?'e1a340':seam,'M342 325L429 338 420 363 344 352Z',2)
 for(let j=0;j<5;j++)s+=k==='riveted'?C(cloth,350+j*16,338+j*2,3):L(k==='grill'?mint:cloth,k==='grill'?7:2,'M'+(352+j*15)+' '+(324+j*2)+'l-1 30')
 if(k==='toothpick')s+=L(ink,5,'M416 352L502 372')+L(light,2,'M416 352L502 372')
 }
 if(g.craft==='vandal')s+=P(red,'M316 354L459 308 444 331 328 367 354 353Z')
 return group('mask',s)
}
function coat(g,b,t,h,i){
 const style={
 highcoat:'M146 489L316 555 215 594 208 627H153L177 565Z',
 strapcoat:'M50 522L162 469 178 502 68 551ZM394 495L532 531 521 556 395 518Z',
 cowlrobe:'M61 525Q255 498 347 571L513 524Q433 612 208 577Z',
 wraprobe:'M132 627L431 475 465 499 236 627Z',
 foldedcape:'M32 535L153 478 280 607 135 560 99 626Z',
 splitrobe:'M115 493L230 590 223 627H175ZM389 581L532 534 483 627H392Z',
 poncho:'M67 521L318 584 513 524 325 619Z',
 tabard:'M156 482L231 521V627H165ZM392 508L435 506V627H397Z',
 stoledrape:'M110 491Q170 573 133 627H228Q232 556 159 472Z',
 biasrobe:'M84 627L386 490 475 505 147 627Z'
 }
 let s=P(b,'M0 627Q24 532 77 507L201 450 265 435 345 528 387 443 524 517Q583 539 617 627Z',3)+P(h,'M0 627L77 508 133 627ZM113 493L282 536 351 627 206 582ZM414 503L567 548 597 627H511Z')+P(i,style[g.garment],2)+L(t,4,'M15 590Q50 518 109 496M475 498L553 537')
 if(g.overlay==='sash')s+=P(t,'M99 627L443 486 480 510 216 627Z',2)
 if(g.overlay==='straps')s+=P(h,'M80 508L112 492 255 627H200ZM501 510L531 525 444 627H389Z',3)+L(t,7,'M120 558l43 -32 31 35 -45 32Z')
 if(g.collar==='high')s+=P(b,'M175 493L176 359 304 415 354 593 396 447 432 436 409 525 368 627H309L285 541Z',3)+L(t,10,'M173 362L302 416 354 598 397 446 431 439M171 493L283 539 206 560 214 627')+C(t,251,457,13)
 if(g.collar==='wrap')s+=P(b,'M160 457L221 380 343 512 391 420 430 465 306 603Z',3)+P(t,'M194 414L228 397 337 514 301 534ZM387 435L409 447 284 600 233 579Z')+P(h,'M210 466L302 532 264 540Z')
 if(g.collar==='band')s+=P(h,'M178 399L313 458 345 528 388 436 425 424 404 494 346 563 199 472Z',3)+L(t,6,'M181 402L311 459 345 528 388 437 424 426')
 if(g.collar==='cowl')s+=P(i,'M157 382Q253 464 420 421L414 498Q295 564 176 476Z',2)+P(t,'M157 382Q234 470 420 421L408 459Q228 498 164 424Z')+P(h,'M190 460Q310 525 411 469Q325 540 190 460')
 s+=L(t,1.4,'M26 610Q52 531 114 506M59 534L102 623M468 511Q578 545 592 616','3 5')+P(h,'M28 627Q36 559 65 548L50 627ZM531 627L547 556 575 627Z')
if(g.garment.endsWith('coat'))s+=P(h,'M49 520L123 483 141 506 62 541Z',2)+L(t,3,'M53 520L122 487')+C(t,113,501,7)+C(i,113,501,3)
return group('costume',s)
}
function tool(g){
 const k=g.tool
 let s=''
 if(k==='brush')s=P(ink,'M412 627L516 395 530 401 454 627Z')+P(sand,'M467 516L502 438 528 446 493 524Z',2)+P(red,'M501 438Q500 408 551 364L527 448Z',2)+L(light,3,'M486 496L506 446')
 if(k==='pastepot')s=P(sand,'M435 526L491 433 506 437 472 545Z',2)+P(iv,'M396 507H523L510 627H411Z',3)+P('c8a680','M402 527H518L504 545H407Z')+P(red,'M405 555H517L513 587H408Z')+L(ink,4,'M397 518H523')
 if(k==='filmloop')s=L(ink,32,'M410 602C415 445 568 453 480 606')+L(iv,19,'M410 602C415 445 568 453 480 606')+L(ink,8,'M410 602C415 445 568 453 480 606','4 4')+P(red,'M407 574L435 576 434 601 404 600Z')
 if(k==='blade')s=P('b1c5be','M427 627L513 414 547 366 537 426 458 627Z',3)+P(light,'M547 367L516 422 493 491 510 466Z')+L(ink,16,'M445 627L489 508')
 return group('trade',s+P(ink,'M355 627V586L516 599 510 627Z',2)+L(iv,4,'M355 627V586L516 599'))
}
