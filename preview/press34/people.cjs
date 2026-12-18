const land={rows:[]},archive={},people=(()=>{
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
 windbreaker:'M42 542L160 474 265 523 344 566 418 490 562 542 542 575 420 536 349 607 159 512 72 566Z',
 jersey:'M45 549L135 486 171 491 143 627H108L129 520 58 572ZM445 495L533 530 563 600 497 549 483 627H442Z',
 whitesuit:'M158 464L195 411 343 557 403 465 474 494 433 517 471 536 344 625 178 533 209 518Z',
 patchwork:'M51 532L154 486 183 553 85 588ZM194 548L316 562 310 627H187ZM432 495L532 529 496 587 400 545Z',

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
  if(g.garment==='windbreaker')s+=L(t,5,'M47 551L159 484 348 588 420 515 548 564M352 542V627')+L(h,7,'M342 549V627','2 5')
 if(g.garment==='jersey')s+=L(t,8,'M56 517L141 483M70 522L155 489M477 494L544 526M467 500L538 534')+L(t,3,'M151 556L146 627M202 569V627M245 580V627M285 590V627')
 if(g.garment==='whitesuit')s+=P('fff1d5','M2 627L61 517 177 464 193 500 164 517 300 627ZM402 627L473 522 454 504 471 488 553 539 611 627Z',2)+L('bca484',4,'M60 543L93 627M115 491L186 611M494 529L486 574')+C(h,265,605,7)
 if(g.garment==='patchwork')s+=P(t,'M96 594L181 562 184 627H111ZM246 577L289 562 336 627H261Z')+L(iv,3,'M55 535L148 494 176 547 81 584ZM203 557L297 569 295 624H197ZM427 499L524 531 494 580 408 541Z','4 4')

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

const src="<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"1024\" height=\"1024\" viewBox=\"0 0 627 627\">\n<g id=\"paper\"><path fill=\"#FBE4C6\" d=\"M0 0H627V627H0Z\"/></g>\n<g id=\"orbit\">\n<ellipse cx=\"301\" cy=\"279\" rx=\"285\" ry=\"279\" fill=\"#131725\"/>\n<g stroke=\"#FDE8C8\" stroke-width=\"2\" fill=\"none\">\n<ellipse cx=\"304\" cy=\"268\" rx=\"237\" ry=\"249\"/><ellipse cx=\"319\" cy=\"276\" rx=\"201\" ry=\"214\"/></g>\n<path fill=\"#FAE0BE\" d=\"M306 19a6.2 6.2 0 1 0 12.4 0a6.2 6.2 0 1 0-12.4 0M496 138a7 7 0 1 0 14 0a7 7 0 1 0-14 0M532 274a9 9 0 1 0 18 0a9 9 0 1 0-18 0M460 445a6 6 0 1 0 12 0a6 6 0 1 0-12 0M150 435a6 6 0 1 0 12 0a6 6 0 1 0-12 0M119 323a7 7 0 1 0 14 0a7 7 0 1 0-14 0M61 277a7 7 0 1 0 14 0a7 7 0 1 0-14 0\"/>\n</g>\n<g id=\"rear-collar\">\n<path fill=\"#0A1120\" stroke=\"#15192B\" stroke-width=\"2\" d=\"M180 367Q184 350 258 352L354 413Q435 439 432 452L409 502 353 627H244Z\"/>\n<path fill=\"#A1C2AE\" d=\"M181 373Q174 353 258 352L257 357Q191 357 191 369C193 377 242 392 252 399Z\"/>\n<path fill=\"#152643\" d=\"M354 417L424 450 392 459 357 542Z\"/>\n<path fill=\"#A1C2AE\" d=\"M352 414Q425 440 430 449Q431 455 392 465L394 458 421 450Q397 435 353 420Z\"/>\n</g>\n<g id=\"neck\">\n<path fill=\"#F6DBBA\" stroke=\"#161928\" stroke-width=\"1.7\" d=\"M212 255Q248 291 253 313Q261 346 244 409L290 511 358 505Q356 456 368 389L320 296Z\"/>\n<path fill=\"#E2B98F\" d=\"M228 273L270 314 315 449 265 407Q270 343 253 311Z\"/>\n<path fill=\"#FFE6C4\" d=\"M266 316Q279 356 306 425L259 404Q269 353 266 316\"/>\n<path fill=\"#D8AE87\" d=\"M268 306Q313 378 347 442L341 470Q306 408 268 306\"/>\n<path fill=\"#986C51\" d=\"M296 345L365 392 346 445Q333 396 296 345\"/>\n<path fill=\"#161523\" d=\"M295 341L374 381 359 402Z\"/>\n<path fill=\"#2B283C\" d=\"M302 446L347 481 366 518 351 594 288 489Z\"/>\n<path fill=\"#101526\" d=\"M310 468L368 560 346 624Z\"/>\n</g>\n<g id=\"dome\">\n<path fill=\"#FFE4BE\" d=\"M40 168C8 123 30 82 85 64Q108 55 162 55C264 54 329 68 393 125C424 149 442 172 457 206Q462 217 474 232Q476 244 470 259Q470 288 462 300C444 324 434 349 418 393Q413 410 397 401Q345 369 297 346Q284 317 276 302Q234 280 221 263C190 223 140 213 86 191Q55 182 40 168\" stroke=\"#141929\" stroke-width=\"1.85\"/>\n<path fill=\"#FBE2C3\" d=\"M29 114C40 66 95 56 163 56C260 56 338 76 387 122L422 156 386 213Q298 185 188 156C128 151 42 167 29 114\"/>\n<path fill=\"#F5D8B4\" d=\"M29 116C46 157 132 135 215 163Q311 174 382 224C339 201 309 209 282 220Q250 170 120 160Q26 154 29 116\"/>\n<path fill=\"#D5A982\" d=\"M27 112C25 151 77 155 146 160C244 166 304 198 373 224L304 211Q264 169 143 160C209 169 261 185 268 231Q231 187 114 200C60 185 9 164 27 112\"/>\n<path fill=\"#E5B88D\" d=\"M39 163Q91 201 139 199C193 208 223 234 241 256Q255 268 278 286Q304 313 324 348Q277 283 230 273C180 216 131 215 84 192Q53 181 39 163\"/>\n<path fill=\"#C59470\" d=\"M41 139Q95 159 142 159Q263 175 268 234C241 209 181 203 119 197C201 196 249 226 265 262L288 293Q262 263 239 255Q213 225 145 209L80 186Q51 173 41 139\"/>\n<path fill=\"#DAAD83\" d=\"M38 139Q114 168 170 165C259 175 286 236 267 257Q249 210 140 199L90 198Q42 180 38 139\"/>\n<path fill=\"#936449\" d=\"M112 194C187 204 241 212 254 245L272 283Q240 259 209 232Q181 207 112 194\"/>\n<path fill=\"#F0C9A1\" d=\"M154 163C239 176 274 204 270 251Q284 266 302 271L379 301Q389 331 376 350Q383 376 397 400L298 344 278 300Q248 283 220 253L236 261 272 285C279 196 218 177 154 163\"/>\n<path fill=\"#D8AD84\" d=\"M270 254C296 285 356 290 368 347L387 391Q363 371 342 334L307 309Q274 286 270 254\"/>\n<path fill=\"#B58968\" d=\"M270 254Q297 276 312 285C335 300 346 324 359 348C329 310 292 312 270 254\"/>\n<path fill=\"#E5B88D\" d=\"M242 280Q269 289 294 334L311 352 298 344 277 303Z\"/>\n<path fill=\"#161522\" d=\"M235 276L278 302 298 346Q274 303 235 276\"/>\n<path fill=\"#FAD9B1\" d=\"M291 225Q308 246 354 254Q401 265 412 300L418 319 402 296Q356 291 330 276Q304 257 291 225\"/>\n<path fill=\"#DBB08B\" d=\"M266 180Q341 205 370 221Q397 237 409 272Q372 218 307 212Z\"/>\n<path fill=\"#DAAC83\" d=\"M299 222C310 213 364 206 399 248L382 233Q349 209 299 222\"/>\n<path fill=\"#AE7958\" d=\"M288 222C303 240 357 203 400 260Q416 288 417 326C406 269 379 241 321 241Z\"/>\n<path fill=\"#E3B98E\" d=\"M312 227C344 222 384 237 398 262L370 244 337 238Z\"/>\n<path fill=\"#B18060\" d=\"M299 239Q346 280 397 283L407 297Q341 298 299 239\"/>\n<path fill=\"#F1CCA7\" d=\"M302 243Q343 292 403 292L409 299Q346 307 302 243\"/>\n<path fill=\"#C08E69\" d=\"M461 213L444 248Q460 229 473 234Q470 228 461 213\"/>\n<path fill=\"#97694D\" d=\"M471 235Q444 235 430 302Q453 268 472 251Z\"/>\n<path fill=\"#DCB08B\" d=\"M473 233Q458 234 449 256L466 245 472 248Z\"/>\n<path fill=\"#D2A37E\" d=\"M431 303Q443 284 464 291L467 272Q436 275 431 303\"/>\n</g>\n<g id=\"eyes\">\n<path fill=\"#151321\" d=\"M300 238C325 248 377 230 403 290C380 271 346 294 300 238Z\"/>\n<path fill=\"#352738\" d=\"M311 246Q331 248 341 254Q331 257 355 275Q327 265 311 246\"/>\n<path fill=\"#090E1D\" d=\"M337 251Q381 247 399 285Q385 276 359 276Q341 269 337 251\"/>\n<path fill=\"#A2795A\" d=\"M352 271C340 251 352 251 365 258Q342 250 352 271\"/>\n<circle cx=\"357.8\" cy=\"259.3\" r=\"2.92\" fill=\"#FFEACA\"/><circle cx=\"351.5\" cy=\"257.7\" r=\"1.35\" fill=\"#F8C585\"/>\n<path fill=\"#161322\" d=\"M432 294Q444 256 471 249C466 297 443 272 432 294\"/>\n<path fill=\"#332835\" d=\"M436 286Q449 262 458 261Q451 280 436 286\"/>\n<circle cx=\"457.5\" cy=\"264\" r=\"2.05\" fill=\"#FFEACA\"/>\n<path stroke=\"#FCE9CF\" stroke-width=\"2\" fill=\"none\" d=\"M310 239C339 242 366 235 389 265M434 280Q452 247 469 249\"/>\n<path fill=\"#24161F\" d=\"M411 327Q415 319 419 332ZM423 332Q425 325 430 324L425 331Z\"/>\n<path fill=\"#352332\" d=\"M391 355Q400 355 411 350Q415 348 420 351Q424 347 431 355Q428 357 423 354L418 356 411 354 394 357Z\"/>\n<path fill=\"#A27558\" d=\"M402 362Q414 366 423 361Q417 374 402 362\"/>\n<path fill=\"#D9AC80\" d=\"M396 365L414 369 415 376Z\"/>\n</g>\n<g id=\"crown-veins\">\n<path fill=\"#8CAEA0\" d=\"M35 102L46 91 57 87 62 88 79 82 91 82 102 85 92 87 108 93 124 92 132 88 147 90 164 89 171 94 184 95 192 101 178 99 175 102 157 97 153 101 145 98 131 101 140 109 130 108 146 121 151 121 157 127 165 130 175 143 169 141 181 155 166 145 162 135 147 130 130 116 112 113 103 106 110 105 91 97 76 98 70 94 56 98 47 96Z\"/>\n<path fill=\"#668C85\" d=\"M51 96L76 86 88 88 80 91 101 93 111 99 120 97 126 109 104 100 95 100 78 95 64 95ZM108 108L122 110 137 119 129 117Z\"/>\n<path fill=\"#A6BCAA\" d=\"M150 65L177 67 185 72 193 70 212 76 220 75 253 87 256 93 246 90 269 104 286 107 303 113 293 113 322 132 304 125 312 136 336 159 308 139 304 128 277 116 259 105 242 109 216 96 231 99 225 91 204 82 207 80 183 74 177 70ZM163 96L200 104 215 116 192 106ZM216 119L240 134 247 136 264 159 248 149 246 142 234 139Z\"/>\n</g>\n<g id=\"mirror\">\n<path fill=\"#B18465\" d=\"M358 158Q349 193 370 218Q390 244 424 237L431 225Z\"/>\n<g transform=\"translate(404 187) rotate(-40)\">\n<ellipse fill=\"#101322\" rx=\"39.5\" ry=\"53.5\"/><ellipse fill=\"#D6B99A\" cx=\".6\" cy=\"-2\" rx=\"37\" ry=\"50\"/>\n<path fill=\"#8A7B72\" d=\"M-36 -17Q-40 8 -16 36L-24 41Q-39 28 -36 -17M3-51Q25-50 33-25L24-31 10-41Z\"/>\n<ellipse fill=\"#181A29\" cx=\"3\" cy=\"-1\" rx=\"31.6\" ry=\"45.3\"/>\n<ellipse fill=\"#898893\" cx=\"4\" cy=\"-2\" rx=\"29.8\" ry=\"43.3\"/>\n<path fill=\"#FEE8CC\" d=\"M-26 2L32-17Q36-1 31 5L-18 25ZM-14 30L29 10 27 13-13 32Z\"/>\n<path fill=\"#626777\" d=\"M-9 35L23 22Q12 47-9 35\"/>\n<path fill=\"none\" stroke=\"#F4DBC1\" stroke-width=\"1\" d=\"M-23-17L21-35M-19-13L-1-17M-9 37Q8 44 20 26\"/>\n</g></g>\n<g id=\"coat\">\n<path fill=\"#142344\" stroke=\"#0B1120\" stroke-width=\"2\" d=\"M0 627Q11 580 51 522Q100 497 177 476L182 372 307 425 326 538 349 617 397 461 429 453 410 502Q500 526 550 556L581 627Z\"/>\n<path fill=\"#0A162B\" d=\"M32 627L60 547 100 575 111 627ZM86 508L180 478 292 534 197 562 189 568 210 627H157Q138 554 86 508M344 627L409 502 397 542Q428 517 489 549L520 627Z\"/>\n<path fill=\"#1B3558\" d=\"M1 627Q17 570 51 523L77 544 55 549 25 627ZM57 627L71 553 101 577 137 627ZM532 627L552 563Q570 587 580 627ZM82 510Q110 493 178 476L187 480 96 516ZM403 501L474 524 478 537 409 509Z\"/>\n<path fill=\"#111C38\" d=\"M99 517Q152 486 181 485L271 536 180 561 193 627 158 627Q149 566 99 517M185 378L292 430 311 533 179 473Q187 439 185 378\"/>\n<path fill=\"#214263\" d=\"M182 374L201 453 196 478 178 474Q190 428 182 374M429 452L405 515 375 549 400 468Z\"/>\n<path fill=\"#0A1425\" d=\"M51 522Q122 547 162 627H136Q87 544 43 535ZM181 570L190 566 208 627H194ZM512 627L541 553 550 557 529 627Z\"/>\n<path fill=\"#86B3A5\" d=\"M182 367Q185 377 306 425L324 539 200 569 219 627H207L186 563 290 537 178 475 180 465 310 533 293 431 182 379ZM349 619L353 566 394 458 430 451 425 460 400 467 360 565ZM52 522L83 509Q112 522 134 550L112 561Q83 534 52 522M522 565L527 544 550 555 543 574Z\"/>\n<path fill=\"#C5D6BB\" d=\"M183 372L307 424 323 537 311 461 302 426ZM187 561L315 532 320 535 188 564ZM392 459L427 451 399 462 367 530Z\"/>\n<path fill=\"#132036\" d=\"M398 468L424 459 408 503 368 555Z\"/>\n<g fill=\"#0B1726\"><circle cx=\"267\" cy=\"455\" r=\"13\"/><circle cx=\"242\" cy=\"593\" r=\"15\"/><ellipse cx=\"81\" cy=\"522\" rx=\"9\" ry=\"5\"/><ellipse cx=\"111\" cy=\"542\" rx=\"9\" ry=\"7\"/></g>\n<g fill=\"#8FBCAA\" stroke=\"#D4D7BC\" stroke-width=\"1.4\"><circle cx=\"265\" cy=\"453\" r=\"11\"/><circle cx=\"240\" cy=\"591\" r=\"13\"/><ellipse cx=\"81\" cy=\"519\" rx=\"8\" ry=\"4\"/><ellipse cx=\"111\" cy=\"540\" rx=\"9\" ry=\"6\" transform=\"rotate(30 111 540)\"/><ellipse cx=\"537\" cy=\"557\" rx=\"7\" ry=\"4\" transform=\"rotate(35 537 557)\"/></g>\n</g>\n<g id=\"film\">\n<path fill=\"#121721\" stroke=\"#121421\" stroke-width=\"3\" d=\"M404 588C410 498 462 471 486 498C516 504 510 553 484 596L457 594Q495 531 478 511Q448 511 437 591Z\"/>\n<path fill=\"#F9E4C1\" d=\"M404 585C410 506 451 473 478 495L491 502C462 493 441 540 437 587Z\"/>\n<path stroke=\"#F9E3BF\" stroke-width=\"4\" fill=\"none\" d=\"M460 590Q490 545 484 510M484 592Q514 534 497 508\"/>\n<path stroke=\"#181A24\" stroke-width=\"4.8\" stroke-dasharray=\"8 5\" fill=\"none\" d=\"M410 586C418 522 444 483 474 495M432 589C440 535 459 498 486 500\"/>\n<path stroke=\"#F5D6AB\" fill=\"none\" stroke-dasharray=\"4 7\" stroke-width=\"3\" d=\"M490 505Q505 532 477 587M489 520Q492 550 468 585\"/>\n<path fill=\"#102343\" stroke=\"#9FBFAB\" stroke-width=\"6.5\" d=\"M384 630L388 586 502 591 499 630\"/>\n<path stroke=\"#DFDDBB\" stroke-width=\"2\" fill=\"none\" d=\"M385 583L503 588\"/>\n</g></svg>\n";const rows=(()=>{const {dict,codes}=require("./draw.json");return codes.map((s,i)=>({...Object.fromEntries(Object.keys(dict).map((k,j)=>[k,dict[k][parseInt(s[j],36)]])),trench:i+1}))})();function render(id){return portrait(rows[id-1],src)};return {rows,render}})();

