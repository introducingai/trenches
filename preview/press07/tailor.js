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
