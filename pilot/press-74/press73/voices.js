// Press 70. Offline, authored voices. Local templates do no inference.
// The optional CLI can request new compositions in the same editable format.
;(() => {
  'use strict'
  const names=Object.freeze(['Trickster','Fryer','Archivist','Dramaturge','Grafter','Captionist','Vandal','Distiller'])
  const tones=['dry','feral','retro']
  const cutouts=Object.freeze(["ct:blonde-elf", "ct:lavender-student", "ct:devil-girl", "ct:crying-blonde", "ct:trollface", "ct:drawn-face", "ct:bat-character", "ct:wojak", "ct:penguin-punk", "ct:penguin-blue-cap", "ct:ape-sailor", "ct:ape-stunt-helmet", "ct:frog-dog", "ct:shrug-orb", "ct:smug-orb", "ct:glasses-wojak", "ct:blonde-chad-profile", "ct:derp-stare", "ct:smug-stick-character", "ct:goth-girl", "ct:redhead-woman", "ct:stickman-straight-body", "ct:stickman-wave-body", "ct:stickman-rage-body", "ct:stickman-stairs-body", "ct:beach", "ct:jungle", "ct:casino", "ct:heaven", "ct:hell", "ct:x-feed", "ct:ig-feed", "ct:four-panel-grid", "ct:horizontal-split-grid", "ct:reaction-speech-oval", "ct:reaction-speech-rectangle", "ct:reaction-thought-cloud", "ct:reaction-speech-long-tail", "ct:bitcoin", "ct:ethereum", "ct:tether", "ct:bnb", "ct:usdc", "ct:xrp", "ct:cardano", "ct:solana", "ct:tron", "ct:litecoin"])
  const bg=['casino','beach','hell','heaven','jungle','four-panel-grid','horizontal-split-grid','x-feed','ig-feed','wedding','deal','coast','bill','graph','tokens','type','alert','black','cream']
  const office=Object.freeze(["office:error-popup","office:red-candle-chart","office:liquidation_stamp","office:green_candle","office:red_candle","office:smug_trader","office:crying_holder","office:hyper_goblin","office:sleepy_intern","office:broken-coin","office:gas-pump","office:loading-bar","office:cursor","office:printer","office:coffee-cup","office:censor-bar","office:cracked-glass","office:scanlines","office:insufficient-aura","office:liquidity-not-found","office:approved_by_zero_humans","office:culture-missing","office:top_signal_detected","office:corrupted-browser"])
  const imgs=[...cutouts,'wedding','deal','coast',...names,...office,...Array.from({length:9},(_,i)=>'react'+i)]
  const marks=['ring','arrow','stamp','laser','candles','x','tear','crown','pixel','up','down']
  const fonts=['Impact','Barlow','Sans','Mono','Book']
  const enpt=(p,l)=>p.split('|')[l==='pt'?1:0]
  const bios=[
    'Makes a trade and somehow becomes the punchline.|Entra no trade e vira a piada.',
    'Sends the bill for a terrible idea.|Manda a conta de uma ideia péssima.',
    'Checks the wallet before the wedding photos.|Vasculha a carteira antes de olhar o álbum.',
    'Stages a breakup over a three-dollar trade.|Monta uma novela por causa de três dólares.',
    'Splices two unrelated jobs into one cursed product.|Junta dois bicos e inventa um produto amaldiçoado.',
    'Captions the screenshot nobody was meant to see.|Legenda o print que não era pra vazar.',
    'Defaces official notices. Never reads the fine print.|Picha o comunicado sem ler as letras miúdas.',
    'Cuts the story down to its most expensive detail.|Reduz a história ao detalhe mais caro.'
  ]
  // Each row has two picks for dry, feral and retro. Pipes separate EN and PT.
  const wedding=[
    [
      'asked for a stable pair.\nhe married the bot.|pedi um par estável.\nele casou com o bot.',
      'my agent found a partner.\ni still need a referral code.|meu agente achou um par.\neu sigo na fila do convite.',
      'bro caught the bouquet\nI CAUGHT THE INVOICE|ele pegou o buquê\nEU PEGUEI O BOLETO',
      'my bot took my girl\nand left me the testnet|meu bot levou minha mina\ne me deixou a testnet',
      'brb my bot is on honeymoon\nwith my dial-up minutes|já volto, meu bot foi pra lua de mel\ncom meus pulsos de internet',
      'my bot found love online.\ni found 14 toolbars.|meu bot achou o amor na rede.\neu achei 14 barras de ferramentas.'
    ],[
      'table for two\nseating fee for twelve|mesa pra dois\ncouvert pra doze',
      'wedding cake\n12 slices, 13 middlemen|bolo de casamento\n12 fatias, 13 intermediários',
      'the cake was free\nthe fork was $800|o bolo era grátis\no garfo era 800 conto',
      'OPEN BAR\n0.8% slippage per sip|OPEN BAR\n0,8% de slippage por gole',
      'wedding photos\n$0.99 per pixel|foto de casamento\nR$ 0,99 por pixel',
      'unlimited love\nafter 9 pm, weekends only|amor ilimitado\ndepois das 9, só fim de semana'
    ],[
      'the best man is also\nthe other eleven best men|o padrinho também é\nos outros onze padrinhos',
      'all the plus-ones\nbridged in from one wallet|todos os acompanhantes\nvieram da mesma carteira',
      'WHY IS THE PRIEST\nALSO THE DEPLOYER|POR QUE O PADRE\nÉ O DEV DO CONTRATO',
      '12 brides. one seed phrase.\ni need to sit down.|12 noivas. uma seed.\npreciso sentar.',
      'the family tree is a LAN|a árvore genealógica é uma LAN',
      'same IP since the cybercafé|mesmo IP desde a lan house'
    ],[
      '“If anyone objects…”\n[one failed test raises a hand]|“Se alguém se opõe…”\n[um teste falho levanta a mão]',
      'the priest asked for a witness.\nthe room asked for a screenshot.|o padre pediu uma testemunha.\na sala pediu o print.',
      'SHE SAID YES\nthe network said try again|ELA DISSE SIM\na rede mandou tentar de novo',
      'the bride walks in\nTHE GROUP CHAT GOES PRIVATE|a noiva entra\nO GRUPO FECHA',
      'Episode 89\nThe bride goes offline.|Capítulo 89\nA noiva fica offline.',
      'press F to give away the bride|aperte F para entregar a noiva'
    ],[
      'dating app for bots\nyou both have to approve the spend|app de namoro pra bots\nos dois aprovam o gasto',
      'wedding planner × block explorer\nsee who paid for what|cerimonial × explorador de blocos\nveja quem pagou o quê',
      'NEW DEX\nswap vows with strangers|NOVA DEX\ntroque alianças com estranhos',
      'prenup but it’s a hardware wallet|pacto pré-nupcial em carteira fria',
      'marriage.zip\ncontains 12 spouses and a readme|casamento.zip\n12 cônjuges e um leia-me',
      'put the wedding video on a CD\nthen hired a guy to burn it|gravei o casamento em CD\ne chamei o dev pra queimar'
    ],[
      'POV you muted the group\nfor one afternoon|quando você silencia o grupo\npor uma tarde',
      'last message before the wedding\n“does anyone have the admin key?”|última mensagem antes da festa\n“quem tem a chave de admin?”',
      'ME CHECKING THE CHART\nDURING MY OWN VOWS|EU OLHANDO O GRÁFICO\nNA HORA DO MEU SIM',
      'THE ONE GUY WHO CLICKED\n“ACCEPT ALL”|O ÚNICO CARA QUE CLICOU\nEM “ACEITAR TUDO”',
      'status changed from single\nto it’s distributed|mudou de solteiro\npara distribuído',
      'you have been invited to join\nthe community “married to a bot”|convite para a comunidade\n“casei com um bot”'
    ],[
      'tests failed\nwedding shipped|o teste falhou\no casamento saiu',
      'do not disturb\nmerger in progress|não perturbe\nfusão em andamento',
      'REVIVE THE CHAT\nMARRY EVERYONE|RESSUSCITA O GRUPO\nCASA TODO MUNDO',
      'WHO GAVE THE PRIEST\nWRITE ACCESS|QUEM DEU PERMISSÃO\nDE ESCRITA PRO PADRE',
      'JUST MARRIED\nsent from my fridge|RECÉM-CASADOS\nenviado da minha geladeira',
      'wedding_v2_FINAL_real.exe|casamento_v2_FINAL_agoraVai.exe'
    ],[
      'love is permissionless|amor sem permissão',
      'till fees do us part|até que a taxa nos separe',
      'HONEYMOON\nON MARGIN|LUA DE MEL\nALAVANCADA',
      'WIFE CHANGING MONEY|BOTEI TUDO NO CASAMENTO',
      'save the date.exe|salve a data.exe',
      'love at first ping|amor à primeira conexão'
    ]
  ]
  const deal=[
    [
      'said i needed more balls to trade.\nmy agent took notes.|falei que faltava coragem pro trade.\nele comprou 19 bolas.',
      'i wanted a bag\ni got a literal bag|fui montar uma carteira\nvoltei com um saco de bolinhas',
      '19 balls and still\ncan’t hit sell|19 bolas e ainda\nsem coragem de vender',
      'bro said diversify\nTHEY’RE ALL WHITE|ele disse pra diversificar\nSÃO TODAS BRANCAS',
      'i waited all night for the drop.\nit rolled under the sofa.|virei a noite pelo drop.\nrolou pra baixo do sofá.',
      'my first online trade\nlocal pickup only|meu primeiro trade online\nsó retira no local'
    ],[
      '19 balls, $3\nownership of the table sold separately|19 bolinhas, US$ 3\nmesa vendida à parte',
      '19 balls for $3\nshipping by the bounce|19 bolas por US$ 3\nfrete por quicada',
      'order filled\nright into the storm drain|ordem executada\ndireto pro bueiro',
      '19 in the bag\n18 after gas|19 no saco\n18 depois do gas',
      '19 balls on floppy disk\ninsert disk 20 to play|19 bolas em disquete\ninsira o disco 20 pra jogar',
      'first 19 free\nplease return the mouse ball|19 grátis\ndevolva a bolinha do mouse'
    ],[
      'supply audit\none still under the fridge|auditoria da oferta\numa segue embaixo da geladeira',
      'whale alert\nentire supply moved to garage|alerta de baleia\noferta inteira foi pra garagem',
      'FOUND THE 20TH\nteam allocation|ACHEI A VIGÉSIMA\nparte da equipe',
      'the float is 19\nI CHECKED THE BATHTUB|19 em circulação\nCONFERI NA BANHEIRA',
      'turns out it was the same ball\nin 19 replays|era a mesma bolinha\nem 19 replays',
      'previous owner\nsome guy at the arcade|dono anterior\num cara do fliperama'
    ],[
      'the bid was three dollars.\nthe rivalry lasted decades.|o lance foi de três dólares.\na rivalidade durou décadas.',
      'they split the balls in the divorce.\nthat’s why it’s nineteen.|dividiram as bolas no divórcio.\npor isso sobraram dezenove.',
      'HE TOUCHED THE NET\nroll back the whole chain|TOCOU NA REDE\nREVERTE A CHAIN INTEIRA',
      'FINAL BOSS\nthe gap under the fridge|CHEFÃO FINAL\no vão embaixo da geladeira',
      'previously on\nwho took my twentieth ball|no capítulo anterior de\ncadê a vigésima bolinha',
      'player two has left the market|o jogador dois saiu do mercado'
    ],[
      'proof of work\nnow with a paddle|prova de trabalho\nagora com raquete',
      'a stock exchange\nbut the floor is a table|uma bolsa de valores\nmas o pregão é numa mesa',
      'THIS IS A LENDING DESK\nbring the balls back|ISSO É UM EMPRÉSTIMO\nDEVOLVE AS BOLINHAS',
      'liquid staking\nbeer pong edition|staking líquido\nedição beer pong',
      'hardware wallet\nwith room for 19 mouse balls|carteira física\ncabem 19 bolinhas de mouse',
      'arcade cabinet\nnow taking bridge fees|fliperama\naceita taxa da ponte'
    ],[
      'my agent after i said\n“just buy the dip”|meu bot depois que eu disse\n“pega o que cair”',
      'when the market finally opens\nand it’s a yard sale|quando o mercado abre\ne é um bazar de garagem',
      'THAT FRIEND WHO HELD\nTHROUGH EVERY BOUNCE|O AMIGO QUE SEGUROU\nEM TODA QUICADA',
      'THE ONLY BAG I CAN SHOW MY MOM|A ÚNICA COMPRA QUE MOSTRO PRA MÃE',
      'your inventory is full\ndrop one ball to continue|inventário cheio\nsolte uma bolinha pra continuar',
      'reconnecting to table 1…|reconectando à mesa 1…'
    ],[
      'closed for maintenance\nlooking for ball 20|fechado para manutenção\nprocurando a bola 20',
      'no refunds after the first bounce|sem devolução após a primeira quicada',
      'THE TABLE IS RIGGED\none leg is shorter|A MESA É MANIPULADA\num pé é mais curto',
      'I WAS TOLD THERE WOULD BE\nA LIQUIDITY POOL|ME PROMETERAM\nUMA PISCINA DE LIQUIDEZ',
      'no save point\nplease insert another coin|sem ponto de salvamento\ninsira outra ficha',
      'error 404\npaddle not found|erro 404\nraquete não encontrada'
    ],[
      'physical settlement|liquidação física',
      'net exposure|exposição à rede',
      'ALL IN\nONE BAG|ALL IN\nNUM SACO SÓ',
      'MAX PAIN\nbarefoot|DOR MÁXIMA\ndescalço',
      'press play to trade|aperte play pra negociar',
      '19 unread pings|19 pings não lidos'
    ]
  ]
  const reactions=[
    ['i was gone for six minutes|só saí por seis minutos','bro i just connected my wallet|mano eu só conectei a carteira','logging off forever. brb.|nunca mais entro. já volto.'],
    ['service fee not included|taxa de serviço à parte','WHOSE CARD IS ON FILE|NO CARTÃO DE QUEM','please wait for the fax|aguarde o fax'],
    ['checking old screenshots|conferindo prints antigos','DELETE THE PINNED POST|APAGA O FIXADO','last edited in 2007|editado pela última vez em 2007'],
    ['the group chat goes quiet|o grupo fica em silêncio','AND HERE COMES MY MOTHER|E LÁ VEM MINHA MÃE','to be continued on disc 2|continua no disco 2'],
    ['works on my machine|na minha máquina funciona','SOMEONE PUT IT ON WHEELS|ALGUÉM BOTOU RODINHA','now with Bluetooth|agora com Bluetooth'],
    ['me explaining this at dinner|eu explicando no jantar','THE CHAT AT 3 AM|O GRUPO ÀS 3 DA MANHÃ','forwarded 400 times|encaminhada 400 vezes'],
    ['closed for repairs|fechado pra obras','WHO APPROVED THIS|QUEM APROVOU ISSO','now available on VHS|já disponível em VHS'],
    ['priced in|já tá no preço','NO NOTES|SEM PALAVRAS','game over|fim de jogo']
  ]
  const ink='#101310',cream='#fff2da',mint='#92ffcb',red='#ff5633'
  const mark=(value,x,y,size,angle=0,color=red)=>({kind:'mark',value,x,y,size,angle,color})
  const emoji=(value,x,y,size,angle=0)=>({kind:'emoji',value,x,y,size,angle})
  function type(value,y,size,font='Sans',color=cream,box='',angle=0){
    const lines=value.split('\n')
    const len=Math.max(...lines.map(s=>[...s].length),1)
    const cap=font==='Barlow'?1760:1390
    const factor=Math.max(1,Math.ceil(len*size/cap))
    if(factor>1)size=Math.min(size,Math.max(38,Math.floor(cap/len)))
    return {kind:'text',value,x:540,y,size,font,color,...(box?{box}:{}),angle}
  }
  // Theme hints only choose a visual. No post lookup, sentiment inference or ranking.
  const signals=[
    [/\b(gas|fees?|taxas?|gwei|tip|slippage)\b/iu,'office:gas-pump','react5'],
    [/\b(ai|ia|bot|agents?|agentes?|model|modelo|gpt|inference)\b/iu,'react2','office:approved_by_zero_humans'],
    [/\b(rug|dump|crash|liquidation|liquidado|queda|caiu|rekt|bear)\b/iu,'react0','react6'],
    [/\b(ath|pump|moon|alta|bull|subiu|highs?)\b/iu,'react7','office:green_candle'],
    [/\b(whale|whales|baleias?|shrimps?|holder|carteira|wallet)\b/iu,'react8','office:smug_trader'],
    [/\b(outage|offline|error|erro|downtime|bug|fora do ar)\b/iu,'office:error-popup','office:corrupted-browser'],
    [/\b(bank|banco|inflation|infl[aã]ção|money|dinheiro|fed)\b/iu,'office:printer','react5'],
    [/\b(hodl|diamond|diamante|mão de alface)\b/iu,'react4','office:crying_holder']
  ]
  const sticker=(value,x,y,size,angle=0)=>({kind:'image',value,x,y,size,angle})
  function bio(role,lang){return enpt(bios[Math.max(0,names.indexOf(role))],lang)}
  function make({role,lang='en',topic='wedding',tone='dry',take=0,custom=''}={}){
    const i=Math.max(0,names.indexOf(role)),j=Math.max(0,tones.indexOf(tone)),z=Number.isSafeInteger(take)?Math.abs(take):0
    const key=String(topic).toLowerCase().trim(), table=key==='wedding'?wedding:key==='deal'?deal:null
    const manual=typeof custom==='string'&&custom.trim()
    const raw=[...String(topic).replace(/https?:\/\/\S+/g,'').replace(/\s+/g,' ').trim()]
    const subject=raw.length?raw.slice(0,45).join('')+(raw.length>45?'…':''):enpt('the timeline|a timeline',lang)
    const punch=manual?custom:table?enpt(table[i][2*j+z%2],lang):enpt(reactions[i][j],lang)
    const face=['💀','🧾','🔎','🎭','🛠️','👀','🚨','🫠'][i]
    const art=table?key:'coast'
    const pop=[mint,red,'#ffd139'][j]
    const design=(bg,...layers)=>({bg,layers})
    if(manual&&([...punch].length>86 || punch.split('\n').length>3)){
      return design(j===1?'alert':'black',type(punch,535,46,'Sans',j===1?ink:cream),emoji(face,875,900,110,-8))
    }
    if(!manual&&!table){
      const match=signals.find(([pattern])=>pattern.test(subject))
      const pick=match?match[1+z%2]:'react'+([0,5,1,3,2,8,7,4][i]+z)%9
      const asset=sticker(pick,503,530,398,z%2?8:-8)
      if(z%3===1)return design(j===1?'alert':'cream',asset,sticker(j===2?'office:loading-bar':'office:cursor',790,660,220,-8),
        type(subject,166,58,'Sans',ink),type(punch,870,90,'Barlow',cream,ink,-3))
      if(z%3===2)return design('black',type(subject,157,54,'Mono',cream),
        sticker(names[i],307,534,405,-6),sticker(pick,744,523,380,5),type(punch,875,77,'Barlow',pop))
      return design(art,type(subject,175,56,j===2?'Mono':'Sans',ink,cream),asset,
        mark(['arrow','ring','pixel'][j],775,412,206,146,pop),type(punch,876,83,'Barlow',pop,ink,-2))
    }
    if(z%3===2){
      return design('black',{kind:'image',value:names[i],x:540,y:387,size:628,angle:-4},
        mark('pixel',845,659,155,5,pop),type(punch,871,65,j===2?'Mono':'Sans',cream))
    }
    const a=punch.split('\n'),split=!manual&&a.length===2
    const top=split?a[0]:punch,bot=split?a[1]:''
    const edge=(s,y)=>type(s,y,j===1?100:84,'Barlow',cream,ink)
    switch(i){
      case 0:
        return design(art,edge(top,158),j===1?sticker('react0',200,610,257,-9):emoji(j===2?'📟':'💀',212,627,206,-12),...(bot?[edge(bot,910)]:[]))
      case 1:
        return table?design(key==='deal'?'tokens':'bill',type(punch,370,56,'Mono',ink,'',-2),
          j===1?sticker('react5',812,602,191,16):mark('ring',840,686,187,6,red)):design('cream',type(punch,391,75,'Mono',ink),emoji(face,540,772,257))
      case 2:
        if(table===wedding)return design('graph',type(punch,220,62,'Sans',ink),mark('ring',543,710,304,-12,red))
        return design('black',type(top,153,69,'Mono',mint),emoji('🔎',547,531,367,-10),
          mark('arrow',839,417,215,16,red),...(bot?[type(bot,901,79,'Barlow',cream)]:[]))
      case 3:
        return design(art,type(top,166,72,'Book',ink,cream,-3),j===2?sticker('office:error-popup',768,595,354,8):emoji('🥀',824,625,191,13),
          ...(bot?[type(bot,913,71,'Book',cream,ink)]:[]))
      case 4:
        return design('cream',{kind:'image',value:art,x:540,y:390,size:634,angle:-4},
          mark('stamp',815,580,270,12,red),type(punch,865,66,'Sans',ink))
      case 5:
        return design(art,type(punch,193,73,'Sans',ink,cream),mark('arrow',646,546,261,-22,red),mark('ring',411,749,265,0,red))
      case 6:
        return design('alert',type(punch,465,103,'Barlow',ink,'',-4),j===2?sticker('office:corrupted-browser',759,764,289,10):mark('x',814,765,202,10,cream))
      default:
        return design('black',j===1?sticker('react4',537,355,415,0):emoji(face,537,363,338,-7),type(punch,769,100,'Barlow',pop))
    }
  }
  function check(scene){
    const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)
    const within=(a,l,h)=>Number.isFinite(a)&&l<=a&&a<=h
    const text=(s,n)=>typeof s==='string'&&s.trim()&&[...s].length<=n&&!/[\p{Cc}\p{Cs}\p{Bidi_Control}]/u.test(s.replaceAll('\n',''))
    const fields=['kind','value','x','y','size','angle','color','font','stroke','box']
    if(!obj(scene)||Object.keys(scene).some(k=>!['layers','bg'].includes(k))||!bg.includes(scene.bg)||
      !Array.isArray(scene.layers)||!within(scene.layers.length,1,12))throw Error('Invalid composition')
    for(const a of scene.layers){
      if(!obj(a)||Object.keys(a).some(k=>!fields.includes(k))||!within(a.x,0,1080)||!within(a.y,0,1080)||
       !within(a.size,10,a.kind==='text'?300:1536)||!within(a.angle,-360,360)||('font' in a&&!fonts.includes(a.font)))throw Error('Invalid transform')
      for(const k of ['color','box','stroke'])if(k in a&&(typeof a[k]!=='string'||!/^#[a-f\d]{6}$/i.test(a[k])))throw Error('Invalid ink')
      if(!(a.kind==='image'&&imgs.includes(a.value)||a.kind==='mark'&&marks.includes(a.value)||
           a.kind==='emoji'&&text(a.value,12)&&/\p{Extended_Pictographic}/u.test(a.value)||
           a.kind==='text'&&text(a.value,240)))throw Error('Invalid layer')
    }
    return scene
  }
  globalThis.MemeVoice=Object.freeze({names,bio,make,check,office,cutouts})
})()
