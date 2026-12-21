// Studio-authored control for the first brief. All edits are standard text, marks and ink.
import './press73/scene.js'
export function badge(lang){
 if(!['en','pt'].includes(lang))throw Error('Select en or pt')
 const t=(a,b)=>lang==='pt'?b:a,paper='#fff1d6',ink='#111710',blue='#174fe3',orange='#ff522d',white='#ffffff'
 const scene={bg:'cream',ratio:'square',fry:0,layers:[]},L=scene.layers
 function bar(x,y,size,color,angle=0){L.push({kind:'mark',value:'bar',x,y,size,color,angle})}
 function line(path,pen,color){
  const xs=path.filter((a,i)=>i%2===0),ys=path.filter((a,i)=>i%2===1)
  const x=(Math.max(...xs)+Math.min(...xs))/2,y=(Math.max(...ys)+Math.min(...ys))/2
  L.push({kind:'ink',x,y,value:'',size:1080,path:path.map((a,i)=>a-(i%2?y:x)),angle:0,color,pen})
 }
 function text(value,x,y,size,color=ink,font='Barlow',angle=0,box){L.push({kind:'text',value,x,y,size,color,font,angle,...(box?{box}:{})})}
 bar(540,85,1090,blue)
 text(t('VISITOR','VISITANTE'),lang==='en'?248:280,96,lang==='en'?136:120,white)
 text('BOT & BOT',854,75,61,white,'Sans')
 text(t('HUMAN RESOURCES','RECURSOS HUMANOS'),854,134,25,white,'Mono')
 bar(540,250,95,ink)
 for(let i=0;i<5;i++)bar(282,358+i*89,450,'#34383f')
 for(let i=0;i<2;i++)bar(282,358+i*89,450,'#748e9b')
 line([59,471,505,440],17,'#f7cc42')
 for(let i=0;i<5;i++)line([131+75*i,485,85+96*i,727],35,'#fbf8e9')
 for(let y of [462,612])line([61,y,504,y],8,paper)
 for(let x of [207,357])line([x,317,x,758],8,paper)
 for(let [x,y] of [[81,484],[231,484],[381,484],[81,634],[231,634],[381,634]]){
   line([x,y,x+0.1,y+0.1],38,blue)
   line([x-9,y,x-3,y+7,x+9,y-7],4,white)
 }
 text(t('NAME / NO. 0001','NOME / Nº 0001'),772,344,27,blue,'Mono')
 text(t('HUMAN','HUMANO'),775,420,111)
 text(t('DEPARTMENT','SETOR'),774,532,27,blue,'Mono')
 text(t('BOT SUPPORT','SUPORTE A BOTS'),780,598,64)
 text('14 CAPTCHAS',785,723,48,white,'Mono',-6,orange)
 line([57,826,1023,826],4,ink)
 text(t('MY BOSS ASKED ME TO PROVE I EXIST','MEU CHEFE PEDIU PROVA DE VIDA'),540,939,lang==='en'?65:73)
 Scene70.check(scene,new Set)
 const project={version:'meme-surgery/70',role:'Trickster',tone:'dry',source:'',files:{},topic:t('An employee’s new job','O novo trabalho do funcionário'),scene}
 return project
}
