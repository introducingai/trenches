// Installed inside the existing editor. Reuses the studio's modal, paint,
// download, undo and autosave paths. No personal data leaves this panel.
const lab75 = (() => {
  const C=Culture75
  const words={
    drawing:t('The visual','O desenho'),line:t('The line','A frase'),
    timing:t('The timing','O timing'),local:t('The reference','A referência'),
    miss:t('Missed the joke','Não me pegou'),pass:t('No reason','Sem motivo')
  }
  let stacked=false,mode='cuts',keep=false,visible=[],finalist=null
  const btn=(key,label,cls='',args='')=>'<button type="button" class="bp75 '+cls+'" data-p75="'+key+'" '+args+'>'+label+'</button>'
  const img=(label,i)=>'<canvas class="art75" role="img" aria-label="'+esc(label)+'" data-img75="'+i+'"></canvas>'
  function show(name,body,draw=[],cls=''){
    pop('<div class="frame75 '+cls+'"><div class="cap75"><strong>'+name+'</strong><div>'+
      btn('library',t('Cards','Cartas'),'slim75')+btn('test',t('Blind test','Teste cego'),'slim75')+
      btn('close','×','x75','aria-label="'+t('Close','Fechar')+'"')+'</div></div>'+body+'</div>')
    const el=$('.ssheet')
    el.classList.add('lab75')
    el.setAttribute('aria-label',name)
    el.parentNode.classList.add('black75')
    $$('.g70 > :not(.smodal)').forEach(node=>{node.inert=true})
    el.onclick=act
    el.onkeydown=e=>{
      if(e.key==='Escape'){e.preventDefault();closePop()}
      if(e.key==='Tab'){
        const list=Array.from(el.querySelectorAll('button:not(:disabled),input'))
        if(e.shiftKey&&e.target===list[0]){e.preventDefault();list.at(-1).focus()}
        else if(!e.shiftKey&&e.target===list.at(-1)){e.preventDefault();list[0].focus()}
      }
    }
    el.querySelector('.x75').focus({preventScroll:true})
    el.querySelectorAll('[data-img75]').forEach(can=>{
      const entry=draw[+can.dataset.img75]
      tiny73(can,entry.take,entry.size||460,true)
    })
    el.scrollTop=0
  }
  function catalogue(){
    const hits=C.lookup(current.cardId)&&!current.fragment?[]:C.matches(current[L])
    const order=[...new Set([...hits.map(x=>x.card),...C.cards])]
    const draw=[]
    function tile(card){
      const x=card[L],match=hits.find(h=>h.card===card)
      const i=draw.push({take:C.pitch(card).takes[0],size:380})-1
      return '<button class="tile75" data-p75="info/'+card.id+'">'+img(x.name,i)+
        '<div><strong>'+esc(x.name)+'</strong><small>'+esc(match?t('Cue • ','Pista • ')+match.hits.join(' · '):x.anchor)+'</small></div></button>'
    }
    show(t('Culture cards','Cartas culturais'),
      '<div class="hero75"><div><h2>'+t('12 ways to remix','12 jeitos de remixar')+'</h2><p>'+
      t('Pick a joke. Open three editable takes. All briefs are fictional.','Escolha uma piada e abra três versões editáveis. As pautas são fictícias.')+
      '</p></div>'+btn('test',t('Judge a pair','Julgar uma dupla'),'mint75')+'</div>'+
      (hits.length?'<p class="match75">'+t('Keyword suggestions for the open post come first.','Sugestões por palavra da pauta atual aparecem primeiro.')+'</p>':'')+
      '<div class="tiles75">'+order.map(tile).join('')+'</div>',draw,'gallery75')
    // Gallery exposes the lead cuts. Mark them conservatively, even below the fold.
    C.cards.forEach(c=>C.seen.add(c.id))
  }
  function info(id){
    const card=C.lookup(id),x=card[L],other=card[pt?'en':'pt'],p=C.pitch(card)
    const reuse=!current.cardId||current.fragment
    const hit=C.matches(current[L]).find(h=>h.card===card)?.hits[0]||''
    const direct=Remix75.suggestion(card,current[L],hit)
    C.seen.add(id)
    const buttons=p.takes.map((take,i)=>'<button data-p75="cut/'+id+'/'+i+'" class="version75">'+
      img(x.angles[i],i)+'<strong>'+esc(take.role)+'</strong><small>'+esc(x.angles[i])+'</small></button>').join('')
    show(esc(x.name),
      '<div class="lead75"><small>'+t('FICTIONAL BRIEF','PAUTA FICTÍCIA')+'</small><h2>'+
      esc(x.story).replace(esc(x.anchor),'<mark>'+esc(x.anchor)+'</mark>')+'</h2></div>'+
      '<div class="three75">'+buttons+'</div><p class="tap75">'+t('Tap any version to edit it.','Toque numa versão para editar.')+'</p>'+
      '<div class="memo75"><div><b>'+t('The move','O truque')+'</b>'+esc(x.rule)+'</div><div><b>'+
      (pt?'Brasil':'CT')+'</b>'+esc(x.local)+'</div><div><b>'+t('When to pass','Quando pular')+'</b>'+esc(x.skip)+'</div></div>'+
      '<details><summary>'+esc(other.name)+' · '+(pt?'EN':'PT-BR')+'</summary><p>'+esc(other.story)+'</p><p>'+esc(other.rule+' '+other.local+' '+other.skip)+'</p></details>'+
      (reuse?'<div class="reuse75"><b>'+t('Remix your post','Remixe sua pauta')+'</b><p>'+esc(current[L])+
        '</p><label>'+t('Choose an exact detail, up to 24 characters. The other lines are editable fiction.','Escolha um trecho exato de até 24 caracteres. O resto é ficção editável.')+
        '<input id="frag75" maxlength="24" value="'+esc(direct||'')+'"></label>'+
        (id==='gas-headliner'?'<label>'+t('Opening act · another detail from the post (optional)','Abertura · outro trecho da pauta (opcional)')+'<input id="foil75" maxlength="12"></label>':'')+btn('reuse/'+id,t('Remix three ways','Criar três versões'),'mint75')+'</div>':''),
      p.takes.map(take=>({take})), 'info75')
  }
  const now=()=>C.session(L,mode)
  function test(){
    const s=now(),trial=s.trial()
    if(!trial)return summary()
    finalist=null
    const {card,index,sides}=trial
    const label=t('Blind test','Teste cego')
    show(label,
      '<div class="bar75"><div>'+btn('mode/cuts',t('Two Residents','Dois Residents'),mode==='cuts'?'on75':'')+
      btn('mode/quick',t('Card vs original','Carta × original'),mode==='quick'?'on75':'')+'</div>'+
      '<span>'+(index+1)+' / '+C.cards.length+'</span></div>'+
      '<p class="brief75">'+esc(card[L].story)+'</p>'+
      '<div class="duo75'+(stacked?' stack75':'')+'">'+sides.map((side,i)=>{
        const k='AB'[i]
        return '<button data-p75="pick/'+k+'" class="pair75" aria-pressed="false">'+img(t('Cut ','Versão ')+k,i)+'<strong>'+k+'</strong></button>'
      }).join('')+'</div>'+
      btn('enlarge',stacked?t('Side by side','Lado a lado'):t('Enlarge both','Ampliar as duas'),'slim75 size75')+
      '<div class="question75"><b>'+t('Which would you send?','Qual você mandaria?')+'</b><div>'+
      btn('pick/tie',t('Tie','Empate'))+btn('pick/neither',t('Neither','Nenhuma'))+btn('skip',t('Skip','Pular'))+'</div></div>'+
      '<div id="reason75"></div><div class="bottom75"><label><input id="save75" type="checkbox" '+(keep?'checked':'')+'>'+
      t('Keep my next votes in this tab for export','Guardar meus próximos votos nesta aba para exportar')+'</label>'+
      btn('results',t('Results','Resultados')+' · '+s.count,'slim75')+'</div>'+
      '<p class="fine75">'+(mode==='quick'?t('An authored version faces the old instant caption tool.','Uma versão de estúdio enfrenta a antiga legenda automática.'):
        t('Two of three authored takes. Credits appear after your vote.','Duas de três versões de estúdio. Créditos só depois do voto.'))+' '+
      t('Fictional briefs. No upload or training.','Pautas fictícias. Sem envio ou treino.')+
      (trial.previewed?t(' Possible prior exposure.',' Você pode já ter visto a arte.'):'')+'</p>',
      sides.map(x=>({take:x.take,size:860})),'bench75')
    $('#save75').onchange=e=>{keep=e.target.checked}
  }
  function pick(k){
    finalist=k
    $$('[data-p75^="pick/"]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.p75==='pick/'+k)))
    const target=$('#reason75')
    target.innerHTML='<b>'+t('Lock in your pick','Confirmar escolha')+' · '+esc(({neither:t('Neither','Nenhuma'),tie:t('Tie','Empate')})[k]||k)+'</b><div>'+
      Object.entries(words).map(([key,label])=>btn('why/'+key,label,key==='pass'?'':'mint75')).join('')+'</div>'
    target.scrollIntoView({block:'nearest'})
  }
  let reveal
  function confirm(reason){
    if(!finalist)return
    const s=now(),n=s.trial()
    const row=s.vote(n.card.id,finalist,reason,keep)
    reveal=n
    const x=n.card[L]
    show(t('Credits','Créditos'),
      '<div class="lead75"><small>'+esc(x.name)+'</small><h2>'+esc(x.story)+'</h2></div>'+
      '<div class="duo75">'+n.sides.map((side,i)=>'<button class="version75" data-p75="edit/'+i+'">'+img('AB'[i],i)+
        '<strong>'+('AB'[i]===row.pick?'✓ ':'')+'AB'[i]+' · '+esc(side.take.role)+'</strong><small>'+
        (side.kind==='quick'?t('Original tool','Ferramenta original'):esc(x.angles[side.i]))+' · '+t('Edit','Editar')+'</small></button>').join('')+
      '</div><div class="row75">'+btn('info/'+n.card.id,t('See all three','Ver as três'))+
      btn('test',s.progress<12?t('Next pair','Próxima dupla'):t('Finish','Terminar'),'mint75')+'</div>'+
      '<p class="fine75">'+(keep?t('Saved in this tab.','Guardado nesta aba.'):t('Vote discarded after reveal.','Voto descartado após a revelação.'))+' '+esc(x.rule)+'</p>',
      n.sides.map(side=>({take:side.take,size:720})),'bench75')
  }

  function summary(){
    const s=now(),rows=s.report().rounds
    const result=r=>r.pick==='neither'?t('Neither','Nenhuma'):r.pick==='tie'?t('Tie','Empate'):r.pair[r.pick==='A'?0:1].kind==='quick'?t('Original','Original'):r.pair[r.pick==='A'?0:1].role
    show(t('Results','Resultados'),
      '<div class="lead75"><small>'+L.toUpperCase()+' · '+(mode==='quick'?t('Card vs original','Carta × original'):t('Two Residents','Dois Residents'))+
      '</small><h2>'+s.progress+' / 12 · '+s.count+t(' saved',' salvos')+'</h2></div>'+
      '<p>'+t('Only votes you chose to keep are shown. Reloading erases them. Export saves a local JSON file.','Só aparecem os votos que você quis guardar. Recarregar apaga tudo. A exportação gera um arquivo JSON local.')+
      '</p><div class="row75">'+(s.count?btn('export',t('Export votes','Exportar votos'),'mint75'):'')+
      (s.progress<12?btn('test',t('Resume','Continuar')):'')+btn('clear',t('Reset this test','Zerar este teste'))+
      btn('mode/'+(mode==='cuts'?'quick':'cuts'),mode==='cuts'?t('Card vs original','Carta × original'):t('Two Residents','Dois Residents'))+
      '</div><div class="list75">'+rows.map(r=>'<div><b>'+esc(C.lookup(r.card)[L].name)+'</b>'+esc(result(r))+' · '+words[r.reason]+'</div>').join('')+'</div>',[],'info75')
  }
  function open(p,i){closePop();placeDraft(p,i)}
  function act(e){
    const b=e.target.closest('[data-p75]')
    if(!b)return
    const [key,v,index]=b.dataset.p75.split('/')
    switch(key){
      case 'close':closePop();break
      case 'library':catalogue();break
      case 'info':info(v);break
      case 'test':test();break
      case 'cut':open(C.pitch(C.lookup(v)),+index);break
      case 'edit':open(reveal.sides[+v].p,reveal.sides[+v].i);break
      case 'reuse':{
        const frag=$('#frag75').value.trim()
        if(!frag||!current[L].includes(frag)){notify(t('Copy a short phrase from your post.','Copie um trecho da sua pauta.'));break}
        const foil=$('#foil75')?.value.trim()||''
        if(foil&&!current[L].includes(foil)){notify(t('Use a second detail from this post.','Use outro trecho dessa pauta.'));break}
        open(C.pitch(C.lookup(v),current,frag,foil),0);break
      }
      case 'mode':mode=v;test();break
      case 'results':summary();break
      case 'pick':pick(v);break
      case 'enlarge':stacked=!stacked;$('.duo75').classList.toggle('stack75',stacked);b.textContent=stacked?t('Side by side','Lado a lado'):t('Enlarge both','Ampliar as duas');break
      case 'skip':now().vote(now().trial().card.id,'skip',null,false);test();break
      case 'why':confirm(v);break
      case 'export':json(now().report(),'Press-75-'+mode+'-'+L);break
      case 'clear':
        b.dataset.p75='reset';b.textContent=t('Confirm erase','Confirmar exclusão');break
      case 'reset':now().reset();keep=false;test();break
    }
  }
  function sync(){
    const card=C.lookup(current.cardId)
    const holder=$('.like73')
    if(!card){
      if(holder)holder.insertAdjacentHTML('afterbegin',b('cards75',t('Try a card','Usar carta'),'green'))
      return
    }
    if(!(location.hash==='#bench'&&!globalThis.didBoot75))C.seen.add(card.id)
    const headline=$('.headline73')
    headline.dataset.act='info75'
    headline.querySelector('span').textContent=(current.fragment?'Remix · ':t('Fiction · ','Ficção · '))+card[L].name+'  ⌄'
    holder.innerHTML=b('bench75',t('Blind test','Teste cego'),'green')+b('info75',t('How it works','Como funciona'))+
      '<p>'+esc(card[L].rule)+'</p>'
  }
  return {sync,info,catalogue,test}
})()
