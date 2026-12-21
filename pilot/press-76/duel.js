// Runs in Meme Surgery's editor closure. All votes live in memory only.
const match76=(()=>{
  const engine=Arena76
  let locale=L, lane='field', expanded=false, focus=0, display,trial,selected,round
  const tx=(en,pt)=>locale==='pt'?pt:en
  const opponent=()=>lane==='open'?'general':'quick'
  const laneButton=()=>button('open',lane==='open'?tx('Classic round','Rodada clássica'):tx('AI vs AI','IA × IA'),'plain76')
  const name=c=>'@'+c.url.split('/')[3]
  const button=(act,txt,cls='')=>'<button type="button" data-d76="'+act+'" class="d76 '+cls+'">'+txt+'</button>'
  const art=(i,label)=>'<canvas class="square76" aria-label="'+esc(label)+'" role="img" data-work76="'+i+'"></canvas>'
  const word=k=>({
    picture:tx('The image','A imagem'),line:tx('The line','A frase'),read:tx('Instant read','Entendi na hora'),
    detail:tx('The reference','A referência'),seen:tx('Felt familiar','Já vi essa'),none:tx('No reason','Sem motivo'),
    resident:lane==='inbox'?tx('Inbox','Caixa'):tx('Resident','Resident'),quick:tx('Baseline','Base'),general:tx('General AI','IA geral'),skip:tx('Skip','Pular'),
    tie:tx('Tie','Empate'),neither:tx('Neither','Nenhuma')
  })[k]||k
  function drawPage(html,works=[],view='vote'){
    display=view
    const nav='<nav class="top76"><b><i></i>MEME SURGERY <em>76</em></b><div>'+
      button('locale',tx('PT','EN'),'ton76')+button('about',tx('Rules','Regras'))+
      button('close',tx('Studio','Estúdio'),'ton76')+'</div></nav>'
    pop('<div class="page76 '+view+'76" lang="'+(locale==='pt'?'pt-BR':'en')+'">'+nav+html+'</div>')
    const el=$('.ssheet')
    el.classList.add('arena76')
    el.parentElement.classList.add('black75')
    el.setAttribute('aria-label',tx('CT round','Rodada CT'))
    $$('.g70 > :not(.smodal)').forEach(x=>x.inert=true)
    el.onclick=action
    el.onkeydown=e=>{
      if(e.key==='Escape'){e.preventDefault();closePop()}
      if(e.key==='Tab'){
        const list=[...el.querySelectorAll('button,a')]
        if(e.shiftKey&&e.target===list[0]){e.preventDefault();list.at(-1).focus()}
        else if(!e.shiftKey&&e.target===list.at(-1)){e.preventDefault();list[0].focus()}
      }
    }
    el.tabIndex=-1;el.focus({preventScroll:true})
    el.querySelectorAll('[data-work76]').forEach(can=>{
      const take=works[+can.dataset.work76]
      tiny73(can,take,view==='vote'?900:540,true,locale)
    })
    el.scrollTop=0
  }
  function setup(c){
    return '<div class="source76"><div><a target="_blank" rel="noopener noreferrer" href="'+esc(c.url)+'">'+esc(name(c))+
      '</a><span>'+c.date+'</span><a target="_blank" rel="noopener noreferrer" href="'+esc(c.ref)+'">'+
      (c.kind==='mirror'?tx('Mirror','Espelho'):tx('Context','Contexto'))+'</a></div><p>'+esc(c[locale])+'</p></div>'
  }
  function counter(n,N){
    return '<div class="progress76"><b>'+(lane==='inbox'?tx('Inbox','Caixa'):lane==='open'?tx('AI vs AI','IA × IA'):tx('CT round','Rodada CT'))+' · '+(n+1)+' / '+N+'</b><span>'+
      Array.from({length:N},(_,i)=>'<i class="'+(i===n?'now':i<n?'done':'')+'"></i>').join('')+'</span>'+
      button('toggle',expanded?tx('Side by side','Lado a lado'):tx('Enlarge','Ampliar'),'small76')+'</div>'
  }
  function play(){
    round=engine.session(locale,lane)
    trial=round.trial();selected=null
    if(!trial)return results()
    const {c,sides,index}=trial
    drawPage(counter(index,round.total)+setup(c)+
        '<div class="twins76 '+(expanded?'expand76':'')+'">'+sides.map((take,i)=>{
          const letter='AB'[i]
          return '<button class="pick76" data-d76="pick/'+letter+'" aria-pressed="false">'+art(i,tx('Meme ','Meme ')+letter)+'<strong>'+letter+'</strong></button>'
        }).join('')+'</div>'+
        '<div class="decision76"><strong>'+tx('Which would you send?','Qual você mandaria?')+'</strong><div>'+
        button('pick/tie',word('tie'))+button('pick/neither',word('neither'))+button('pick/skip',word('skip'),'skip76')+'</div></div>'+
        '<div class="why76" aria-live="polite"></div>'+
        '<p class="smallnote76">'+tx('Summaries of real X posts. Credits after the round. Votes stay in this tab.','Resumos de posts reais no X. Créditos no fim. Os votos ficam só nesta aba.')+'</p>'+
        '<div class="foot76">'+button('shelf',tx('Explore all cuts','Ver todas as versões'),'plain76')+
        laneButton()+button('switch',lane!=='inbox'?tx('New inbox rounds','Rodadas da caixa'):tx('Return to the eight','Voltar às oito'),'plain76')+'</div>',sides)
  }
  function pick(choice){
    if(choice==='skip'){round.vote(trial.c.id,trial.block,'skip');play();return}
    selected=choice
    $$('[data-d76^="pick/"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.d76==='pick/'+selected)))
    const field=$('.why76')
    field.innerHTML='<b>'+tx('Lock your pick','Confirmar escolha')+' · '+word(choice)+'</b><div>'+
        engine.reasonKeys.map(key=>button('why/'+key,word(key),key==='none'?'':'ton76')).join('')+'</div>'
    field.scrollIntoView({block:'nearest'})
  }
  function results(){
    const report=round.report()
    const rows=report.rows
    const points=k=>rows.filter(r=>r.winner===k).length
    const a=points('resident'),b=points(opponent()),label=lane==='inbox'?tx('Inbox wins','Vitórias da caixa'):tx('Resident wins','Vitórias dos Residents')
    const fresh=rows.filter(r=>!r.previewed).length
    const line=tx(fresh+' first views in this tab, '+(rows.length-fresh)+' repeats.',fresh+' pautas vistas pela primeira vez nesta aba e '+(rows.length-fresh)+' repetidas.')
    drawPage('<div class="lead76"><small>'+tx('Your ballot','Seu voto')+' · '+rows.length+' '+tx('pairs','duplas')+'</small>'+
      '<h2>'+a+' <span>×</span> '+b+'</h2><strong>'+label+' · '+(lane==='open'?tx('General AI wins','Vitórias da IA geral'):tx('Baseline wins','Vitórias da base'))+'</strong><p>'+word('tie')+' '+points('tie')+' &nbsp; '+word('neither')+' '+points('neither')+' &nbsp; '+tx('Skipped','Puladas')+' '+points('skip')+'</p></div>'+
      '<div class="buttons76">'+button('shelf',tx('See the cuts','Ver as versões'),'ton76')+
      button('export',tx('Export votes','Exportar votos'))+laneButton()+(lane!=='open'&&report.block<2?button('next',tx('Next cast','Outra escalação')):'')+
      button('clear',tx('Reset','Zerar'))+'</div>'+
      '<p>'+line+' '+tx('Results accumulate across casts. An export saves this ballot only. Reloading clears it.','Os placares somam as escalações. O arquivo guarda só os seus votos desta sessão. Recarregar apaga tudo.')+'</p>'+
      rows.map((r,i)=>{
        const c=round.events.find(z=>z.id===r.id)
        return '<div class="record76"><div><b>'+esc(name(c))+' · '+r.role+'</b><p>'+esc(c[locale])+'</p>'+
         '<small>A · '+word(r.a)+' &nbsp; B · '+word(r.a==='resident'?opponent():'resident')+' &nbsp; '+(r.pick==='skip'?'':word(r.reason))+'</small></div>'+
         button('record/'+i,esc(word(r.winner==='skip'?'skip':r.winner))+' · '+tx('View','Ver'))+'</div>'
      }).join(''),[],'result')
  }
  function shelf(){
    const items=round.events
    drawPage('<div class="lead76"><small>'+tx('Credits visible','Créditos visíveis')+'</small>'+
      '<h2>'+tx('All the cuts','Sala de edição')+'</h2><p>'+(lane==='open'?tx('Three Residents and a general AI. One Resident was drawn per post for the ballot.','Três Residents e uma IA geral. Um Resident sorteado por pauta para a votação.'):tx('All three Residents and their baseline matches, including the misses.','Três Residents e três versões da base em cada pauta, até as que erraram.'))+'</p></div>'+
      '<div class="buttons76">'+button('back',tx('Back to round','Voltar à rodada'),'ton76')+laneButton()+button('switch',lane!=='inbox'?tx('New inbox rounds','Rodadas da caixa'):tx('Return to the eight','Voltar às oito'))+'</div>'+
      items.map((c,i)=>'<button class="story76" data-d76="story/'+i+'"><span>'+esc(name(c))+' · '+c.date+'</span><b>'+esc(c[locale])+'</b></button>').join(''),[],'shelf')
  }
  let openPitches=[]
  function story(i,spot=-1){
    focus=i
    const c=round.events[i]
    engine.reveal(c.id)
    openPitches=['resident',opponent()].map(k=>engine.pitch(c,k))
    const works=[]
    const groups=openPitches.map((p,n)=>'<h3>'+(n?(lane==='open'?word('general'):tx('Instant captions · baseline','Legendas rápidas · base')):(c.kind==='inbox'?tx('Inbox templates','Moldes da caixa'):tx('Resident cuts','Versões dos Residents')))+'</h3><div class="strip76">'+p.takes.map((take,j)=>{
      const meta=n?(lane==='open'?General76[c.id][locale]:null):c.kind==='inbox'?null:Studies76[c.id][j][locale]
      const technique=meta?(Culture75.lookup(meta.card)?.[locale].name||tx('Original','Original')):''
      return '<div class="'+(j===spot?'spot76':'')+'"><button data-d76="edit/'+n+'/'+j+'">'+art(works.push(take)-1,take.role)+
        '<strong>'+take.role+'</strong><span>'+tx('Edit','Editar')+'</span></button>'+
        (meta?'<small>'+esc(technique)+'</small><p>'+esc(meta.note)+'</p>':'')+'</div>'
    }).join('')+'</div>').join('')
    drawPage('<div class="buttons76">'+button('back',tx('Back to round','Voltar à rodada'),'ton76')+
      button('shelf',tx('All posts','Todos os posts'))+button('more',tx('Next post','Outro post'))+'</div>'+setup(c)+
      '<p class="smallnote76">'+(c.kind==='inbox'?tx('A scheduled dispatch. Tap any image to edit.','Pauta agendada. Toque na arte para editar.'):tx('Original satire. The notes are each artist’s own critique. Choose any image to edit.','Sátira original. As notas são a autocrítica dos artistas. Toque numa imagem para editar.'))+'</p>'+groups,works,'story')
  }
  function about(){
    drawPage('<div class="lead76"><small>THE TRENCHES / PRESS 76</small><h2>'+tx('One post. Two replies.','Um post. Duas respostas.')+'</h2></div>'+
      '<p>'+tx('Choose the meme you would send to your group chat. Tap a reason to confirm. Neither means both missed. Skip leaves the pair unjudged.','Escolha o meme que você mandaria no grupo. Toque num motivo para confirmar. “Nenhuma” reprova as duas. “Pular” deixa a dupla sem voto.')+'</p><p>'+
      tx('Five December posts from public mirrors and three Brazilian posts from embedded tweets. Each summary has its original date. Click the handle for the original.','Cinco posts de dezembro em espelhos públicos e três brasileiros incorporados em reportagens. Você vê resumos com data. Toque no perfil para abrir o post original.')+'</p><p>'+
      tx('Three independent AI sessions each made an editable response to every brief. Each competes against the same role on the earlier caption tool. Positions change. Finish a round to reveal credits and try the other roles.','Três sessões independentes de IA criaram respostas editáveis para as pautas. Cada uma enfrenta o mesmo papel na ferramenta anterior. A posição varia. Termine a rodada para revelar os créditos e testar as outras profissões.')+'</p><p>'+
      tx('In AI vs AI, one randomly drawn Resident per story faces an AI with the same art tools and no character or culture cards. The draw stays fixed in both languages.','Em IA × IA, um Resident sorteado por pauta enfrenta uma IA com as mesmas ferramentas, sem personagem nem cartas de cultura. O sorteio vale para as duas línguas.')+'</p><p>'+
      tx('The inbox has its own score for later, template-based dispatches. A public mirror can disappear. No vote trains a model or posts to X.','As próximas pautas da caixa usam moldes e têm placar separado. Um espelho público pode sair do ar. O voto não treina modelos nem publica no X.')+'</p><div class="buttons76">'+button('back',tx('Play','Jogar'),'ton76')+button('shelf',tx('View the work','Ver as obras'))+'</div>',[],'rules')
  }
  function action(e){
    const b=e.target.closest('[data-d76]');if(!b)return
    const [act,v,i]=b.dataset.d76.split('/')
    switch(act){
      case 'pick':pick(v);break
      case 'why':if(selected){round.vote(trial.c.id,trial.block,selected,v);play()}break
      case 'back':play();break
      case 'shelf':shelf();break
      case 'story':story(+v);break
      case 'about':about();break
      case 'toggle':
        expanded=!expanded;$('.twins76').classList.toggle('expand76',expanded)
        b.textContent=expanded?tx('Side by side','Lado a lado'):tx('Enlarge','Ampliar');break
      case 'locale':
        locale=locale==='pt'?'en':'pt'
        round=engine.session(locale,lane)
        if(display==='story')story(round.events.indexOf(engine.info(openPitches[0]).c))
        else if(display==='shelf')shelf()
        else if(display==='rules')about()
        else play()
        break
      case 'close':closePop();break
      case 'next':round.next();play();break
      case 'clear':b.textContent=tx('Erase score?','Apagar placar?');b.dataset.d76='reset';break
      case 'reset':round.reset();play();break
      case 'export':json(round.report(),'Press-76-'+locale+'-'+lane);break
      case 'more':story((focus+1)%round.events.length);break
      case 'record':{
        const item=round.report().rows[+v]
        story(round.events.findIndex(c=>c.id===item.id),engine.roles.indexOf(item.role));break
      }
      case 'edit':{
        const p=openPitches[+v]
        closePop()
        if(L===locale)placeDraft(p,+i)
        else {done();o.desk.reopen(null,p,+i)}
        break
      }
      case 'open':lane=lane==='open'?'field':'open';play();break
      case 'switch':
        if(lane!=='inbox'&&!engine.live.length){
          drawPage('<div class="lead76"><h2>'+tx('No new posts yet','Sem pautas novas')+'</h2><p>'+
            tx('Only new, sourced dispatches from the private Listening Array enter here. Examples and repeats stay out.','Aqui só entram novas pautas com fonte do Listening Array privado. Exemplos e repetições ficam fora.')+
            '</p></div>'+button('back',tx('Back to round','Voltar à rodada'),'ton76'),[],'rules')
        }else{lane=lane!=='inbox'?'inbox':'field';play()}break
    }
  }
  return {play,challenge:()=>{lane='open';play()},library:()=>{round=engine.session(locale,lane);shelf()},sync:()=>{
    const item=engine.info(current)
    if(!item)return
    $('.headline73').dataset.act='works76'
    $('.headline73 span').textContent=name(item.c)+' · '+(word(item.method))
    $('.like73').innerHTML=b('works76',t('Compare cuts','Comparar versões'),'green')+b('arena76',t('Blind round','Rodada cega'))
  },inspect:()=>{
    const item=engine.info(current)
    if(!item)return
    lane=item.c.kind==='inbox'?'inbox':item.method==='general'||(item.method==='resident'&&lane==='open')?'open':'field';locale=L;round=engine.session(locale,lane)
    story(round.events.indexOf(item.c),choice)
  }}
})()

