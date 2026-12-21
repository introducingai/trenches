'use strict'
module.exports=function(id,lang){
  const t=(e,p)=>lang==='pt'?p:e, layers=[], scene={ratio:'square',bg:'black',fry:0,layers}
  const W='#fffdfa',K='#101412',Y='#fff322',R='#fe2c29',B='#1379ff',C='#29f7fb',G='#22eb83'
  const put=(kind,value,x,y,size,angle,opts={})=>layers.push({kind,value,x,y,size,angle,...opts})
  const img=(v,x,y,s,a=0,props)=>put('image','ct:'+v,x,y,s,a,props)
  const txt=(v,x,y,s,color=W,font='Barlow',angle=0,box,stroke)=>put('text',v,x,y,s,angle,{font,color,...(box?{box}:{}),...(stroke?{stroke}:{})})
  const mark=(v,x,y,s,color,a=0)=>put('mark',v,x,y,s,a,{color})
  const ink=(color,pen,path)=>{
    const xs=path.filter((_,i)=>i%2===0),ys=path.filter((_,i)=>i%2===1)
    const x=Math.round((Math.min(...xs)+Math.max(...xs))/2),y=Math.round((Math.min(...ys)+Math.max(...ys))/2)
    put('ink','',x,y,1080,0,{color,pen,path:path.map((v,i)=>Math.round(v-(i%2?y:x)))})
  }
  const line=(color,pen,...points)=>ink(color,pen,points)
  const rect=(color,x,y,w,h,r=Math.min(15,w/2,h/2))=>{
    let p=[],n=Math.max(1,Math.ceil((h-2*r)/(1.65*r)))
    for(let i=0;i<=n;i++)p.push(x+r,y+r+(h-2*r)*i/n,x+w-r,y+r+(h-2*r)*i/n)
    p.push(x+r,y+h-r,x+r,y+r,x+w-r,y+r,x+w-r,y+h-r)
    ink(color,r*2,p)
  }
  const ellipse=(color,x,y,w,h,pen=0)=>{
    if(pen){const p=[];for(let i=0;i<=80;i++)p.push(x+w*Math.cos(i*Math.PI/40),y+h*Math.sin(i*Math.PI/40));ink(color,pen,p);return}
    const p=[]
    for(let i=-h;i<=h;i+=5){
      let r=w*Math.sqrt(Math.max(0,1-(i/h)**2));p.push(x-r,y+i,x+r,y+i)
    }ink(color,7,p)
  }
  const star=(x,y,s,c=W)=>line(c,s*.12,x,y-s,x+s*.12,y-s*.12,x+s*.74,y,x+s*.12,y+s*.12,x,y+s,x-s*.12,y+s*.12,x-s*.74,y,x-s*.12,y-s*.12,x,y-s)
  const done=(detail,angle,note,card='original')=>({scene,card,detail,angle,note})
  switch(id){
    case 'pull':{
      scene.bg='hell'
      // The foil rare survives the resignation.
      const a=-.24,local=(x,y)=>[375+x*Math.cos(a)-y*Math.sin(a),424+x*Math.sin(a)+y*Math.cos(a)]
      const foil=(c,p,w,h)=>{const q=[];for(let j=0;j<=40;j++)q.push(...local(-w,-h+j*h/20),...local(w,-h+j*h/20));ink(c,p,q)}
      foil(K,81,210,300);foil(Y,56,208,300);foil('#992bbb',57,182,272);foil('#22f0c9',55,164,253)
      img('trollface',366,388,365,-13)
      for(let i=-1;i<=1;i++)star(417+i*70,613-i*16,32,K)
      star(110,178,96);star(584,119,69,Y);star(157,526,43)
      img('crying-blonde',791,575,853,8)
      rect('#11593d',65,737,950,151,38)
      txt(t('go fuck yourself, boss','vai se foder, chefe'),485,812,72,W,'Sans')
      line(C,10,906,813,924,831,966,781);line(C,10,931,813,949,831,991,781)
      rect('#191820',-35,906,1150,236)
      txt(t('Delete for me','Apagar só pra mim'),540,986,79,'#ff5d66','Sans')
      return done(t('thought','achou'),t('Read receipts','Dois tiques azuis'),t('The tiny blue ticks have to carry a very expensive silence.','Os dois tiques azuis precisam dar conta de um silêncio bem caro.'))
    }
    case 'sleep':{
      rect('#222455',-30,-50,1150,1200)
      ellipse('#948ae8',551,618,526,336)
      ellipse('#cbc0ff',551,602,525,313)
      img('wojak',468,655,745,-72)
      // Checkered duvet.
      rect(W,-40,724,1170,426)
      for(let k=0;k<4;k++){
        let y=724+k*116
        for(let j=0;j<5;j++)rect(K,((j*2)+(k%2))*117-34,y,118,117,2)
      }
      txt(t('five more minutes','só mais 5 min'),540,111,110,W,'Sans',0,undefined,K)
      txt(t('i want the sequel','que sai o 2'),540,245,123,Y,'Barlow',-3,undefined,K)
      rect('#070a0f',495,775,554,243,36)
      line('#ff644e',15,650,770,857,770)
      txt('07:05',772,894,161,'#ff4435','Mono')
      return done(t('slept','dormiu'),t('Snooze button','Modo soneca'),t('The checkered quilt is the only clue that he is still racing.','Só a colcha quadriculada dá a pista de que a corrida continua.'))
    }
    case 'hats':{
      img('frog-dog',672,805,1400,0)
      for(const [x,y,s] of [[102,102,46],[900,84,41],[236,128,26],[894,298,27],[72,385,38],[944,523,51],[862,416,24]])star(x,y,s)
      for(let i=0;i<6;i++){
        const x=581-23*i+(i%2?18:-23),y=178+69*i,s=i%2?-1:1,r=.72+i*.049
        const hat=(c,w,...p)=>ink(c,w*r,p.map((v,j)=>j%2?y+v*r:x+s*v*r))
        hat('#92132e',55,-201,1,-127,-117,-53,-171,37,-194,149,-176,230,-106,287,-12)
        hat('#ef132c',79,-161,-19,-75,-147,34,-175,132,-161,216,-100,277,-28,161,-110,-27,-100,-106,-22,-10,-48,86,-64,169,-8,-29,-13)
        hat('#ff767a',16,-149,-62,-78,-142,-26,-153)
        hat('#21645f',78,-199,8,-60,2,77,15,203,11)
        hat(W,69,-202,0,-60,-8,77,6,204,1)
        hat(W,85,283,-15)
      }
      txt(t('FOUND THE WHALE','ACHEI A BALEIA'),540,975,144,W,'Impact',0,undefined,K)
      return done(t('Santa hats','gorro de Papai Noel'),t('Hat concentration','Concentração de gorros'),t('The whale joke needs a reader who knows CT slang.','A baleia faz mais sentido pra quem já fala a língua do CT.'))
    }
    case 'casting':{
      rect('#ef324e',-25,527,1160,599)
      img('penguin-punk',481,762,1530,8)
      rect('#ffd5dd',-20,89,1150,422)
      img('penguin-punk',521,241,466,-5)
      rect(K,-20,-20,1130,165)
      txt(t('can you cry on cue?','chora sob comando?'),540,69,86,W,'Sans')
      rect(K,-12,431,1130,122)
      txt(t('*opens wallet*','*abre a carteira*'),540,490,73,Y,'Book')
      mark('tear',287,922,220,C,4);mark('tear',787,925,244,C,-6)
      line(W,17,259,955,262,976,277,992);line(W,17,758,959,761,981,779,996)
      return done(t('chance to appear','seleção'),t('Method acting','Ator de método'),t('The zoom has to beat the familiar wallet gag to the laugh.','O zoom precisa salvar uma piada de carteira que já rodou bastante.'))
    }
    case 'dive':{
      scene.bg='heaven'
      for(let i=0;i<9;i++){
        const x=(i*143)%1080,y=(i*269)%650
        line(W,8,x,y,x-37,y+183)
      }
      img('ape-stunt-helmet',715,823,1005,15)
      line(K,30,1160,266,636,212,310,252,225,365)
      line(W,15,1160,266,636,212,310,252,225,365)
      line('#611a10',66,227,362,81,550,107,606,345,651,388,601,227,362)
      line(R,47,227,362,81,550,107,606,345,651,388,601,227,362)
      line('#ff9480',8,221,368,80,549,102,595)
      mark('arrow',204,766,211,R,99)
      txt(t('PULL TO','PUXE PRA'),540,103,179,W,'Impact',0,undefined,K)
      txt(t('REFRESH','ATUALIZAR'),540,960,195,Y,'Impact',0,undefined,K)
      return done(t('scrolling X','rolando o feed'),t('Ripcord','Cordinha'),t('The red handle has to read as a parachute release in a single glance.','Se a alça vermelha não parecer de paraquedas de cara, a queda perde a graça.'))
    }
    case 'tap':{
      rect('#71ccc1',-40,-40,1160,1170)
      img('derp-stare',764,480,884,16)
      const beer='#f6a80b',foam='#fffdf2'
      line('#581e08',88,481,779,617,753,703,878,627,971,522,996)
      line(foam,56,481,779,617,753,703,878,627,971,522,996)
      line('#542308',69,36,662,445,548,574,992,167,1105,36,662)
      line(foam,46,36,662,445,548,574,992,167,1105,36,662)
      line(beer,95,106,701,208,1028,494,945,397,627,189,715,250,932,383,907,356,721,282,787,291,891)
      line('#e65a00',34,385,691,457,936);line('#ffda4e',52,234,738,308,999)
      line(beer,133,92,664,237,494,358,397,501,347,693,383,872,503,1151,908)
      line(beer,122,85,629,237,462,323,439,520,337,692,403,819,467,1077,746)
      line(foam,103,37,666,85,560,128,538,222,425,310,368,387,320,504,297,626,310,735,365,855,434,932,520,1110,755)
      for(const [x,y,p] of [[88,603,127],[26,549,126],[192,431,104],[354,297,117],[503,268,137],[790,359,112],[1010,572,112],[445,558,106],[87,670,136],[254,551,111],[317,532,124],[179,637,123]])line(foam,p,x,y)
      line(foam,58,172,604,216,762);line(foam,38,371,527,406,645)
      for(const [x,y,a] of [[71,361,-30],[929,320,42],[1044,438,53],[860,250,45]])mark('tear',x,y,92,foam,a)
      txt(t('slippage after','slippage depois'),540,104,118,K,'Sans',-3,foam)
      txt(t('3 beers','da 3ª'),751,924,171,W,'Impact',-7,K)
      return done(t('draft beer','chope'),t('Loose grip','Mão mole'),t('The joke trades a precise trading term for an extremely imprecise pour.','A espuma tem que explicar o trocadilho pra quem nunca ouviu falar de slippage.'))
    }
    case 'cans':{
      rect('#c9e777',-24,-35,1160,1190)
      img('glasses-wojak',475,569,1144,-9)
      rect('#92563f',-26,734,1150,410)
      line('#4e2a2a',17,0,742,1098,742)
      ellipse('#623332',758,998,294,39)
      rect('#85212d',671,550,249,433,55)
      rect('#e82f32',663,555,230,419,44)
      ellipse('#bbb8ba',794,957,122,32)
      ellipse('#e52c33',788,925,121,37)
      ellipse('#efecdf',787,554,120,33)
      ellipse('#959798',787,555,103,24)
      ellipse(K,826,555,42,16)
      line('#e3e1df',15,730,556,757,548,787,553,759,564,730,556)
      line('#ff9d77',23,689,601,687,782)
      txt('BTC',789,769,114,W,'Barlow',-14)
      star(946,523,81,Y);star(630,613,45,W);star(925,858,39,W)
      txt(t('you done drinking','já terminou de beber'),540,106,t(96,83),W,'Sans',0,K)
      txt(t('my bitcoin?','meu bitcoin?'),540,237,119,Y,'Barlow',-2,K)
      return done(t('empty cans','latinhas'),t('Last sip','Último gole'),t('The can risks looking like an actual crypto drink.','A lata corre o risco de parecer uma bebida cripto de verdade.'))
    }
    case 'cash':{
      scene.bg='cream'
      rect('#29765a',-40,-25,1160,1170)
      rect(W,44,36,992,1000,6)
      txt('R$50',550,224,402,K,'Barlow')
      const n=t('0.001 BTC','0,001 BTC')
      txt(n,540,479,123,K,'Mono')
      txt(n+'   '+n,540,598,64,K,'Mono')
      txt(n+'   '+n+'   '+n,540,677,43,K,'Mono')
      line('#e6462b',14,125,724,945,724)
      txt((n+'   ').repeat(4).trim(),540,768,32,K,'Mono')
      img('glasses-wojak',162,951,385,9)
      txt(t('just the top line, doc','só a primeira, doutor'),689,916,76,W,'Barlow',-5,K)
      return done(t('see the banknote','conseguia ver'),t('Eye exam','Exame de vista'),t('The tiny type is deliberate. If the second row vanishes too, the gag goes with it.','As letras miúdas são de propósito. Se a segunda linha sumir também, lá se vai a piada.'))
    }
    default:throw new Error(id)
  }
}
