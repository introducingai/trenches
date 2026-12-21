// Each take is an ordinary Studio project. Ink paths use their own local origins.
globalThis.CutsB75 = function(id, take, lang, anchor) {
  const layers = [], scene = { ratio:'square', bg:'cream', fry:0, layers }
  const t = (en, pt) => lang === 'pt' ? pt : en
  const k='#101412', w='#fff1d6', white='#ffffff', red='#fd372d', green='#59fa99'
  const blue='#1538b6', pink='#ffadd9', lemon='#fff142', grey='#9ba4ad'
  function put(kind,value,x,y,size,angle,opts) {
    layers.push({kind,value,x,y,size,angle,...opts})
  }
  function txt(v,x,y,s,color=k,font='Barlow',angle=0,box,stroke) {
    put('text',v,x,y,s,angle,{color,font,...(box?{box}:{}),...(stroke?{stroke}:{})})
  }
  function fact(x,y,width,max,color=k,font='Mono',angle=0,box) {
    const perChar=font==='Mono'?0.63:0.78
    txt(anchor,x,y,Math.min(max,Math.floor(width/(perChar*[...anchor].length))),color,font,angle,box)
  }
  function mark(v,x,y,s,color,angle=0) { put('mark',v,x,y,s,angle,{color}) }
  function pic(v,x,y,s,angle=0,flip=false) { put('image','ct:'+v,x,y,s,angle,{flip}) }
  function pen(path,width,color) {
    const cen=a=>(Math.min(...a)+Math.max(...a))/2
    const x=cen(path.filter((_,i)=>!(i%2))),y=cen(path.filter((_,i)=>i%2))
    put('ink','',x,y,1080,0,{pen:width,color,path:path.map((p,i)=>p-(i%2?y:x))})
  }
  function dot(x,y,r,c) { pen([x,y,x+.1,y],r,c) }
  if (id==='crop-the-dip' && take===0) {
    scene.bg='black'
    txt(t('THE CHART','O GRÁFICO'),242,87,83,w)
    for(let i=0;i<4;i++) pen([50,166+i*108,1030,166+i*108],3,'#2a3a38')
    pen([60,188,109,171,143,229,177,215,201,288,264,257,294,270,335,180,346,355,
      402,315,455,393,497,362,520,418,645,397,666,485,724,459,798,490,829,472,880,499,932,495],16,red)
    txt('−98%',804,256,132,red,'Mono',7)
    const rally=[88,996,237,913,405,957,631,795,728,873,981,716]
    pen(rally.map((p,i)=>i%2 ? 493+(p-996)/18 : 931+(p-88)/18),9,green)
    mark('ring',956,478,139,white)
    pen([884,493,59,694,1002,694,1005,532],5,white)
    txt(t('THE TWEET','O TUÍTE'),264,629,83,k,'Barlow',-4,white)
    pen(rally,32,green)
    fact(376,778,600,54,w)
  } else if (id==='crop-the-dip' && take===1) {
    scene.bg='casino'
    txt(t('LONG TERM HOLDER','HOLDER DE LONGO PRAZO'),540,103,t(113,90),white,'Barlow',0,null,k)
    pic('smug-orb',544,498,574,6)
    pic('reaction-speech-oval',269,385,435,-10)
    txt(t('still early','tá cedo'),270,360,65,k,'Sans',-10)
    txt(t('TIME IN POSITION','TEMPO NA POSIÇÃO'),540,830,45,white,'Mono',0,k)
    fact(540,962,904,130,k,'Barlow',-2,green)
  } else if (id==='crop-the-dip' && take===2) {
    // A microscopic piece of the rally gets an extravagant gilded frame.
    for(const [offset,col] of [[0,'#623a23'],[15,'#ecae43'],[31,'#9b5b25'],[43,'#ffd571']]){
      const l=94+offset,r=986-offset,u=74+offset,b=680-offset
      pen([l,u,r,u,r,b,l,b,l,u],21,col)
    }
    for(const x of [126,954])for(const y of [102,648]) {
      dot(x,y,67,'#845330');dot(x,y,46,'#ffdb8c')
    }
    pen([485,408,519,388,537,404,578,355,604,368],18,'#0fac68')
    txt(t('Recovery','Retomada'),540,782,91,k,'Book')
    fact(540,887,898,52,k,'Mono')
    txt(t('oil on exit liquidity','óleo sobre liquidez de saída'),540,984,47,k,'Mono')
  } else if (id==='farm-resume' && take===0) {
    mark('bar',540,81,1120,blue)
    txt(t('PAYSLIP','HOLERITE'),255,88,106,w)
    txt(t('MONTH 06','MÊS 06'),838,90,48,w,'Mono')
    pic('drawn-face',241,382,254)
    pen([92,229,388,229,388,519,92,519,92,229],5,k)
    txt(t('JOB TITLE','CARGO'),715,262,45,blue,'Mono')
    txt('FARMER',715,348,108)
    fact(718,468,547,57)
    pen([78,580,1002,580],6,k)
    txt(t('NET PAY','LÍQUIDO'),228,665,77,k)
    txt(t('0.00','0,00'),796,669,101,k,'Mono')
    pen([78,752,1002,752],6,k)
    txt(t('PAID IN EXPERIENCE','PAGO EM EXPERIÊNCIA'),533,901,102,red,'Barlow',-6)
    pen([42,863,982,764,1000,932,59,1031,42,863],11,red)
  } else if (id==='farm-resume' && take===1) {
    scene.bg='horizontal-split-grid'
    pic('penguin-blue-cap',246,316,391)
    fact(735,181,504,58,white,'Mono',0,blue)
    txt(t('what did I\nunlock?','o que eu\nliberei?'),736,361,66,k,'Sans')
    pic('trollface',839,812,353,-9,true)
    txt(t('CHECK-IN','O CHECK-IN'),344,682,102)
    txt('181',342,880,228,k,'Barlow',-5,lemon)
  } else if (id==='farm-resume' && take===2) {
    scene.bg='black'
    // An empty plate, with fork and knife.
    // Each rim hides the inner gap of the one below it.
    for(const [cy,radii,fill] of [[575,[270],'#49525a'],[554,[265],white],[554,[178],'#c4ccdc'],[554,[169,76],'#f6f6fc']]) {
      const path=[]
      for(const r of radii)for(let j=0;j<=80;j++){
        const a=j*Math.PI/40
        path.push(540+Math.round(r*Math.cos(a)),cy+Math.round(r*Math.sin(a)))
      }
      pen(path,160,fill)
    }
    pen([62,290,62,408,148,408,148,290],23,grey)
    pen([105,290,105,795],24,grey)
    pen([980,795,980,297,937,394,937,544,980,544],29,grey)
    txt(t('FARM TO TABLE','DO CAMPO À MESA'),540,96,104,lemon)
    txt('0 tokens',540,563,76,k,'Book',-6)
    fact(540,988,949,63,w)
  } else if (id==='two-key-trade' && take===0) {
    scene.bg='black'
    txt(t('Trade history','Histórico'),371,100,90,w,'Sans')
    fact(813,242,367,85,k,'Mono',4,green)
    for (let i=0;i<3;i++) {
      const y=418+i*236,c=[green,red,grey][i]
      pen([72,y-120,1005,y-120],3,'#3c4940')
      txt(['g','×','m'][i],199,y,148,c,'Mono')
      txt([t('open long','abri o long'),t('liquidated','liquidado'),t('sent','enviei')][i],710,y,75,c,'Mono')
    }
  } else if (id==='two-key-trade' && take===1) {
    mark('bar',540,102,1110,k)
    txt(t('MY WHOLE CAREER AT','MINHA VIDA NO'),540,99,t(98,84),w)
    fact(540,287,790,111,w,'Mono',-5,blue)
    for(const x of [235,844]) {
      pen([x-84,590,x+84,590,x+84,778,x-84,778,x-84,590],168,'#5c6376')
      pen([x-84,554,x+84,554,x+84,732,x-84,732,x-84,554,x+84,732],168,k)
      txt(x===235?'g':'m',x,628,237,white,'Mono')
    }
    mark('arrow',536,638,201,red)
    pic('crying-blonde',528,612,141,23)
    txt(t('liquidated in transit','liquidado no caminho'),538,973,67,k,'Book')
  } else if (id==='two-key-trade' && take===2) {
    scene.bg='heaven'
    txt(t('In loving memory','Saudades eternas'),540,111,90,white,'Book',0,null,'#45384e')
    pic('glasses-wojak',546,447,465,-7)
    pen([150,731,930,731,930,1001,150,1001,150,731,150,866,930,866],163,'#353644')
    fact(540,746,820,101,white,'Mono')
    txt(t('BORN  g     DIED  m','NASCEU  g   MORREU  m'),540,870,62,white,'Mono')
    txt(t('gone before send','partiu antes do bom dia'),540,993,49,w,'Book')
  } else if (id==='gas-headliner' && take===0) {
    scene.bg='black'
    txt(t('ONE NIGHT ONLY','ÚNICA APRESENTAÇÃO'),540,82,64,white,'Mono')
    txt(t('GAS','TAXA'),539,364,t(526,478),pink,'Barlow',-6)
    fact(539,745,948,226,k,'Barlow',-6,lemon)
    txt(t('opening act   /   $2 jpeg','abertura   /   jpeg de US$ 2'),540,986,48,white,'Mono')
  } else if (id==='gas-headliner' && take===1) {
    scene.bg='hell'
    pic('ape-stunt-helmet',400,651,808)
    pic('ape-stunt-helmet',911,919,168)
    txt(t('THE GAS','A TAXA'),366,106,143,w,'Barlow',0,null,k)
    fact(378,267,590,111,lemon,'Mono',0,k)
    txt(t('the art','a arte'),881,493,54,white,'Sans',-10,k)
    txt(t('$2','US$ 2'),902,588,67,white,'Mono',-10,k)
    mark('arrow',900,738,151,white,83)
  } else if (id==='gas-headliner' && take===2) {
    txt(t('I COLLECT GAS','COLECIONO TAXAS'),540,103,t(145,119))
    // A collectible inside a plastic sleeve. The bonus collectible is the tiny picture.
    pen([173,284,907,284,907,806,173,806,173,284],133,blue)
    pen([216,318,864,318,864,772,216,772,216,318,216,432,864,432,864,546,216,546,216,660,864,660],131,green)
    for(let i=0;i<10;i++)pen([221+i*64,271,194+i*64,320],13,blue)
    txt(t('GAS','TAXA'),542,454,116,blue,'Barlow')
    fact(538,617,632,168,blue,'Mono')
    txt('1 / 1',538,755,51,blue,'Mono')
    pic('blonde-elf',886,807,134,19)
    mark('ring',884,818,211,red)
    txt(t('comes with a $2 jpeg','vem um jpeg de US$ 2 de brinde'),540,979,t(70,55),k,'Sans')
  } else {
    throw new Error('Unknown floor study')
  }
  return scene
}
