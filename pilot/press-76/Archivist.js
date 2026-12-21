module.exports = function (id,lang) {
  const pt=lang==='pt', t=(a,b)=>pt?b:a
  let bg='cream', layers=[]
  const paper='#fff1d6',dark='#101412',red='#ed4025', blue='#173cd7', white='#ffffff'
  const line=(color,pen,...points)=>{
    let xs=points.filter((_,i)=>!(i%2)),ys=points.filter((_,i)=>i%2)
    const x=(Math.max(...xs)+Math.min(...xs))/2,y=(Math.max(...ys)+Math.min(...ys))/2
    layers.push({kind:'ink',value:'',x,y,size:1080,angle:0,color,pen,path:points.map((p,i)=>Math.round((p-(i%2?y:x))*10)/10)})
  }
  const ellipse=(x,y,a,b,s=0,e=2*Math.PI,n=54)=>Array.from({length:n+1},(_,i)=>[x+a*Math.cos(s+(e-s)*i/n),y+b*Math.sin(s+(e-s)*i/n)]).flat()
  const dot=(x,y,d,c)=>line(c,d,x,y)
  const bar=(x,y,size,color,angle=0)=>layers.push({kind:'mark',value:'bar',x,y,size,angle,color})
  const txt=(value,x,y,size,color=dark,font='Barlow',angle=0,box)=>layers.push({kind:'text',value,x,y,size,angle,font,color,...box&&{box}})
  const img=(value,x,y,size,angle=0)=>layers.push({kind:'image',value:'ct:'+value,x,y,size,angle})
  const post=(detail,angle,note,card='original')=>({scene:{ratio:'square',bg,fry:0,layers},detail,angle,note,card})
  const back=c=>{for(let i=0;i<4;i++)bar(540,140+i*275,1440,c)}
  switch(id){
    case 'pull':{
      bg='black'
      const sent='#165441',gray='#a5cabe'
      line('#242e2e',180,-30,55,1120,55)
      line(white,9,86,49,62,74,86,99)
      dot(194,73,106,'#637b7b')
      dot(194,56,38,'#d9e2e1')
      line('#d9e2e1',29,174,98,192,92,214,98)
      txt(t('My boss','Chefe'),pt?383:421,77,66,white,'Sans')
      for(let j=0;j<3;j++){
        let y=263+144*j
        line(sent,125,352,y,961,y)
        line(gray,6,...ellipse(364,y,26,26),345,y-18,383,y+18)
        txt(t('You deleted this message','Mensagem apagada'),700,y,pt?54:46,gray,'Book')
      }
      line(sent,124,pt?355:476,701,963,701)
      txt(t('see you monday','segunda eu abro a loja'),pt?656:716,701,pt?57:62,white,'Sans')
      line('#303b3e',158,122,912,pt?829:855,912)
      txt(t('saw it on my watch','li tudo no relógio'),pt?475:490,912,pt?86:79,white,'Sans')
      return post(t('thought they pulled','achou que tirou'),t('Exit interview','Aviso prévio'),t('You have to infer just how fast I quit my job.','O pedido de demissão fica por conta de quem lê.'))
    }
    case 'sleep':{
      back('#f34b21')
      for(let i=0;i<16;i++){
        const x=i*67.5+4,y=(i%2)*67.5+4
        const ribbon=[]
        for(let j=0;j<11;j++)ribbon.push(x+(j%2?59:0),y+6*j,x+(j%2?0:59),y+6*j)
        line(dark,9,...ribbon)
      }
      txt(t('ENGINE AUDIO','ÁUDIO DO MOTOR'),540,278,pt?142:162,dark)
      line(dark,132,121,476,958,476,958,817,121,817,121,476)
      bar(540,559,932,dark)
      bar(540,742,932,dark)
      line('#303140',150,225,582,852,582)
      line('#15141a',112,223,584,862,584)
      for(const x of [218,862]){
        dot(x,583,162,paper)
        dot(x,583,123,dark)
        for(let i=0;i<6;i++){
          const a=i*Math.PI/3
          line(paper,17,x+46*Math.cos(a),583+46*Math.sin(a),x+63*Math.cos(a),583+63*Math.sin(a))
        }
      }
      txt('V8',540,589,128,paper)
      for(const x of [112,965])for(const y of [467,827])dot(x,y,19,'#81837f')
      txt(t('you_DO_snore.m4a','olha_vc_roncando.m4a'),540,772,pt?65:75,dark,'Mono',-3,paper)
      txt(t('FROM MY WIFE','MINHA ESPOSA ENVIOU'),540,975,57,dark,'Mono')
      return post(t('soundtrack','trilha sonora'),t('Field recording','Som direto'),t('The filename has to sound like evidence from a marital dispute.','O nome do arquivo tem que soar como prova de DR.'))
    }
    case 'hats':{
      bg='black'
      const bone='#a6e8ee', dim='#457688', wash='#223a48'
      line(wash,162,341,422,454,422,658,448,780,434,757,539,555,529,381,538,314,430,261,291)
      line(dim,11,51,331,61,275,148,248,204,185,260,183,296,212,347,319,483,331,727,337,824,347,893,316,977,198,1006,204,995,277,952,344,880,415,886,527,841,643,880,765,771,766,760,728,791,702,737,603,698,564,589,601,449,646,397,639,380,716,378,765,263,765,280,723,306,707,277,603,232,531,212,382,100,377,51,331)
      line(bone,15,73,310,147,283,186,228,252,220,274,255,237,325,131,349,85,337,73,310)
      line(dim,9,179,222,215,158,270,123,282,220,323,188,295,289)
      line(bone,12,...ellipse(205,267,28,26))
      line(bone,7,100,337,105,319,119,335,127,317,138,335,154,317,168,332)
      line(dim,19,255,273,318,364,526,377,791,372,868,382,935,322,988,246)
      for(let i=0;i<14;i++)line(bone,14,336+i*39,350+(i%3)*4,341+i*39,388)
      line(bone,19,307,435,370,544,321,604,348,733,305,737)
      line(bone,22,796,428,742,512,812,597,803,649,835,738,789,740)
      line(dim,14,...ellipse(785,432,54,32))
      for(let i=0;i<4;i++)line(dim,10,...ellipse(357+33*i,488,58,104,-1.4,1.4))
      function hat(x,y,k){
        const path=(...a)=>a.map((v,i)=>i%2?y+v:x+k*v)
        line(white,10,...path(-52,28,-19,-55,3,-71,34,-69,68,-34,34,-39,52,28))
        line(white,11,...path(-56,28,55,28,55,54,-56,54,-56,28))
        dot(x+70*k,y-28,34,white)
      }
      hat(530,521,-1)
      hat(654,497,1)
      txt(t('R','D'),86,91,70,bone,'Mono')
      txt(t('FOUND BOTH.','ACHEI OS DOIS.'),540,918,pt?150:176,bone)
      return post(t('missing their Santa hats','sem gorro de Papai Noel'),t('Second opinion','Segunda opinião'),t('Those little white hats have to stay distinct from the ribs.','Os dois gorros brancos podem se confundir com as costelas.'))
    }
    case 'casting':{
      bg='black'
      const yel='#ffcf38'
      txt(t('RANGE','VERSATILIDADE'),540,155,pt?143:187,yel)
      for(let i=0;i<3;i++){
        const x=187+i*353
        bar(x,340,331,paper)
        bar(x,647,331,paper)
        for(let j=0;j<4;j++)bar(x,403+j*62,331,paper)
        img('penguin-punk',x,494,316)
        for(let j=0;j<4;j++)line(dark,21,x-136+j*78,332,x-99+j*78,332)
        bar(x,663,331,dark)
        txt(['01','02','03'][i],x,665,51,yel,'Mono')
      }
      txt(t('JOY','ALEGRIA'),187,807,pt?83:103,paper)
      txt(t('GRIEF','LUTO'),540,807,103,paper)
      txt(t('BRIDGE\nPENDING\nFOR 6H','BRIDGE\nPENDENTE\nHÁ 6H'),893,893,pt?72:78,paper)
      return post(t('submit their penguins','seleção de pinguins'),t('Screen test','Teste de elenco'),t('The third emotion is niche even for people who trade.','Até quem opera pode não conhecer a angústia de esperar a bridge.'))
    }
    case 'dive':{
      back('#92cefe')
      const darkblue='#0b2745'
      for(let i=0;i<3;i++){
        const x=[88,820,287][i],y=[90,399,602][i]
        line(white,35,x-32,y,x+128,y)
        dot(x+20,y-20,65,white)
        dot(x+61,y-11,53,white)
      }
      line(white,8,768,-10,627,197)
      line(white,6,846,21,693,214)
      line(white,6,474,298,245,580)
      line(darkblue,45,445,350,554,265,648,245,758,275)
      line(darkblue,40,579,256,551,160,644,131)
      line(darkblue,39,507,306,427,236,355,265)
      line(darkblue,39,583,267,631,341,724,374)
      line(red,59,438,285,520,223)
      dot(412,388,102,darkblue)
      line(white,26,363,392,405,419)
      bar(348,274,76,darkblue,-10)
      bar(540,715,1140,paper)
      bar(540,916,1140,paper)
      bar(540,1094,1140,paper)
      txt(t('How to open a parachute','Como abrir o paraquedas'),540,713,pt?89:87,darkblue)
      txt('1/47',541,884,207,red)
      txt(t('First, a little history.','Antes, um pouco de história.'),540,1018,pt?61:68,darkblue,'Book')
      return post(t('skydiving','saltar de paraquedas'),t('Long thread','Fio longo'),t('The last line needs a sliver of time before impact.','A última linha precisa de um tempinho antes do impacto.'))
    }
    case 'tap':{
      back('#004538')
      const ice='#fdf6d5', light='#80c8ab',amber='#ffb205'
      line(light,82,745,297,897,297,899,560,725,560)
      line(light,70,332,234,366,679,725,679,767,222,332,234)
      for(let i=0;i<3;i++)line(ice,156,391+152*i,218,417+125*i,557)
      line(amber,42,390,631,696,631)
      line(amber,42,389,609,696,609)
      line(ice,61,348,547,739,547)
      line(ice,126,322,222,772,222)
      for(let i=0;i<5;i++)dot(329+105*i,[166,123,155,139,170][i],157,ice)
      line(ice,74,324,208,301,385)
      line(ice,46,762,224,754,314)
      line('#eee6c8',7,416,176,454,157,487,168)
      line('#eee6c8',7,616,210,641,192,667,197)
      line(light,10,386,286,402,529)
      line(light,10,678,286,665,529)
      line(light,15,337,713,755,713)
      txt(t('i miss the','saudades do'),540,824,110,ice,'Book')
      txt(t('middleman','intermediário'),540,951,pt?156:178,ice)
      return post(t('self-service','tirar o próprio chope'),t('First pour','Primeiro chope'),t('The foam has to read as a terrible pour at a glance.','A espuma precisa entregar de cara que eu não sei tirar chope.'))
    }
    case 'cans':{
      const green='#23472b', silver='#b7c9c9', ink='#151a21', glare='#536372'
      txt(t('SELF CUSTODY','AUTOCUSTÓDIA'),540,136,pt?147:158,green)
      const can=(x,y,a,c)=>{
        function p(dx,dy){return [x+dx*Math.cos(a)-dy*Math.sin(a),y+dx*Math.sin(a)+dy*Math.cos(a)]}
        line(silver,153,...p(0,-42),...p(0,94))
        line(c,126,...p(0,-15),...p(0,106))
        const path=ellipse(0,-76,74,29).reduce((out,v,i,arr)=>i%2?out.concat(p(arr[i-1],v)):out,[])
        line(ink,10,...path)
        line(ink,24,...p(11,-76),...p(34,-76))
        line(white,11,...p(-39,-79),...p(-13,-79))
        line(paper,10,...p(-48,-19),...p(-30,50),...p(28,10))
      }
      can(388,417,-.6,red)
      can(559,353,.17,green)
      can(712,468,.74,blue)
      line(ink,148,291,550,482,604,733,598,800,542,840,782,789,916,282,909,241,792,291,570)
      for(let i=0;i<3;i++)line(ink,175,395+i*150,628,395+i*150,887)
      line(glare,24,274,587,347,743,451,814,346,708)
      line(glare,20,327,587,409,694)
      line(glare,17,754,688,809,585,788,713,719,855)
      line(glare,13,290,840,359,895,490,936)
      line(glare,10,699,917,818,846,823,799)
      line(glare,10,423,573,531,628,663,572)
      txt('100 L',553,790,128,paper,'Book',-7)
      return post(t('empty cans','latinhas'),t('Hardware wallet','Carteira física'),t('The bag gets the luxury treatment. The person who filled it stays off camera.','A sacola ganha pose de grife. Quem encheu a sacola ficou fora da foto.'))
    }
    case 'cash':{
      const green='#13774b'
      txt('50',540,227,404,dark,'Sans')
      txt('R  $  5  0',540,516,148,dark,'Mono')
      txt('0  5  R  $  5  0',540,676,84,dark,'Mono')
      line(red,8,93,761,987,761)
      txt(t('0.001 BTC','0,001 BTC'),540,822,53,'#e2d6bf','Mono')
      line(green,9,162,954,898,843,917,963,181,1074,162,954)
      txt(t('CLEARED TO RIDE','APTO PRA PILOTAR'),540,961,pt?87:94,green,'Barlow',-8.6)
      return post(t('see the banknote','conseguia ver'),t('Eye test','Exame de vista'),t('The last row is deliberately hard to read, especially outdoors.','A última linha é quase invisível de propósito, ainda mais no sol.'))
    }
  }
}
