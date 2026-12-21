module.exports = function(id,lang){
const pt=lang==='pt', L=(en,br)=>pt?br:en
const layers=[],scene={ratio:'square',bg:'cream',fry:0,layers}
const I='#151529',W='#fffaf0',P='#fe6586',R='#f3372c',B='#1b46bc',Y='#ffda44',C='#83edde',D='#231327'
function line(color,pen,path){
 const xs=path.filter((_,i)=>i%2===0),ys=path.filter((_,i)=>i%2)
 const x=(Math.max(...xs)+Math.min(...xs))/2,y=(Math.max(...ys)+Math.min(...ys))/2
 layers.push({kind:'ink',value:'',x,y,angle:0,size:1080,pen,color,path:path.map((p,i)=>Math.round(10*(p-(i%2?y:x)))/10)})
}
function slab(c,x1,y1,x2,y2,r=5){
 let p=[],n=Math.ceil((y2-y1-2*r)/(1.72*r))
 for(let i=0;i<=n;i++)p.push(i%2?x2-r:x1+r,y1+r+(y2-y1-2*r)*i/n,i%2?x1+r:x2-r,y1+r+(y2-y1-2*r)*i/n)
 const lo=y1+r,hi=y2-r,lt=x1+r,rt=x2-r
 p.push(n%2?lt:rt,hi,lt,hi,lt,lo,rt,lo,rt,hi)
 line(c,r*2,p)
}
const ground=c=>slab(c,-80,-80,1160,1160,65)
function poly(c,p,edge=null,w=12){
 let low=Math.min(...p.filter((_,i)=>i%2)),high=Math.max(...p.filter((_,i)=>i%2)),q=[],n=0
 for(let y=low+.01;y<high;y+=4.5){
 let xs=[]
 for(let i=0;i<p.length;i+=2){
 const j=(i+2)%p.length
 if((p[i+1]>y)!=(p[j+1]>y))xs.push(p[i]+(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1]))
 }
 xs.sort((x,y)=>x-y)
 if(xs.length>2){xs=[xs[0],xs.at(-1)]}
 if(n++%2)xs.reverse()
 for(let i=0;i<xs.length;i+=2){
 
 q.push(xs[i],y,xs[i+1],y)
 }
 }
 if(q.length)line(c,6,q)
 if(edge)line(edge,w,[...p,...p.slice(0,2)])
}
function oval(c,x,y,rx,ry=rx,edge=null,w=12){
 if(rx===ry&&rx<=90&&!edge)return line(c,2*rx,[x,y])
 const p=[]
 for(let i=0;i<72;i++)p.push(x+rx*Math.sin(i*Math.PI/36),y+ry*Math.cos(i*Math.PI/36))
 poly(c,p,edge,w)
}
const T=(value,x,y,size,color=I,font='Barlow',angle=0,props={})=>layers.push({kind:'text',value,x,y,size,color,font,angle,...props})
const pic=(v,x,y,size,angle=0)=>layers.push({kind:'image',value:'ct:'+v,x,y,size,angle})
const mark=(v,x,y,size,color,angle=0)=>layers.push({kind:'mark',value:v,x,y,size,angle,color})
const finish=(detail,angle,note,card='original')=>({scene,detail,angle,note,card})
function star(x,y,r,c=W){
 line(c,10,[x,y-r,x,y+r,x,y,x-r*.68,y,x+r*.68,y])
}
switch(id){
case 'pull':{
 ground('#4620ae')
 T(L('trade?','troca?'),540,115,192,Y)
 T(L('i have 14,000 of this guy','tenho 14 mil desse'),540,273,pt?95:80,W,'Sans')
 for(const [i,x,d] of [[0,258,-12],[1,822,12],[2,540,0]]){
 const y=i===2?658:756,a=d*Math.PI/180
 const pos=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a)]
 const border=(w,h,c)=>poly(c,[...pos(-w,-h),...pos(w,-h),...pos(w,h),...pos(-w,h)],I,16)
 border(214,276,Y)
 border(181,189,[P,'#46bbff',C][i])
 pic('wojak',...pos(0,16),327,d)
 T('gm',...pos(0,-239),65,I,'Sans',d)
 T(L('COMMON','COMUM'),...pos(0,233),54,I,'Mono',d)
 }
 star(102,394,38);star(950,380,27);star(764,455,41)
 return finish(L('$14,000','US$ 14 mil'),L('Bulk trade','Troca de repetida'),L('The three copies have to read as the same guy despite the foil colors.','As cores do fundo podem dar a impressão de que as figurinhas são diferentes.'), 'original')
}
case 'sleep':{
 ground('#23204a')
 T(L('MOTION CAPTURE','CAPTURA DE MOVIMENTO'),540,140,pt?90:112,'#c6a7fe')
 T(L('me rolling over at 3am','eu virando de lado às 3h'),540,251,pt?73:79,W,'Book')
 // Pinched pillow under a sleeping driver
 poly('#b1a5fd',[12,626,57,612,93,631,228,612,432,636,590,780,580,941,83,940,23,922,50,846,25,704,8,642],I,17)
 line('#786bc9',14,[54,871,185,835,110,877])
 oval('#fa8853',357,633,249,241,I,19)
 line(Y,29,[194,512,219,478,277,445,337,435,407,440])
 poly(I,[99,603,283,546,434,561,418,669,289,732,96,763])
 poly('#e6a389',[111,632,271,574,391,587,392,645,283,701,111,730])
 line(I,16,[151,656,184,672,211,652])
 line(I,16,[265,627,307,649,339,613])
 line('#8cdff7',26,[172,752,164,817])
 oval('#8cdff7',160,828,22)
 line(I,20,[249,794,303,774])
 oval(Y,491,607,46,46,I,13)
 oval(I,491,607,15)
 // Finish flag tucked over shoulder
 const rows=[[482,697,541,532,675,505,809,530,943,571,1098,568],[367,824,475,650,633,617,792,637,934,686,1098,687],[331,948,409,781,582,741,761,759,923,799,1098,808],[298,1089,345,919,526,865,719,884,896,915,1098,939],[277,1200,305,1076,457,1001,691,1006,881,1032,1098,1060]]
 for(let j=0;j<4;j++)for(let i=0;i<10;i+=2){
 const a=rows[j],b=rows[j+1]
 poly((j+i/2)%2?W:I,[...a.slice(i,i+4),b[i+2],b[i+3],b[i],b[i+1]])
 }
 line(I,17,rows[0])
 line(I,18,[277,1200,298,1089,331,948,367,824,482,697])
 slab(I,-50,1001,1170,1160,42)
 T('z',671,423,83,W,'Sans',-15);T('Z',765,366,104,Y,'Sans',9)
 return finish(L('slept','dormiu'),L('Night shift','Turno da noite'),L('The checkered duvet is the only cue that this is racing, not space travel.','O edredom quadriculado separa um piloto de corrida de um astronauta.'),'human-intern')
}
case 'hats':{
 ground('#ffa485')
 T(L('“it was the cat.”','“foi o gato.”'),540,100,pt?125:109,I,'Sans')
 const fur='#feab33'
 oval(fur,538,830,304,369,I,18)
 oval(fur,533,416,280,215,I,17)
 poly('#88402a',[316,270,215,265,139,340,101,457,124,505,164,520,223,505,281,388,322,338],I,17)
 poly('#88402a',[750,265,834,253,904,308,967,445,953,497,902,514,853,493,802,381],I,17)
 for(let x of [430,636]){
 oval(W,x,368,55,62,I,11)
 oval(I,x+23,363,25)
 line(I,13,[x-46,299,x+36,289])
 }
 oval('#ffe2a5',538,494,145,87)
 oval(I,536,447,54,34)
 line(I,12,[535,473,536,501,500,523,472,517,500,523,536,501,570,520,596,518])
 slab(I,151,593,929,1040,28);slab('#174694',174,616,906,1017,17)
 for(const d of [-1,1])for(const y of [704,793,882])line('#709ce8',30,[540+d*27,y-20,540+d*163,y-27,540+d*237,y+21])
 line('#709ce8',42,[540,644,540,983])
 poly(R,[398,920,462,720,523,671,592,671,662,725,711,807,600,764,642,899],I,15)
 line(I,79,[390,908,641,878]);line(W,57,[390,908,641,878])
 oval(W,711,807,44,44,I,13)
 for(let x of [165,912]){
 oval(fur,x,782,75,81,I,14)
 line(I,10,[x-24,848,x-20,818]);line(I,10,[x+25,848,x+20,818])
 }
 return finish(L('Santa hats','gorro de Papai Noel'),L('Second opinion','Segunda opinião'),L('The blue ribs have to sell the X-ray without a label.','Se as costelas azuis sumirem na tela, o raio X vira um cartaz.'))
}
case 'casting':{
 ground('#ffb7d8')
 T(L('LOVE THE FALL.','AMEI O TOMBO.'),540,154,138,D)
 slab(D,-70,294,1140,792,12)
 for(let x=-20;x<1110;x+=84)for(let y of [311,743])slab('#ffb7d8',x,y,x+51,y+31,7)
 for(const [n,x] of [[0,179],[1,540],[2,901]]){
 slab('#f8dd67',x-166,367,x+166,718,6)
 oval('#e6a541',x,656,121,18)
 pic('penguin-punk',x,[533,534,576][n],[289,250,284][n],[0,48,97][n])
 }
 line(D,10,[997,468,1023,430,1017,479,1051,472])
 T(L('CAN YOU DO IT FOREVER?','DÁ PRA REPETIR PRA SEMPRE?'),540,916,pt?81:96,D)
 return finish(L('GIFs','GIFs'),L('Lifetime role','Papel vitalício'),L('Three stills can show the fall but the reader has to put it on repeat.','Os três quadros mostram o tombo. O replay fica por conta de quem lê.'))
}
case 'dive':{
 ground('#6acafa')
 for(const [x,y,w] of [[83,180,259],[1035,900,233],[260,992,125]]){
 line(W,117,[x-w*.72,y,x+w*.72,y]);oval(W,x-21,y-52,83)
 }
 for(let x of [183,293,416])line('#c1ecfa',14,[x,325-x*.59,x,446-x*.28])
 // Arms flung up, ankles above head
 line(I,34,[98,418,148,563,239,662,261,517,200,350])
 line(I,35,[349,398,374,547,239,662,374,609,417,488])
 line(R,80,[274,580,224,687])
 oval(W,216,767,100,106)
 pic('derp-stare',221,768,214,161)
 slab(I,461,108,1008,973,66);slab(W,488,135,981,945,43)
 line(I,19,[686,170,777,170])
 T(L('HOW TO OPEN','COMO ABRIR'),735,293,pt?78:77)
 T(L('A PARACHUTE','O PARAQUEDAS'),735,374,pt?69:77)
 for(let x of [583,688,789,890])line(I,8,[x,579,730,722])
 poly(R,[575,587,587,524,619,477,675,447,738,441,799,452,851,486,881,534,896,589,840,564,790,586,741,566,690,586,630,565],I,11)
 poly(W,[689,580,698,497,738,449,774,497,788,579,741,562],I,7)
 slab(B,503,751,967,921,31)
 poly(Y,[542,799,602,799,602,879,572,852,542,879])
 poly(B,[541,879,572,853,603,879])
 T(L('Saved for later','Salvo pra depois'),783,833,pt?43:45,W,'Sans')
 return finish(L('skydiving','saltar de paraquedas'),L('Reading list','Lista de leitura'),L('If you miss the falling reader, the tutorial just looks helpful.','Sem reparar em quem tá caindo, o tutorial até parece útil.'))
}
case 'tap':{
 ground('#153381')
 T(L('MY FIRST','MEU PRIMEIRO'),540,104,pt?108:117,W)
 T(L('LIGHTNING WITHDRAWAL','SAQUE VIA LIGHTNING'),540,223,pt?100:96,Y)
 line('#5681d4',6,[82,322,998,322])
 oval(W,328,446,79)
 line(W,141,[340,617,340,765])
 line(W,74,[333,591,228,620,188,775]);line(W,69,[355,595,457,613,500,701])
 line(W,78,[296,775,257,963]);line(W,78,[382,785,438,963])
 line(W,69,[744,829,775,941,882,938,915,824,915,440])
 line(W,56,[710,818,915,818]);line(W,55,[819,475,928,475])
 poly(Y,[424,739,621,601,589,678,760,625,564,774,589,705])
 poly('#153381',[621,601,589,678,766,619,650,573])
 poly('#153381',[427,749,589,705,560,791,450,808])
 line(Y,14,[756,630,775,657,789,699,792,742,790,780])
 return finish(L('Lightning','Lightning'),L('Fast settlement','Liquidação instantânea'),L('This one depends entirely on a taste for bar bathroom humor.','Essa só funciona com quem curte piada de banheiro de boteco.'))
}
case 'cans':{
 ground('#bef6d3')
 T(L('MINING RIG','MINERADORA'),540,133,pt?158:176,I)
 T(L('SIZE 9   /   AIR COOLED','Nº 39/40   /   REFRIGERADA A AR'),540,275,pt?49:61,I,'Mono')
 oval('#6fc59b',533,933,396,53)
 // Dented can in profile, folded and starting to crumple
 poly('#ee4336',[379,646,640,646,672,695,594,751,680,799,617,844,643,900,390,900,368,853,443,801,354,766,423,730,369,697],I,17)
 line(I,42,[398,900,639,900]);line(W,19,[398,900,639,900])
 line(I,40,[390,652,640,652]);line(W,17,[390,652,640,652])
 line('#971d33',15,[439,809,531,830,620,844]);line('#971d33',15,[600,751,508,761])
 line(Y,21,[407,759,482,742,454,776,599,789,528,804])
 // The sole and straps
 poly(I,[105,527,183,499,408,510,802,465,939,463,1000,510,947,564,655,614,412,643,210,629,114,587],I,20)
 poly('#32aec4',[100,517,157,463,237,445,357,451,535,463,775,419,913,406,976,434,991,470,946,513,613,561,379,598,191,579,108,554],I,15)
 line(I,61,[203,548,372,385,617,472]);line(W,36,[203,548,372,385,617,472])
 line(I,50,[370,390,392,511]);line(W,28,[370,390,392,511])
 oval(I,393,525,21)
 for(let [x,y,d] of [[274,755,1],[752,726,-1]]){
 line(I,15,[x-50*d,y-52,x,y,x-83*d,y+27])
 line(I,15,[x-20*d,y+68,x-42*d,y+104])
 }
 return finish(L('empty cans','latinhas'),L('Air cooled','A céu aberto'),L('A flip-flop miner works better in Brazil, where even the size reads like a model.','Se o chinelo parecer suspenso, a latinha amassada perde a graça.'))
}
case 'cash':{
 ground('#e3e4ec')
 slab('#ffffff',39,22,1041,1056,8)
 slab('#245ddd',61,44,1019,278,4)
 T(L('Select all squares with','Marque os quadrados com'),540,108,pt?53:56,W,'Sans')
 T('bitcoin',540,203,113,W,'Sans')
 slab('#f1dda3',62,295,1018,860,5)
 slab('#a8572c',85,316,995,839,18)
 slab('#f7c072',103,334,977,821,24)
 for(let x of [305,540,775])oval('#ef9858',x,572,179,226,'#a8572c',9)
 oval('#edb86b',545,578,350,218,'#a8572c',12)
 T('50',543,568,443,'#814125','Barlow')
 for(const [x,y] of [[170,391],[918,760]])T('R$',x,y,76,'#814125','Barlow')
 for(let x of [380,700])line('#ffffff',16,[x,292,x,864])
 for(let y of [483,671])line('#ffffff',16,[58,y,1022,y])
 slab('#245ddd',641,889,1018,1031,9)
 T(L('SKIP','PULAR'),831,955,67,W,'Sans')
 let p=[]
 for(let i=0;i<=29;i++)p.push(154+42*Math.cos(i*.183),960+42*Math.sin(i*.183))
 line('#606775',13,p)
 poly('#606775',[183,906,196,945,149,938])
 oval('#ffffff',298,959,42,42,'#606775',10)
 T('?',298,959,65,'#606775','Sans')
 return finish(L('see the banknote','conseguia ver'),L('Human verification','Prova de vida'),L('The interviewer has to supply the missing choice. On its own it’s a broken CAPTCHA.','Sem a entrevista, pode parecer só um captcha com defeito.'))
}
default:throw Error('unknown event')
}
}
