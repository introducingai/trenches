// The same editable layer vocabulary is available to the human at the canvas.
globalThis.CutsA75 = function (id, take, lang, anchor) {
  const pt = lang === 'pt'
  const say = (en, br) => pt ? br : en
  const layers = []
  let bg = 'cream'
  const paper = '#fff1d6', black = '#101412', white = '#ffffff', red = '#f73a28'
  const mint = '#a8ffd7', lime = '#ccff39', plum = '#4a1338', sea = '#00675c'
  const blue = '#204bff', brown = '#702a1f', gold = '#ffd42d', pink = '#f9ace2'
  function add(kind, value, x, y, size, angle, attrs) {
    layers.push({kind,value,x,y,size,angle,...attrs})
  }
  function txt(value, x, y, size, color = black, font = 'Barlow', angle = 0, opts = {}) {
    add('text',value,x,y,size,angle,{color,font,...opts})
  }
  // Keep a full-length replacement anchor on one line, also on narrow props.
  function detail(x, y, size, color, limit = 840, opts = {}, angle = 0) {
    txt(anchor,x,y,Math.min(size, Math.floor(limit / (.63 * [...anchor].length))),
        color,'Mono',angle,opts)
  }
  function ink(color,pen,...path) {
    const center = i => {
      const s = path.filter((_,j) => j % 2 === i)
      return (Math.max(...s) + Math.min(...s)) / 2
    }
    const x = center(0), y = center(1)
    add('ink','',x,y,1080,0,{color,pen,path:path.map((v,i)=>v-(i%2 ? y : x))})
  }
  const mark = (value,x,y,size,color,angle = 0) => add('mark',value,x,y,size,angle,{color})
  const img = (key,x,y,size,angle = 0) => add('image','ct:'+key,x,y,size,angle,{})
  const dot = (color,x,y,d) => ink(color,d,x,y,x,y)
  const pill = (color,x1,x2,y,h) => ink(color,h,x1+h/2,y,x2-h/2,y)
  const box = color => ({box:color})
  switch (id + '/' + take) {
    case 'sol-varal/0': {
      // Leather wallet pegged to a washing line. The token fits inside the clasp.
      bg = 'beach'
      txt(say('MOM SAID TO PUT','MÃE MANDOU BOTAR'),540,92,104,white,'Impact',0,{stroke:black})
      txt(say('MY WHOLE WALLET IN','A CARTEIRA TODA NO'),540,199,103,white,'Impact',0,{stroke:black})
      ink(black,13,-20,309,250,363,545,390,795,382,1100,338)
      ink('#341d18',180,317,480,748,480,748,666,317,666,317,543,755,560)
      ink('#ad5434',161,325,485,742,485,742,662,325,662,325,548,750,555)
      ink('#d48550',9,285,510,285,689,775,689)
      ink(brown,132,651,566,801,566)
      img('solana',705,566,115)
      for(const [x,y,d] of [[336,370,24],[709,384,-12]]) {
        ink(brown,42,x-d,y-65,x+d,y+70)
        ink('#ffcb87',31,x-d-7,y-67,x+d-7,y+64)
        dot(black,x-7,y,13)
      }
      mark('tear',362,806,59,'#29dfff')
      mark('tear',789,779,41,'#29dfff')
      detail(540,897,177,gold,865,box(black),-4)
      break
    }
    case 'sol-varal/1': {
      bg = 'black'
      img('solana',539,511,788,10)
      img('crying-blonde',535,644,741)
      txt(say('100% EXPOSURE','100% DE EXPOSIÇÃO'),540,108,111,black,'Barlow',-3,box(lime))
      detail(780,308,71,white,379,box(plum),11)
      txt(say('SPF 0','FPS 0'),518,910,217,paper,'Barlow',3,box(red))
      break
    }
    case 'sol-varal/2': {
      txt(say('WALLET FORECAST','PREVISÃO DA CARTEIRA'),540,120,90,blue)
      ink(black,6,60,208,1020,208)
      detail(277,352,120,black,439)
      txt(say('all afternoon','a tarde toda'),277,484,56,black,'Book')
      const cx = 784, cy = 399
      for (let i = 0; i < 10; i++) {
        const t = i*.2*Math.PI, u = Math.sin(t), v = Math.cos(t)
        ink('#ff790d',22,cx+115*u,cy+115*v,cx+160*u,cy+160*v)
      }
      dot(gold,cx,cy,179)
      img('solana',cx,cy,112)
      ink(black,6,60,602,1020,602)
      txt(say('AFTER SUNSET','DEPOIS DO PÔR DO SOL'),540,684,52,black,'Mono')
      txt(say('100% chance of tears','Chuva de lágrimas'),526,846,pt ? 114 : 105,paper,'Barlow',-3,box(blue))
      mark('tear',935,983,100,blue)
      break
    }
    case 'audio-da-tia/0': {
      bg = 'black'
      txt(say('THE FAMILY GROUP','FAMÍLIA UNIDA'),540,135,89,mint)
      txt(say('Auntie is recording…','Tia está gravando…'),540,250,53,paper,'Sans')
      pill(sea,54,1026,455,178)
      dot(mint,151,455,106)
      ink(sea,10,139,429,180,455,139,481,139,429,153,456,145,468,145,452,159,458)
      for(let i=0;i<27;i++){
        const x = 250 + 20*i, y = [29,11,37,51,24,12,26,44,10][i%9]
        ink(i === 26 ? gold : mint,10,x,455-y,x,455+y)
      }
      txt('9:00',900,451,54,paper,'Mono')
      mark('arrow',770,572,120,gold,-90)
      detail(767,702,74,black,470,box(gold),-3)
      txt(say('SHE CALLED THE TOP','ELA CRAVOU O TOPO'),310,692,62,gold)
      txt(say('I just replied “amen”','Eu só respondi “amém”'),540,906,pt ? 78 : 85,paper,'Book',-3)
      break
    }
    case 'audio-da-tia/1': {
      bg = 'hell'
      detail(220,137,70,paper,375,box(black),-6)
      txt(say('AUNTIE SAID SELL','TIA MANDOU VENDER'),708,137,67,paper,'Barlow',0,{stroke:black})
      img('penguin-punk',486,519,525,-14)
      mark('down',796,560,325,gold,23)
      txt(say('HEARD IT AT 2×','OUVI EM 2×'),540,851,104,white,'Impact',0,{stroke:black})
      txt(say('LOST IT TWICE AS FAST','QUEBREI EM MEIO TEMPO'),540,967,88,black,'Impact',0,box(gold))
      break
    }
    case 'audio-da-tia/2': {
      txt(say('Minutes of the meeting','Ata da reunião'),540,114,72,brown,'Book')
      ink(brown,5,61,198,1019,198)
      const agenda = [
        ['0:00',say('How to thaw a chicken','Descongelar o frango')],
        ['3:41',say('Who gets the good chair','Quem senta na ponta')],
        ['7:16',say('Cousin’s new bangs','A franja da prima')],
        [anchor,say('Exit all positions','Zerar posições')],
        ['8:58',say('Bring ice','Levar gelo')]
      ]
      agenda.forEach(([ts,item],i)=>{
        const c = i === 3 ? red : black
        const y = 313 + 135*i
        if(i === 3) detail(177,y,63,c,240)
        else txt(ts,177,y,61,c,'Mono')
        txt(item,659,y,pt ? 65 : 61,c)
      })
      ink(red,9,76,783,405,781,832,786,1003,775)
      break
    }
    case 'pix-do-ex/0': {
      bg='black'
      detail(540,130,82,mint,790)
      txt(say('TRANSFER RECEIVED','TRANSFERÊNCIA RECEBIDA'),540,269,42,paper,'Mono')
      txt(say('R$0.01','R$ 0,01'),540,438,188,mint)
      pill('#26322f',141,939,649,133)
      txt(say('ex   “hey stranger”','ex   “oi sumida”'),540,649,53,paper,'Mono')
      txt(say('ex with interest','ex que rende juros'),540,887,pt?88:94,black,'Book',-4,box(mint))
      break
    }
    case 'pix-do-ex/1': {
      txt(say('MY EX AT 2 AM','MEU EX ÀS 2 DA MANHÃ'),540,103,87,plum)
      for(let i=0;i<3;i++){
        const x = 340+155*i, y=275+185*i, c=[sea,blue,plum][i]
        pill(c,x-273,x+273,y,140)
        txt(say('+ R$0.01    hey','+ R$ 0,01    oi'),x,y,49,white,'Mono')
      }
      detail(817,271,66,plum,312,box(pink),9)
      img('smug-orb',199,675,212,-17)
      txt(say('PASSIVE INCOME','RENDA PASSIVA'),540,893,124,paper,'Barlow',-3,box(sea))
      break
    }
    case 'pix-do-ex/2': {
      bg = 'casino'
      txt(say('MY EX WANTS ME BACK','MEU EX QUER VOLTAR'),540,123,96,white,'Impact',0,{stroke:black})
      img('blonde-elf',544,603,738)
      detail(252,336,80,black,385,box(mint),-13)
      txt(say('I HIT REFUND','EU CLIQUEI EM DEVOLVER'),540,928,pt ? 81 : 123,paper,'Barlow',0,box(black))
      break
    }
    case 'pote-de-feijao/0': {
      // A lifted lid, a spoon and a tub with individual beans.
      txt(say('MY FIRST RUG PULL','MEU PRIMEIRO RUG PULL'),540,100,pt ? 93 : 114,plum)
      pill(blue,144,932,304,147)
      detail(540,302,75,white,741)
      ink('#949aaf',43,796,526,983,274)
      ink('#949aaf',98,780,541,756,573)
      pill(blue,171,906,647,178)
      pill(blue,191,887,752,168)
      pill(white,144,934,569,180)
      pill(brown,172,906,560,130)
      for(let i=0;i<12;i++){
        const x=228+55*i, y=i%2 ? 582 : 535
        ink(['#c88552','#952f25','#e69756'][i%3],36,x,y,x+17,y+(i%3-1)*11,x+37,y+3)
      }
      txt('2 L',540,749,81,white,'Mono')
      txt(say('Grandma’s beans','Feijão da vó'),544,947,pt?92:75,brown,'Book')
      break
    }
    case 'pote-de-feijao/1': {
      bg='black'
      txt(say('FREEZER AUDIT','AUDITORIA DO FREEZER'),540,102,95,lime)
      txt(say('VERIFIED CONTRACT','CONTRATO VERIFICADO'),540,228,44,paper,'Mono')
      detail(540,368,92,black,850,box(paper))
      mark('arrow',540,545,162,lime,90)
      txt(say('UNDERLYING ASSET','ATIVO SUBJACENTE'),540,691,47,paper,'Mono')
      txt(say('100% BEANS','100% FEIJÃO'),540,854,159,lime)
      break
    }
    case 'pote-de-feijao/2': {
      bg='heaven'
      txt(say('I CAME FOR A SCOOP','FUI DE COLHER'),540,110,102,paper,'Impact',0,{stroke:black})
      img('wojak',558,545,618)
      ink(black,37,289,834,192,531)
      ink('#9eabc9',28,289,834,192,531)
      ink(black,103,185,529,156,444)
      ink('#9eabc9',93,185,529,156,444)
      ink('#f1f7ff',9,164,527,146,458)
      detail(310,279,61,white,514,box(blue),-8)
      txt(say('LEFT WITH A BAG OF BEANS','VOLTEI DE CONCHA'),540,938,pt?111:85,white,'Impact',0,{stroke:black})
      break
    }
    default: throw Error('Unknown cut')
  }
  return {ratio:'square',bg,fry:0,layers}
}
