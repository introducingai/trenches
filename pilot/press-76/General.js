module.exports=function(id,lang){
const pt=lang==='pt',tr=(a,b)=>pt?b:a,layers=[],K='#101412',W='#fff1d6',M='#a8ffd7',Y='#fff018',R='#f53728',B='#2263e6'
const add=(kind,value,x,y,size,angle,extra)=>layers.push({kind,value,x,y,size,angle,...extra})
const t=(v,x,y,s,c=K,font='Barlow',angle=0,box)=>add('text',v,x,y,s,angle,{font,color:c,...box&&{box}})
const img=(v,x,y,s,a=0)=>add('image','ct:'+v,x,y,s,a,{})
const ink=(c,pen,...p)=>{
 const xx=p.filter((_,i)=>i%2===0),yy=p.filter((_,i)=>i%2===1)
 const x=(Math.max(...xx)+Math.min(...xx))/2,y=(Math.max(...yy)+Math.min(...yy))/2
 add('ink','',x,y,1080,0,{color:c,pen,path:p.map((v,i)=>v-(i%2?y:x))})}
const dot=(x,y,s,c)=>ink(c,s,x,y)
const line=(y,c,pen=5,x=60,z=1020)=>ink(c,pen,x,y,z,y)
const result=(bg,detail,angle,note)=>({scene:{ratio:'square',bg,fry:0,layers},detail,angle,note,card:'original'})
switch(id){
case 'pull':{
 const bubble=(x,y,v,s=65)=>{ink(B,138,x,y,941,y);t(v,(x+941)/2,y,s,'#ffffff','Sans')}
 t(tr('Mom','Mãe'),540,88,68,W,'Sans')
 line(173,'#4a514d',4,0,1080)
 bubble(222,306,tr('mom you can retire','mãe pode se aposentar'))
 t(tr('Read 2m ago','Lida há 2 min'),844,430,40,'#b3bcb5','Mono')
 bubble(855,673,tr('mom','mãe'))
 bubble(335,865,tr('mom unretire','mãe desaposenta'),pt?67:77)
 return result('black',tr('thought','achou'),tr('Read receipts','Dois risquinhos'),tr('The empty space has to sell the two minutes of panic.','A graça depende de dar tempo de sentir o pânico entre as mensagens.'))
}
case 'sleep':{
 const plum='#a393ff',pink='#fc7396'
 for(let i=0;i<7;i++){let x=540+(i-3)*146;ink(plum,5,x,540,540+(i-3)*520,1080)}
 for(let y of [540,558,588,645,745,903])line(y,plum,5,0,1080)
 t(tr('DON’T WAKE HIM','NÃO ACORDA ELE'),540,135,121,W)
 t(tr('I WANT SPLIT SCREEN','QUERO TELA DIVIDIDA'),540,278,108,pink)
 t('1P',271,482,102,Y,'Mono');t('2P',810,482,102,Y,'Mono')
 img('ape-stunt-helmet',269,811,484,-6)
 img('ape-stunt-helmet',811,811,484,6);layers.at(-1).flip=true
 ink(K,18,541,387,541,1080);ink(W,7,541,387,541,1080)
 return result('black',tr('slept','dormiu'),tr('Player two','Jogador dois'),tr('The split screen spoils what player two is asking for.','A tela dividida entrega o pedido do jogador dois antes da hora.'))
}
case 'hats':{
 t(tr('FOUND THE DEV’S WALLET','ACHEI A CARTEIRA DO DEV'),540,115,93)
 const hat=(x,y)=>{
 ink(R,89,x-59,y+48,x-21,y-38,x+17,y-48,x+77,y+4)
 ink(R,81,x+28,y+38,x+3,y-2)
 ink(K,65,x-93,y+71,x+57,y+71)
 ink('#ffffff',45,x-93,y+71,x+57,y+71);dot(x+93,y+11,68,K);dot(x+93,y+11,49,'#ffffff')}
 for(let y of [321,552])for(let x of [165,415,665,915])hat(x,y)
 line(712,K,7)
 t(tr('HATS     8','GORROS     8'),540,804,84,K,'Mono')
 t(tr('DOGS     0','CÃES       0'),540,958,84,W,'Mono',0,K)
 return result('cream',tr('Santa hats','gorro'),tr('Hat whale','Baleia de gorros'),tr('The fake balance only lands if you spot the zero.','O zero lá embaixo carrega a piada inteira.'))
}
case 'casting':{
 const red='#e43230'
 t(tr('CAN YOU CRY ON CUE?','CHORA SOB COMANDO?'),540,109,110,W)
 dot(102,268,48,red);t('REC',208,268,62,W,'Mono')
 ink(W,9,70,413,70,336,154,336);ink(W,9,1010,413,1010,336,926,336)
 ink(W,9,70,722,70,799,154,799);ink(W,9,1010,722,1010,799,926,799)
 img('penguin-blue-cap',540,535,634,-3)
 t(tr('READ MY ENTRY PRICE.','LÊ MEU PREÇO DE ENTRADA.'),540,941,pt?85:106,K,'Barlow',-2,Y)
 return result('black',tr('submit','seleção'),tr('Screen test','Teste de elenco'),tr('The deadpan face could pass for confidence.','A cara de paisagem pode passar por confiança.'))
}
case 'dive':{
 const blue='#155bba'
 for(const [x,y,h] of [[42,44,221],[510,215,107],[977,392,195],[92,564,183],[692,772,164],[495,937,112]])ink('#ffffff',17,x,y,x,y+h)
 const diver=(x,y,a)=>{
 ink(K,12,x,y-15,x+17,y+109,x-41,y+205);ink(K,12,x+17,y+109,x+88,y+179);ink(K,12,x-103,y-24,x+10,y+39,x+114,y+3);img('wojak',x,y-57,170,a)
 ink(K,55,x+110,y-25,x+124,y+28);ink(M,34,x+110,y-25,x+124,y+28)}
 diver(179,232,15); diver(777,749,-12)
 t(tr('12,000 FT','3.600 M'),705,134,70,W,'Mono',0,blue)
 t(tr('closed the app','fechei o app'),706,263,98,K,'Barlow',0,W)
 line(525,K,9,0,1080)
 t(tr('11,998 FT','3.599 M'),314,686,70,W,'Mono',0,blue)
 t(tr('opened it again','abri de novo'),342,820,94,K,'Barlow',0,W)
 return result('heaven',tr('scrolling','rolando'),tr('Free fall','Queda livre'),tr('The altitude change is easy to miss on a fast scroll.','Passando rápido, dá pra perder a mudança de altitude.'))
}
case 'tap':{
 const gold='#ffae15',foam='#fffbef'
 t(tr('I POURED IT MYSELF','EU MESMO TIREI'),540,107,113,W)
 ink(W,53,805,405,942,405,970,437,970,686,938,722,795,722)
 ink(gold,126,246,861,735,861)
 ink(foam,154,256,330,256,737,389,737,389,330,522,330,522,737,655,737,655,330,730,330,730,737)
 ink(W,33,179,278,179,921,805,921,805,278)
 for(const [x,y,s] of [[203,304,158],[323,272,179],[456,300,180],[550,269,156],[667,253,140],[771,321,174]])dot(x,y,s,foam)
 t(tr('FOAM FEE','TAXA DE COLARINHO'),492,458,pt?70:93)
 t('94%',492,625,237,K)
 t(tr('BEER','CHOPE'),493,864,82)
 return result('black',tr('self-service','próprio chope'),tr('Foam fee','Taxa de colarinho'),tr('The fake fee reads more like pub humor than a Lightning joke.','O colarinho leva a piada mais pro boteco que pra Lightning.'))
}
case 'cans':{
 const f='#1761df',grey='#b1b9c9'
 t(tr('MY BITCOIN MINING RIG','MEU MINERADOR DE BITCOIN'),540,111,pt?89:105)
 ink(grey,140,375,691,661,753)
 ink(K,12,300,650,348,612,491,650,518,694,575,668,701,696,728,762,688,825,550,803,494,763,442,774,310,744,300,650)
 ink(K,13,690,704,640,737,640,783,692,821,729,768,690,704);dot(684,752,37,K)
 ink(K,9,352,634,353,723,412,758,424,705,484,667)
 for(const x of [212,397,665,815])ink(R,15,x,531,x+30,599)
 ink(K,142,167,406,318,413,512,382,720,348,857,312)
 ink(f,133,166,380,333,389,523,358,728,320,860,288)
 ink(K,48,514,353,673,245,746,228,845,310)
 ink(W,22,514,353,673,245,746,228,845,310)
 ink(K,25,744,229,741,316)
 t(tr('1 CAN / STEP','1 LATINHA / PISÃO'),540,967,86,W,'Mono',0,K)
 return result('cream',tr('empty cans','latinhas'),tr('Hashrate','Poder de mineração'),tr('That flip-flop has to look heavy enough to crush a can.','Se a chinela parecer leve, a latinha ganha a briga.'))
}
case 'cash':{
 const ochre='#f1ab4d',brown='#512c15',lemon='#ffc86e'
 t(tr('BTC   /   ANON FOUNDER','BTC   /   DEV ANÔNIMO'),540,113,75,W,'Barlow')
 t(tr('R$50   /   FOUNDER DOXXED','R$ 50   /   DEV MOSTROU A CARA'),540,244,pt?70:78,K,'Barlow',0,ochre)
 ink(ochre,179,149,530,927,530,927,697,149,697,149,865,927,865)
 ink(brown,8,86,469,988,469,988,925,86,925,86,469)
 t('50',284,668,303,brown,'Book')
 const x=722
 for(const d of [-1,1]){dot(x+d*140,548,140,K);dot(x+d*140,548,97,lemon)}
 ink(lemon,180,x-96,614,x+96,614,x+77,714,x-77,714,x-30,796,x+30,796)
 for(const d of [-1,1]){
 ink(K,24,x+d*45,646,x+d*94,633)
 dot(x+d*70,658,29,K)
 dot(x+d*43,767,114,W)
 ink(K,12,x,743,x,779,x+d*26,793,x+d*54,785)
 for(const [sx,sy,s] of [[35,556,33],[84,575,39],[134,600,25],[127,698,35],[134,755,24]])dot(x+d*sx,sy,s,K)
 }
 ink(K,39,690,717,722,744,754,717,690,717)
 return result('black',tr('banknote','nota de R$ 50'),tr('Fully doxxed','De cara limpa'),tr('You have to recognize the jaguar on a Brazilian fifty.','A piada depende de reconhecer a onça na nota de cinquenta.'))
}
default: throw new Error('unknown event')
}}