function pair(id){
 if(!Number.isInteger(id)||id<1||id>4000)throw RangeError('Ticket')
 return {g:people.rows[id-1],t:land.rows[id-1],a:archive[id]}
}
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

people.render=finishFace


const previousBust=people.render
function tailor(id){
 const original=previousBust(id)
 if(id!==3132&&id!==43)return original
 const robe=id===3132
 const path=(c,d,w=0)=>'<path fill="'+(c?'#'+c:'none')+'" d="'+d+'"'+(w?' stroke="#201928" stroke-width="'+w+'"':'')+'/>'
 const line=(c,d,w=2)=>'<path fill="none" stroke="#'+c+'" stroke-width="'+w+'" d="'+d+'"/>'
 const brass=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="9" fill="#392235"/><circle cx="'+x+'" cy="'+(y-1)+'" r="7.7" fill="#CD9255"/>'+line('FFE6B4','M'+(x-6)+' '+y+'q1 -8 10 -7')
 const cut=original.indexOf('<g id="neck">')
 const start=original.lastIndexOf('<path',cut)
 const trade=original.indexOf('<g id="trade">')
 const end=original.indexOf('</g>',trade)+4
 let back=path('301B28','M158 462L175 368Q190 324 332 372L428 426L417 488Z',3)
 back+=line(robe?'FBC97F':'DF7950','M176 369Q192 328 325 372',6)
 let cloth=''
 if(robe){
 // One heavy ochre cloth, pulling across from the far shoulder.
 cloth+=path('A44924','M-6 640Q23 516 85 497Q135 480 172 450L198 430Q309 481 410 437Q436 469 499 488Q569 510 587 640Z',3)
 cloth+=path('D88B33','M-2 633Q32 508 88 500Q146 477 172 455Q216 517 374 511Q447 499 465 482Q550 498 578 635Z')
 cloth+=path('F6B74E','M18 579Q49 503 106 494L169 463Q197 498 269 512Q170 509 118 518Q62 519 18 579')
 cloth+=path('713023','M23 635Q72 503 112 512Q138 537 152 635H113Q112 549 97 533Q64 568 51 635Z')
 cloth+=path('B95928','M52 634L95 541L85 636M124 557Q156 581 180 634H149Z')
 cloth+=path('773425','M393 524Q483 484 510 501Q529 529 546 630H499Q512 554 498 520Z')
 cloth+=path('B45A29','M139 519Q253 555 459 503Q338 567 234 552L297 566Q380 560 465 518Q373 590 162 604Q264 578 251 568Z')
 cloth+=path('F1A83E','M159 617Q317 590 375 564Q310 615 237 629Z')
 cloth+=path('913721','M174 367Q185 403 302 437Q366 453 420 410Q433 444 408 494Q351 543 252 512Q195 490 166 449Q164 394 174 367Z',3)
 cloth+=path('C45B27','M170 398Q206 453 306 468L283 472Q370 495 422 425Q410 496 345 510Q230 519 170 431Z')
 cloth+=path('FFE1AF','M175 365Q183 399 302 433Q361 448 421 407L416 437Q373 475 309 458Q191 435 175 393Z',2)
 cloth+=path('D79760','M182 383Q230 423 333 443Q239 432 185 396ZM353 458L412 429Q398 451 353 458')
 cloth+=line('F09345','M183 443Q234 490 319 492M354 493Q394 483 406 464',3)
 }else{
 // Terracotta coat with a rolled facing and a strap that turns over the shoulder.
 cloth+=path('9E392A','M-5 637Q20 531 65 514Q118 493 165 456L204 403L334 476L407 422Q431 460 482 478Q577 504 600 640Z',3)
 cloth+=path('C45531','M3 629Q34 515 91 509L169 460L304 549L405 455Q439 474 483 488Q563 510 590 631Z')
 cloth+=path('E5834D','M16 594Q36 518 105 505L156 476L187 514Q70 498 16 594M414 464L526 507Q441 486 408 499Z')
 cloth+=path('702331','M16 632Q71 521 102 525Q135 564 137 633H105L93 549L46 635M486 633Q484 564 521 508Q548 530 565 632H540L523 544L512 634Z')
 cloth+=path('8E3129','M154 474L325 618L426 470L346 629H272ZM174 572L243 632H211Z')
 cloth+=path('302132','M173 379Q234 413 334 475L407 425L404 461L311 568L174 443Z',2)
 cloth+=path('FAD9A9','M176 369Q195 401 334 473L311 504Q187 419 176 392Z')
 cloth+=path('AB412C','M175 367Q175 404 318 497L292 534L153 444Z',3)
 cloth+=path('DF7040','M174 388Q196 432 295 495L280 515L166 439Z')
 cloth+=path('702735','M406 412L428 458Q354 529 293 639L221 632Q323 526 406 412Z',3)
 cloth+=path('DD6438','M410 425L418 457Q344 534 279 630H231Z')
 cloth+=path('FFE2AD','M401 406L410 426Q309 547 234 627H211Q301 523 401 406Z',2)
 cloth+=path('173733','M55 520Q98 489 147 479L244 639H176Q115 529 101 537L75 550Z',3)
 cloth+=path('38645A','M62 520L145 483L159 508Q130 498 75 541Z')
 cloth+=line('D99D63','M144 553L183 530L205 563L165 586Z',7)
 cloth+=brass(101,515)+brass(309,613)
 }
 let tools=original.slice(trade,original.indexOf('<path fill="#171526" d="M355',trade))
 if(robe){
 tools+=path('713021','M507 430Q514 404 545 379L522 445Z')+path('FFAC57','M505 423Q513 403 532 391Q514 412 512 427Z')
 tools+=line('FFF3CE','M478 503L504 445',5)+line('714439','M470 506L494 515M473 500L497 509M500 443L523 451',3)
 }else{
 tools+=path('D0955C','M451 505L484 446L493 448L470 505Z')
 tools+=path('B87D61','M486 529H517L511 554H481ZM480 588H513L509 618H477Z')
 tools+=line('FFF5CF','M405 512H516M411 534L413 551',4)
 }
 tools+=path(robe?'833623':'78302A','M351 638L374 562Q446 580 530 565L518 640Z',3)
 tools+=path(robe?'AC4A22':'AC4229','M365 636L377 575Q450 592 522 576L515 634Z')
 tools+=line(robe?'F5B454':'ED9664','M375 570Q450 586 526 571',5)+brass(396,599)+brass(502,599)+'</g>'
 return original.slice(0,start)+back+original.slice(cut,original.indexOf('<g id="costume">'))+'<g id="costume">'+cloth+'</g>'+tools+original.slice(end)
}
people.render=tailor


