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
