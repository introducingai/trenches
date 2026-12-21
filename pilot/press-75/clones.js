// Original Press 75 exercises. Only the art in the local studio palette is referenced.
globalThis.CutsC75 = function (id, take, lang, anchor) {
  const tr = (en, pt) => lang === 'pt' ? pt : en
  const paper = '#fff1d6', black = '#101412', blue = '#1e3fff', red = '#fa3518'
  const white = '#ffffff', gold = '#ffcc24', pink = '#ff80b9', mint = '#84fcca'
  const layers = []
  const scene = {ratio:'square', bg:'cream', fry:0, layers}
  function type(value, x, y, size, color=black, font='Barlow', angle=0, box, stroke) {
    layers.push({kind:'text', value, x, y, size, font, color, angle, ...(box && {box}), ...(stroke && {stroke})})
  }
  function quote(x, y, size, color, font, angle, box, width=940) {
    // In a remix the source may be wider than the title the artist originally set.
    const nominal = font==='Mono' ? [...anchor].length*.61 : [...anchor].reduce((n,c) =>
      n + (/[MW@%mw]/.test(c) ? 1.2 : /[A-Z]/.test(c) ? .9 : .65), 0)
    type(anchor, x, y, Math.min(size, Math.floor(width / Math.max(1, nominal))), color, font, angle, box)
  }
  function image(key, x, y, size, angle=0, flip=false) {
    layers.push({kind:'image', value:'ct:'+key, x, y, size, angle, flip})
  }
  function mark(value, x, y, size, color, angle=0) {
    layers.push({kind:'mark', value, x, y, size, color, angle})
  }
  function line(path, pen, color) {
    const mid = vals => (Math.max(...vals)+Math.min(...vals))/2
    const x = mid(path.filter((v,i)=>!(i%2))), y = mid(path.filter((v,i)=>i%2))
    layers.push({kind:'ink', value:'', angle:0, x, y, color, pen, size:1080,
      path:path.map((v,i)=>v-(i%2 ? y : x))})
  }
  function palm(x,y,z,leaves,trunk) {
    const draw = (points, pen, color) => line(points.map((v,i)=>Math.round(v*z+(i%2 ? y : x))), pen*z, color)
    draw([0,0,-11,47,-14,112,0,191,15,218], 26, trunk)
    draw([-144,48,-109,9,-61,-9,0,0,-44,-60,-100,-81,-140,-74], 24, leaves)
    draw([61,-99,24,-74,-1,-8,47,-46,108,-55,144,-36], 24, leaves)
    draw([-66,89,-50,42,0,0,54,3,102,23,130,62], 24, leaves)
    draw([0,0,44,46,52,90], 22, leaves)
  }
  function chair(x,y,s,c) {
    line([x-s*.36,y+s*.45,x-s*.3,y,x+s*.3,y,x+s*.36,y+s*.45],s*.088,c)
    line([x-s*.28,y-.32*s,x+s*.28,y-.32*s],s*.4,c)
  }

  if (id==='recursive-rsvp' && take===0) {
    scene.bg='heaven'
    type(tr('SURE, BRING A','PODE TRAZER'),540,94,113,white,'Barlow',0,null,black)
    quote(540,215,103,black,'Book',-4,white)
    for(let j=0;j<4;j++) {
      const width=[295,253,215,188][j]
      for(let i=0;i<=2*j;i++) image('blonde-elf',540+width*.81*(i-j),410+145*j,width,3*j-4*i,i%2===1)
    }
    type(tr('SHE CAN BRING ONE TOO','ELA TAMBÉM PODE'),540,987,96,white,'Barlow',0,null,black)
  }
  if (id==='recursive-rsvp' && take===1) {
    scene.bg='black'
    const table = (x,y,r,guests) => {
      line([x,y],170,paper)
      if(guests>16){
        const crowd=[]
        for(let i=0;i<=guests;i++) crowd.push(Math.round(x+120*Math.cos(i*2*Math.PI/guests)),Math.round(y+120*Math.sin(i*2*Math.PI/guests)))
        line(crowd,43,pink)
      } else for(let i=0;i<guests;i++) {
        const a=i*Math.PI*2/guests
        line([Math.round(x+Math.cos(a)*120),Math.round(y+Math.sin(a)*120)],44,pink)
      }
      type(r,x,y,53,black,'Book')
    }
    type(tr('Wedding seating','Plano de mesas'),540,112,105,paper,'Book')
    quote(540,229,66,pink,'Mono')
    for(const [i,n] of [1,2,4,8,16,32].entries()) table(210+330*(i%3),425+305*Math.floor(i/3),'+'+n,n)
    type(tr('WE NEED A STADIUM','ALUGA O MARACANÃ'),540,955,91,black,'Barlow',-4,mint)
  }
  if(id==='recursive-rsvp' && take===2) {
    mark('bar',540,54,1100,blue)
    type(tr('CATERING  /  FINAL COUNT','BUFÊ  /  FECHAMENTO'),540,85,50,white,'Mono')
    type(tr('AI WEDDING','CASAMENTO IA'),540,262,123)
    for(const [n,what] of [
      ['01',tr('Cake','Bolo')],['02',tr('Rings','Alianças')],['01',anchor]
    ].entries()) {
      type(what[0],160,414+105*n,62,blue,'Mono')
      if(n===2) quote(630,624,61,black,'Mono',0,null,692)
      else type(what[1],630,414+105*n,61,black,'Mono')
    }
    line([85,701,995,701],7,black)
    type(tr('SLICES OF CAKE','BEM-CASADOS'),540,788,69)
    type('18,446,744,073,709,551,616'.replaceAll(',',tr(',','.')),540,927,60,white,'Mono',-4,red)
  }

  if(id==='palm-alibi' && take===0) {
    type(tr('WANTED','PROCURA-SE'),540,114,163)
    for(let i=0;i<3;i++){
      const x=186+354*i
      line([x-76,314,x+76,314,x+76,422,x-76,422,x-76,544,x+76,544],168,'#84d9f6')
      line([x-69,584,x+69,584],178,'#2198d4')
      line([x-69,680,x+69,680],178,gold)
      palm(x,443,.86,'#125433','#6e392a')
      mark('ring',x,411,293,red,i*10)
      type(['LEME','COPA','IPANEMA'][i],x,718,49)
      type('10:04',x,824,60,black,'Mono')
    }
    quote(540,967,93,white,'Mono',-3,red)
  }
  if(id==='palm-alibi' && take===1) {
    scene.bg='black'
    line([0,600,1100,466],168,red)
    for(let i=0;i<3;i++) palm(197+345*i,500-i*41,.96,mint,pink)
    quote(540,127,106,paper,'Book')
    type(tr('WORLD TOUR','TURNÊ MUNDIAL'),540,256,119,black,'Barlow',-4,gold)
    for(const [i,beach] of ['LEME','COPA','IPANEMA'].entries()){
      type(beach,240,756+95*i,65,paper,'Barlow')
      type(tr('TONIGHT  9 PM','HOJE  21H'),753,756+95*i,53,mint,'Mono')
    }
  }
  if(id==='palm-alibi' && take===2) {
    scene.bg='beach'
    type(tr('WITNESS PROTECTION','PROTEÇÃO À TESTEMUNHA'),540,114,90,white,'Barlow',0,null,black)
    palm(281,480,1.42,'#164c2a','#744023')
    palm(797,480,1.42,'#164c2a','#744023')
    for(let x of [732,851])line([x-30,498,x+30,498],76,black)
    line([670,467,906,467],23,black)
    line([727,492,740,487],8,white)
    line([849,492,862,487],8,white)
    line([702,604,764,561,787,577,810,561,878,604],31,black)
    quote(540,867,80,black,'Mono',-3,paper)
    type(tr('NEW IDENTITY','OUTRO CPF'),540,987,98,white,'Barlow',0,null,black)
  }
  if(id==='human-intern' && take===0) {
    // A glass corner office inside a crosswalk verification challenge.
    mark('bar',540,76,1130,blue)
    type(tr('CHIEF TRAFFIC OFFICER','DIRETOR DE TRÂNSITO'),540,93,88,white)
    line([100,244,987,244,987,388,100,388],168,'#92cde2')
    for(const [x,h] of [[99,156],[204,96],[315,203],[401,138],[784,189],[888,119],[977,219]]){
      line([x,475,x,475-h],104,'#27455d')
    }
    line([99,546,982,546,982,677,99,677],168,'#555962')
    for(let i=0;i<6;i++)line([300+i*99,537,120+i*162,748],54,white)
    line([537,422,537,643],171,black)
    for(let j=0;j<3;j++)line([537,411+j*110],86,[red,gold,'#18cf76'][j])
    for(let x of [365,715])line([x,180,x,760],11,white)
    for(let y of [370,564])line([14,y,1066,y],11,white)
    for(let x of [30,381,731])line([x,584,x+20,607,x+50,572],16,blue)
    quote(540,760,68,white,'Mono',-5,blue)
    type(tr('THEY GAVE ME A CORNER OFFICE','GANHEI UMA SALA DE ESQUINA'),540,954,76)
  }
  if(id==='human-intern' && take===1) {
    mark('bar',540,65,1120,black)
    type(tr('THE BOTS GOT EQUITY','OS BOTS VIRARAM SÓCIOS'),540,95,tr(104,91),mint)
    quote(540,245,61,black,'Mono')
    image('glasses-wojak',559,624,599,-3)
    mark('bar',540,990,1090,gold)
    type(tr('I GOT LASER EYES','EU GANHEI OLHO DE LASER'),540,974,tr(109,83))
    mark('laser',831,649,528,red,17)
    mark('laser',1025,636,478,red,16)
  }
  if(id==='human-intern' && take===2) {
    // A promotion from a bicycle to a bus. Both are still in the test.
    type(tr('MY FIRST PROMOTION','MINHA PRIMEIRA PROMOÇÃO'),540,104,tr(100,88),white,'Barlow',0,blue)
    quote(540,236,60,blue,'Mono')
    for(const x of [265,809]) {
      line([x-204,330,x+204,330,x+204,744,x-204,744,x-204,330],7,black)
      line([x-179,355,x-148,388,x-101,334],23,red)
    }
    for(const x of [163,370]) {
      line([x,609],144,black)
      line([x,609],116,paper)
    }
    line([163,609,221,489,327,489,254,609,163,609,221,489,254,609],14,blue)
    line([370,609,313,443,348,443],16,blue)
    line([189,443,251,443,220,443,220,490],18,black)
    line([688,476,936,476,936,587,688,587,688,476],121,gold)
    line([648,565,977,565],16,black)
    for(const x of [679,769,858,949])line([x-15,483,x+15,483],58,black)
    for(const x of [710,903]){
      line([x,646],96,black)
      line([x,646],39,paper)
    }
    type('JR.',267,839,102,black,'Book')
    type('SR.',806,839,102,black,'Book')
    mark('arrow',535,841,220,red)
    type(tr('STILL ON PROBATION','AINDA NA EXPERIÊNCIA'),540,982,72,white,'Barlow',-3,red)
  }

  if(id==='empty-live' && take===0) {
    scene.bg='black'
    type(tr('DIGITAL DETOX','DETOX DIGITAL'),540,109,121,gold)
    type(tr('Class photo','Foto da turma'),540,259,92,paper,'Book')
    line([54,362,1026,362],5,gold)
    for(let row=0;row<3;row++){
      const n=6-row
      for(let j=0;j<n;j++)chair(Math.round((j+.5)*1080/n),469+150*row,105+row*35,['#954932','#c74e32',red][row])
    }
    quote(540,966,79,paper,'Mono',-2)
  }
  if(id==='empty-live' && take===1) {
    // A creator analytics sheet, with a zero made from the empty progress ring.
    type(tr('HOW TO LOG OFF','COMO FICAR OFF'),540,116,112)
    type(tr('MASTERCLASS  /  LIVE','AULA MAGNA  /  AO VIVO'),540,231,43,white,'Mono',0,red)
    const path=[]
    for(let i=0;i<=80;i++) {
      const a=i*Math.PI/40
      path.push(Math.round(540+242*Math.cos(a)),Math.round(575+242*Math.sin(a)))
    }
    line(path,72,blue)
    type('100%',540,556,154,blue)
    type(tr('PASS RATE','APROVAÇÃO'),540,668,55,blue,'Barlow')
    quote(540,961,79,black,'Mono')
  }
  if(id==='empty-live' && take===2) {
    scene.bg='jungle'
    image('penguin-blue-cap',519,616,605,7)
    mark('bar',540,76,1100,black)
    type(tr('TOUCH GRASS','VAI TOMAR UM SOL'),540,86,tr(95,85),white)
    quote(540,239,61,white,'Mono',3,red)
    type(tr('EVEN THE MOD LEFT','ATÉ O MOD SAIU'),540,947,105,white,'Barlow',0,null,black)
  }
  if(!layers.length) throw Error('Unknown Press 75 exercise')
  return scene
}