const baseline=people.render
people.render=function atelier(id){
 const svg=baseline(id)
 if(id!==43&&id!==3132)return svg
 const a=svg.indexOf('<g id="costume">'),b=svg.indexOf('<g id="trade">'),c=svg.indexOf('</g>',b)
 if(a<0||b<a||c<b)throw Error('Missing tailoring anchors')
 let cloth='<g id="costume">'
 const paint=(color,d,w=0)=>cloth+='<path fill="#'+color+'" d="'+d+'"'+(w?' stroke="#211925" stroke-width="'+w+'"':'')+'/>'
 const edge=(color,w,d,dash='')=>cloth+='<path fill="none" stroke="#'+color+'" stroke-width="'+w+'" d="'+d+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>'
 const pin=(x,y)=>{paint('372030','M'+x+' '+y+'m-9 2a9 9 0 1 0 18 0a9 9 0 1 0 -18 0');paint('D59B60','M'+x+' '+y+'m-8 0a8 8 0 1 0 16 0a8 8 0 1 0 -16 0');edge('FFEBBB',2,'M'+(x-6)+' '+y+'q2 -8 10 -6')}
 const robe=id===3132
 if(robe){
 // Sleeve head rolls away from the lit shoulder. Folds converge at the far tuck.
 paint('8E3822','M-8 638Q12 546 45 519C73 495 143 484 161 433L405 443C448 481 496 465 540 511Q566 543 587 638Z',3)
 paint('B85828','M-2 629Q36 507 68 520Q108 531 114 635Z')
 paint('E58434','M0 622Q19 542 54 523Q31 555 22 584L50 561L16 624Z')
 paint('60232A','M40 635Q72 566 68 527Q100 556 122 634H87L76 581Z')
 paint('CF7828','M47 520C91 494 130 487 171 451Q272 536 415 456Q460 477 499 489Q457 512 467 636H120Q106 529 47 520')
 paint('F5B04B','M53 518Q132 492 165 466Q206 515 333 518Q196 551 115 518L145 533Q92 512 53 518')
 paint('FCD48A','M68 513L154 480Q141 493 107 505Z')
 paint('A44220','M121 535Q220 568 431 491Q356 540 227 560L276 558Q230 574 161 574Q148 552 121 535')
 paint('F7A53A','M125 630Q274 584 403 529Q319 590 214 614L257 613L217 632Z')
 paint('763024','M260 635Q375 589 434 500Q384 591 359 637Z')
 paint('D4722D','M515 501Q553 526 577 630L544 588L550 627H501Q491 548 515 501')
 paint('622331','M153 469Q253 566 405 480L416 455L171 423Z')
 // A single soft, turned-back cowl. The front lip covers the throat.
 paint('9B3C23','M175 366C187 409 330 463 422 405L414 460C397 490 324 524 244 502Q198 489 152 448Z',2.6)
 paint('C75A26','M168 401Q228 466 373 458Q261 480 182 434Q230 482 351 477Q290 502 226 487L156 446Z')
 paint('EB8332','M166 416Q204 457 262 468Q204 463 163 435Z')
 paint('FFE2AD','M175 365C188 408 333 462 422 405L414 433C345 483 204 438 169 397Z',2)
 paint('D29660','M171 389Q211 427 309 443Q228 440 170 397ZM338 458Q392 443 418 418L413 433Q380 456 338 458')
 edge('FFF0CC',3,'M180 374Q207 412 302 433')
 edge('FFB05A',2,'M168 453Q221 498 268 499','5 5')
 }else{
 // Rear sleeve, fitted shell, turned facing, then leather over the nearer sleeve.
 paint('863030','M-8 640Q13 544 63 514C91 495 135 491 158 434L231 409L332 475L402 427Q427 464 482 478Q570 497 592 640Z',3)
 paint('B3452D','M-2 630Q31 517 76 519Q108 521 126 631Z')
 paint('DA6940','M3 613Q19 546 65 525L39 566L59 554Z')
 paint('592333','M27 635L72 555L50 618L83 590L66 633ZM82 527Q124 541 150 634H104Z')
 paint('C35231','M72 514Q125 494 167 461L308 555L426 464Q466 478 501 490Q460 533 466 633H146Q131 543 72 514')
 paint('E57843','M93 511L165 470L201 505L162 492L184 512Q133 501 93 511M418 471L490 489Q451 489 404 509Z')
 paint('732532','M145 476L306 582L425 462L300 638H258L287 584Z')
 paint('DA6039','M519 504Q556 523 582 622L548 578L560 633L509 627Z')
 paint('172431','M172 377Q235 416 340 479L392 431L312 552L166 433Z',2)
 paint('F9D9A6','M176 367Q188 403 339 478L319 499Q198 433 173 398Z')
 paint('91332B','M175 369Q182 405 319 498L277 549L151 440Z',3)
 paint('CE5530','M172 391Q202 432 306 497L286 516L183 439L232 490L157 437Z')
 edge('F3975E',3,'M174 389Q195 422 301 494')
 paint('1D3036','M400 410L430 461Q348 543 297 632H195Z',2)
 paint('B34329','M405 421L419 457Q327 557 273 637H211Z')
 paint('E57842','M407 433L412 452L277 608Z')
 paint('FFE0AB','M400 407L406 428Q321 532 231 630H207Q294 530 400 407Z',2)
 edge('E19961',2,'M420 466Q345 543 292 625','4 5')
 paint('161F2A','M42 530Q77 493 139 486Q201 546 243 636H169Q140 561 100 530L53 551Z',3)
 paint('295052','M52 527Q85 501 136 491Q194 557 227 631H181Q121 502 52 535Z')
 paint('54756A','M58 525Q102 496 136 494L154 516Q110 494 58 525')
 edge('B69973',1.6,'M66 526Q95 509 137 500Q186 556 217 625','4 4')
 edge('321B28',12,'M133 554L174 529L196 564L156 589Z')
 edge('DAA465',7,'M133 552L174 527L196 562L156 587Z')
 edge('FFE0A4',2,'M133 549L174 524L196 559')
 pin(99,512);pin(310,606)
 }
 return svg.slice(0,a)+cloth+'</g>'+svg.slice(b)
}


const pressEight=people.render
people.render=function model(id){
 let s=pressEight(id)
 if(id!==3132&&id!==43)return s
 const wide=id===3132
 const p=(c,d)=>'<path fill="#'+c+'" d="'+d+'"/>'
 const outline=(d)=>'<path fill="#E6B786" stroke="#20182A" stroke-width="2" d="'+d+'"/>'
 // The rear tendon turns out towards the shoulder. Drop the jaw shadow over it.
 const neck=outline(wide?'M223 266C276 329 249 391 219 424L326 495L369 391Z':'M225 267Q285 342 231 422L340 488L369 391Z')
 +p('BC7B53',wide?'M226 418Q269 386 251 314L303 431Z':'M244 414Q277 373 256 324L304 437Z')
 +p('FCD7A7',wide?'M228 418Q278 380 257 321Q283 367 326 447Z':'M245 423Q278 379 260 324Q290 402 326 466Z')
 +p('FFF0CD',wide?'M245 410Q266 383 265 351L284 417Z':'M262 415Q271 386 270 362L303 444Z')
 +p('A06349','M266 320C298 368 315 413 343 454L365 386Z')
 +p('693D37','M280 333L350 429L366 389Z')
 +p('291F2D','M246 289Q280 353 360 412L377 384Z')
 +p('FFD99F','M283 358Q328 436 344 449L337 458Z')
 s=s.replace(/<g id="neck">[\s\S]*?<\/g>/,()=>'<g id="neck">'+neck+'</g>')
 // Broad zygoma on Anvil, narrow swept plane on Fan.
 let relief=wide?
 p('F7CF99','M58 132C158 78 270 133 349 99Q287 133 216 137Q291 151 338 199C218 154 201 111 58 132')
 +p('FFEDC7','M142 118Q225 111 284 107Q227 129 142 118M329 154Q410 104 491 118Q423 119 385 178Z')
 +p('CD8556','M205 177Q277 192 306 226L265 233L230 252Z')
 +p('9A543B','M214 207Q258 215 278 251L227 232Z')
 +p('F7BD80','M222 236Q263 237 292 263L331 291Q260 277 222 236')
 +p('FFDFAC','M246 247Q295 260 326 294L288 278Z'):
 p('C18B65','M190 222Q256 233 309 273L277 270Z')
 +p('F4C491','M121 221L251 246L312 282L238 255Z')
 +p('FFEDC9','M224 249Q274 255 333 295L291 285Z')
 +p('B77953','M375 200L409 217L425 256Z')
 +p('F5BF83','M409 192L441 215L429 261Z')
 relief+=p('BB7850',wide?'M258 224Q341 186 399 258Q344 219 286 244Z':'M265 225Q332 197 395 256Q337 220 302 244Z')
 +p('784438','M282 230Q345 209 392 259Q344 231 307 247Z')
 +p('F8CE9A','M292 242Q323 273 398 291Q336 308 292 242')
 +p('FFF0C9','M301 250Q344 281 389 285Q352 300 301 250')
 +p('C88960','M303 269Q345 296 385 295L336 300Z')
 +p('FDE9C6','M364 208Q399 225 419 282Q395 243 364 208')
 +p('AC694A','M428 282Q434 233 466 225L470 236Q445 238 428 282')
 +p('FFECCB','M420 295Q427 259 444 246Q430 267 431 297Z')
 +p('985B44','M435 296Q459 290 466 268L456 299Z')
 +p('FDD5A4','M411 287L423 272L428 300L414 297Z')
 s=s.replace('<g transform="translate(397 262)',relief+'<g transform="translate(397 262)')
 s=s.replace('M300 238C325 248 377 230 403 290C380 271 346 294 300 238Z',wide?
 'M292 244C332 246 376 232 403 290C369 276 343 292 292 244Z':
 'M289 229C329 253 374 224 403 290C375 264 342 295 289 229Z')
 .replace('M310 239C339 242 366 235 389 265',wide?'M298 241Q369 231 390 262':'M291 225C333 246 365 226 389 263')
 .replace('M432 294Q444 256 471 249C466 297 443 272 432 294','M430 294Q444 253 472 247C467 298 443 274 430 294')
 // Carry the cheek turn through the mask without disturbing its fittings.
 const plane=p('45384A',wide?'M245 270Q308 305 365 306L314 318Z':'M246 269L310 300L368 306L319 311Z')
 +p('322B40','M309 318L343 316L392 384Z')
 +p('0C1326','M303 344L330 351L398 402Z')
 +p('494058','M414 314L449 310L421 376Z')
 +p('323047','M447 320L420 386L406 399Z')
 +p('64536A','M407 312L413 315L410 353Z')
 return s.replace('<path fill="none" stroke="#ffe3bd" stroke-width="2" d="M276',plane+'<path fill="none" stroke="#ffe3bd" stroke-width="2" d="M276')
}


const palettes={
 'chalk':['182f50 94cbb6 f7ddbb 091a32','e6ceb2 305775 985547 996f55','1b5758 e4b367 fbe6c7 092e3b'],
 'grey marl':['36416a dba76c 99bbc3 1a1b35','913c2c fbd7ad d88737 491f2b','532f4a d4a888 e8d2b6 2a1c34'],
 'ironstone':['c27e29 fce0b7 a3472d 783528','1f3650 e1ad64 b95736 0f1e31','b85132 f5d8ae 184542 74292b'],
 'ochre shale':['21524e d8a14d e8c7a5 102e32','a36a43 8bcbb0 212b43 68303a','c99a67 822f35 344764 80503c']
}
const cuts={highcoat:'high',strapcoat:'wrap',windbreaker:'band',jersey:'band',whitesuit:'high',patchwork:'band',cowlrobe:'cowl',wraprobe:'wrap',foldedcape:'high',poncho:'band',tabard:'band',splitrobe:'wrap',biasrobe:'wrap',stoledrape:'cowl'}
function dress(svg,g){
 const k=g.garment,soft=Object.keys(cuts).indexOf(k)>=6
 let [b,t,i,h]=palettes[g.bed][g.colourway.charCodeAt(0)-65].split(' ')
 if(k==='whitesuit')[b,t,i,h]=['ffedcf',b,t,'ba9679']
 const ink='161728',gold='dfad6d',iv='ffebc9'
 const mix=(a,z,f)=>a.match(/../g).map((v,j)=>Math.round(parseInt(v,16)*(1-f)+parseInt(z.slice(j*2,j*2+2),16)*f).toString(16).padStart(2,'0')).join('')
 const l=mix(b,iv,.23),d=mix(b,h,.61),u=mix(h,ink,.56)
 let s=''
 const P=(c,a,w=0)=>{s+='<path fill="#'+c+'" d="'+a+'"'+(w?' stroke="#'+ink+'" stroke-width="'+w+'"':'')+'/>'}
 const L=(c,w,a,f='')=>{s+='<path stroke="#'+c+'" fill="none" stroke-width="'+w+'" d="'+a+'"'+(f?' stroke-dasharray="'+f+'"':'')+'/>'}
 const pin=(x,y)=>{s+='<circle cx="'+x+'" cy="'+y+'" r="9" fill="#'+gold+'" stroke="#'+u+'" stroke-width="2"/>';L(iv,2,'M'+(x-6)+' '+y+'q2 -8 10 -6')}
 P(u,'M153 459L171 361Q200 328 330 372L421 422L412 475Z',2)
 L(t,5,'M172 362Q209 333 313 368')
 const rear=s;s='<g id="costume">'
 P(b,'M-6 635Q19 539 59 514C99 491 150 490 170 435L246 393L340 467L394 421Q426 466 488 480Q567 503 602 635Z',3)
 P(d,'M-3 632Q18 541 65 515Q118 526 138 632ZM491 634Q481 521 522 501Q568 533 596 634Z')
 P(h,'M25 634L69 537L57 601L82 573L71 634M82 532Q128 561 145 634H114ZM502 633L521 529L539 635Z')
 P(l,'M8 596Q28 529 79 508L155 471L191 497Q80 492 42 556L60 529ZM428 467L517 497Q464 484 409 495Z')
 P(d,'M132 629L112 539L176 624L156 559L230 635ZM482 521L457 635H389Z')
 P(u,'M158 448L248 408L355 472L405 441L314 577Z')
 if(soft){
 P(d,'M89 516Q320 587 465 477Q342 596 152 566L277 598Q151 589 89 516')
 P(l,'M85 510Q197 553 315 543Q204 566 85 510')
 }else{
 L(h,3,'M56 518Q107 527 141 631M522 502Q484 531 488 627')
 L(l,1.6,'M60 514Q112 521 147 629M515 501Q478 532 482 627','5 4')
 }
 switch(k){
 case 'highcoat':
 P(h,'M162 459L331 535L422 453L351 633H185L165 560L265 534Z',2)
 P(b,'M155 449L308 522L169 564L192 633H340L412 475L335 541Z')
 L(t,8,'M159 453L301 520L170 562L192 633M338 630L414 467')
 pin(215,586);pin(305,562);break
 case 'strapcoat':
 P(i,'M51 520L163 473L185 498L72 543Z',2);pin(91,517)
 L(t,5,'M169 632L414 469M193 632L425 476');pin(268,601);pin(333,554);break
 case 'jersey':
 P(h,'M67 515L152 478L182 490L157 631H122L132 511L55 540ZM446 478L528 500L567 555L494 514L483 632H449Z')
 L(t,6,'M56 513L146 475M65 522L156 482M456 474L531 504M451 481L517 507')
 L(l,2,'M188 504L179 628M223 530L219 628M259 547L257 628M297 560V628M337 561V628M376 535V628');break
 case 'windbreaker':
 P(i,'M13 574L139 490L340 566L439 477L557 533L583 592L448 518L345 608L145 530L7 603Z')
 L(t,8,'M16 568L137 488L341 564L437 476L553 531')
 L(u,12,'M343 509V633');L(iv,5,'M343 514V633','2 4');P(gold,'M337 553H350L354 579H334Z',2);break
 case 'whitesuit':
 P(t,'M167 442L342 557L427 455L365 632H269Z')
 P(iv,'M172 425L101 502L165 506L139 531L305 631L196 488ZM418 450L479 486L435 496L465 518L365 632Z',2)
 L(h,3,'M141 534L283 623M451 522L373 608');break
 case 'patchwork':
 P(i,'M64 516L153 489L191 551L105 593ZM227 571L331 553L342 633H239Z')
 P(t,'M6 605L73 563L96 628H1ZM422 502L475 480L533 510L500 556Z')
 L(iv,2.5,'M75 520L149 495L184 549L108 585ZM235 576L326 559L336 624H245ZM431 505L477 486L526 512L498 546Z','6 5');break
 case 'cowlrobe':
 P(h,'M165 459Q258 583 441 469Q347 563 177 547L262 530Z')
 P(l,'M110 633Q276 590 421 520Q317 604 210 632Z')
 P(d,'M253 632Q371 575 426 511L350 633Z');break
 case 'wraprobe':
 P(i,'M61 635Q244 557 417 454L461 477Q254 608 209 635Z')
 L(t,9,'M79 630Q251 557 419 458');L(h,4,'M212 628Q373 535 459 477');break
 case 'foldedcape':
 P(h,'M0 629L45 521L168 451L354 542L199 520L290 591L110 522Z',2)
 P(i,'M51 519L169 458L310 528L157 485Z')
 L(t,7,'M2 621L52 520L163 460L301 528');P(i,'M8 625Q31 535 51 520L167 465L124 544Z');P(t,'M44 535L159 473L135 501Z');P(d,'M49 554L120 519L89 562L19 618Z');pin(135,506);break
 case 'poncho':
 P(i,'M3 606L53 519Q294 677 541 510L592 627Q301 519 3 606')
 L(t,11,'M36 546Q293 704 559 542');L(h,6,'M28 556Q293 714 565 551','6 5');break
 case 'tabard':
 P(i,'M157 483L214 501L345 541L428 482L474 492L448 632H166Z',2)
 L(t,9,'M171 490L180 630M461 492L437 630M201 602H419');break
 case 'splitrobe':
 P(i,'M42 525Q100 498 157 472L268 537L177 628H131L143 512Z');L(t,6,'M59 519L147 491L169 513L155 627');
 P(u,'M110 628L310 515L468 629Z')
 P(i,'M163 473L322 541L252 634H151L276 555Z')
 L(t,7,'M152 469L310 543L243 630M421 471L326 545L389 629');break
 case 'biasrobe':
 P(i,'M69 510L133 480Q261 574 450 632H289Z')
 L(t,8,'M68 510Q175 578 296 629');L(h,4,'M119 491Q270 588 421 628');break
 case 'stoledrape':
 P(i,'M71 629Q84 500 175 453L232 504Q174 548 181 633ZM408 458Q495 477 552 628H476L398 505Z',2)
 L(t,9,'M84 628Q103 514 170 466M161 630Q149 560 209 502M421 477Q491 507 538 630');break
 }
 if(g.collar==='high'){
 P(b,'M170 359L302 416L346 570L395 445L427 433L409 482L351 622L292 527L166 469Z',3)
 P(d,'M176 374L206 477L286 515L173 465ZM343 586L400 451L414 448L353 605Z')
 L(t,8,'M169 359L302 416L345 578L395 445L426 434M166 468L291 526');pin(258,449)
 }else if(g.collar==='cowl'){
 P(b,'M170 362Q253 466 422 408L412 474Q310 556 153 451Z',3)
 P(d,'M165 405Q248 475 411 444Q339 491 213 451Q296 499 404 469Q260 535 158 447Z')
 P(t,'M170 362Q255 463 422 408L414 435Q260 484 165 395Z',2)
 L(l,3,'M176 424Q233 468 311 469')
 }else if(g.collar==='wrap'){
 P(h,'M171 365Q203 403 336 469L396 409L431 458L279 616L210 590L267 528L152 443Z',3)
 P(b,'M169 387L308 492L282 518L161 438ZM406 426L422 454L278 605L232 584Z')
 P(t,'M173 368Q196 399 335 467L315 487Q204 428 171 394ZM398 410L407 429L247 588L222 580Z')
 L(l,3,'M409 442L266 592')
 }else{
 P(h,'M170 375Q230 414 315 442L346 503L385 431L420 424L408 471L344 556L302 493L167 441Z',2)
 P(b,'M175 396L309 457L340 521L299 481L173 433Z')
 L(t,7,'M170 377Q222 410 315 443L346 509L386 433L419 425');pin(273,450)
 }
 if(g.overlay==='sash'){
 P(t,'M43 630Q245 553 441 469L477 489Q302 572 184 635Z',2)
 L(h,4,'M166 628L462 489')
 }else if(g.overlay==='straps'){
 P(u,'M38 532Q88 492 141 486Q209 556 250 635H181Q110 499 58 551ZM469 478L514 497L464 630H411Z',3)
 L(l,2,'M52 529Q93 501 137 495L235 629M498 497L446 627','5 4')
 L(gold,7,'M132 553L176 529L199 560L155 587Z');pin(99,512)
 }
 const cut=svg.indexOf('<g id="neck">'),a=svg.indexOf('<g id="costume">'),z=svg.indexOf('<g id="trade">'),end=svg.indexOf('</g>',z)
 const pocket=svg.indexOf('<path fill="#171526" d="M355',z)
 if(cut<0||a<cut||z<a||pocket<z||pocket>end)throw Error('layer mismatch '+g.trench)
 s+='</g>'+svg.slice(z,pocket)
 P(h,'M361 635L374 596Q454 603 522 587L517 636Z',2)
 P(b,'M372 633L378 607Q460 615 518 597L512 633Z')
 L(t,5,'M374 597Q457 606 521 588');pin(396,619)
 return svg.slice(0,svg.lastIndexOf('<path',cut))+rear+svg.slice(cut,a)+s+svg.slice(end)
}

const original11=people.render;people.render=id=>[6,9,43,3132].includes(id)?original11(id):dress(original11(id),people.rows[id-1])

function finish12(svg,g){
 const [base,t,i,shade]=palettes[g.bed][g.colourway.charCodeAt(0)-65].split(' ')
 const k=g.garment,b=k==='whitesuit'?'ffedcf':base,h=k==='whitesuit'?'c69e7a':shade
 const iv='ffedcb',ink='151525',gold='e7a45d'
 const p=(c,d,w=0)=>'<path fill="#'+c+'" d="'+d+'"'+(w?' stroke="#'+ink+'" stroke-width="'+w+'"':'')+'/>'
 const l=(c,w,d,dash='')=>'<path stroke="#'+c+'" stroke-width="'+w+'" fill="none" d="'+d+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>'
 const pin=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="6" fill="#'+gold+'" stroke="#'+ink+'" stroke-width="2"/>'+l(iv,2,'M'+(x-4)+' '+y+'q1 -6 7 -4')
 // Recut the outer shoulder. Keep sleeve layers below the neck and straps.
 if(k==='foldedcape')svg=svg.replace('M0 629L45 521L168 451L354 542L199 520L290 591L110 522Z','M0 635L0 526L168 451L354 542L199 520L290 591L110 522L35 635Z')
 const shells={
 patchwork:'M-9 628L17 519L79 479L154 470L170 435',
 jersey:'M-9 628L8 520L59 497L141 475L170 435',
 windbreaker:'M-9 628Q-2 520 29 494Q50 466 113 476L170 435',
 whitesuit:'M-9 628L42 491L159 457L170 435',
 strapcoat:'M-9 628L28 513L71 484L157 459L170 435',
 poncho:'M-9 628L-9 544Q65 495 170 435',
 foldedcape:'M-9 628L-9 523L148 449L170 435',
 stoledrape:'M-9 628Q6 517 95 489L170 435',
 tabard:'M-9 628L35 530Q83 505 170 435',
 biasrobe:'M-9 628Q11 548 37 527L170 435',
 wraprobe:'M-9 628Q42 500 98 492L170 435',
 splitrobe:'M-9 628L30 520L170 435',
 cowlrobe:'M-9 628Q17 511 88 491Q155 474 170 435'
 }
 let y=''
 if(shells[k])svg=svg.replace('M-6 635Q19 539 59 514C99 491 150 490 170 435',shells[k])
 if(k==='patchwork'){
 // Interlocking panels, lapped selvedge and hand repairs.
 const a=svg.indexOf('<path fill="#'+i+'" d="M64 516')
 const z=svg.indexOf('/>',svg.indexOf('M75 520',a))
 if(a<0||z<a)throw Error('patchwork anchor')
 y=p(h,'M1 585L20 519L80 480L139 472L186 555L116 584L100 628H40Z',2)
 +p(i,'M22 521L79 485L115 570L48 603Z',2)
 +p(t,'M86 484L141 477L182 548L122 568Z',2)
 +p(b,'M42 514L76 495L94 539L58 555Z',1.5)
 +p(i,'M174 584L244 559L266 630H187ZM440 489L483 483L538 512L510 552L421 533Z',2)
 +p(h,'M241 558L332 550L342 630H265Z')
 +l(iv,2,'M33 522L77 494L107 564L51 593ZM96 490L138 485L171 544L125 561ZM181 589L238 568L256 626M443 496L481 490L528 513L507 545L430 529Z','5 4')
 +l(ink,2,'M106 503l21 -7M110 511l22 -8M114 519l22 -8M118 527l22 -8M122 535l22 -8M126 543l22 -8')
 +l(gold,3,'M64 514l18 17M78 508l-10 27M275 582l24 20M297 580l-21 24')
 +pin(50,574)
 svg=svg.slice(0,a)+y+svg.slice(z+2)
 }else{
 if(k==='windbreaker')y=p(h,'M4 567Q11 462 99 478L144 485L44 509L80 507Z')+l(t,4,'M20 539Q32 485 94 484L69 497')
 if(k==='jersey')y=p(h,'M12 526L142 478L90 516L17 577Z')+l(t,5,'M18 526L125 486M25 535L89 510')
 if(k==='whitesuit')y=p(iv,'M5 604L46 493L153 461L99 506L59 509Z')+l(h,2,'M49 494L81 557L57 532')
 if(k==='foldedcape')y=p(h,'M0 524L158 448L52 531L0 626Z',2)+l(t,6,'M1 532L137 465')+p(i,'M0 544L79 503L0 570Z')
 if(k==='poncho')y=p(h,'M0 543L155 449L84 535L92 509Z')+l(t,4,'M0 549L124 476','7 4')
 if(k==='strapcoat')y=p(h,'M27 523L68 485L154 462L79 501Z')+pin(71,496)
 if(k==='stoledrape')y=l(t,5,'M13 585Q32 521 98 495','9 4')
 const anchor=svg.indexOf('M158 448L248');const slot=svg.lastIndexOf('<path',anchor);svg=svg.slice(0,slot)+y+svg.slice(slot)
 }
 const face=g.kin==='cowl'||g.kin==='crest',edge=face?'784938':'8796a5'
 const detail={
 pleated:l(edge,2,'M295 311L404 332L436 319M311 332L402 355L425 348M342 360L401 381L418 373'),
 bandana:l(iv,1.8,'M288 307Q350 334 447 313M314 347L399 394L415 384','3 4')+p(gold,'M313 322l7 6 -6 4 -7 -6ZM367 372l6 4 -5 3 -6 -4Z'),
 stitched:l(edge,2,'M400 305L396 396M414 308L411 389','3 4')+l(gold,2,'M399 318l13 15M399 350l12 16'),
 grill:l(ink,2,'M340 330L428 343M345 349L418 359')+pin(330,338),
 toothgrill:p('ffdc85','M344 326L427 339L423 345L347 334Z')+l('87512d',3,'M349 350L418 361'),
 riveted:l(gold,2,'M340 325L429 337L421 363L344 353Z')+pin(326,331),
 toothpick:l(gold,2,'M419 353L494 370')+l(iv,1.6,'M345 328L421 339')
 }
 const a=svg.indexOf('<g id="mask">'),z=svg.indexOf('</g>',a)
 const slash=svg.indexOf('M316 354',a)
 const pos=slash>a&&slash<z?svg.lastIndexOf('<path',slash):z
 if(a<0||!detail[g.mask])throw Error('mask anchor')
 const seam=p(face?'b88668':'35364e','M245 272L293 297L327 308L292 307Z')+l(edge,2,'M255 284L295 318L383 389M417 312L449 315L419 383')
 svg=svg.slice(0,pos)+seam+detail[g.mask]+svg.slice(pos)
 const hat={dish:l('9e6d4c',2,'M195 96Q231 118 282 72M224 90L234 105M251 79L262 89')+pin(229,41),shades:p('8ebfac','M279 181L298 178L311 197L302 197ZM369 168L383 165L396 181L386 185Z')+pin(352,170),mirror:l(iv,2,'M374 178Q370 150 396 151')}
 svg=svg.replace('<g id="mask">',(hat[g.headgear]||'')+'<g id="mask">')
 const tools={
 brush:l('704039',3,'M472 506L495 514M474 500L497 508M501 443L523 451')+p('ffb652','M506 421Q515 401 539 380L514 426Z'),
 pastepot:p('bf865f','M492 531H517L511 552H487ZM485 589H512L511 594H484Z')+l(iv,3,'M402 511H517M413 533V551'),
 blade:p('628585','M516 423L540 385L532 424L482 518Z')+l(iv,2,'M477 534L493 542M474 541L490 549M471 548L487 556'),
 filmloop:l('906349',2,'M399 573C416 427 588 443 495 591')+l(iv,2,'M411 579L430 580')
 }
 if(!tools[g.tool])throw Error('tool')
 return svg.replace('<path fill="#'+h+'" d="M361 635',tools[g.tool]+'<path fill="#'+h+'" d="M361 635')
}

const prior12=people.render;people.render=id=>[6,9,43,3132].includes(id)?prior12(id):finish12(prior12(id),people.rows[id-1])

module.exports=people