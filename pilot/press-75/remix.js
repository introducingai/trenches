// The player confirms the quoted fragment. The rest is a fictional template.
// Monetary labels in the fee poster use a second amount only on explicit selection.
globalThis.Remix75=(()=>{
  function suggestion(card,text,hit){
    const patterns={
      'gas-headliner':/(?:R\$|US\$|\$|€|£)\s?\d+(?:[.,]\d+)?(?=\s+(?:(?:in|de|em|for)\s+)?(?:network fee|gas|gás|taxa|fees?))/iu,
      'two-key-trade':/\b\d{1,4}x\b/i,
      'farm-resume':/\b\d{1,6} (?:check-ins?|tasks?|dias|days|tarefas)\b/i,
      'crop-the-dip':/\b\d{1,4} (?:seconds?|minutos?|segundos?|horas?|minutes?|hours?)\b/i,
      'audio-da-tia':/\b\d{1,2}:\d{2}\b/,
      'empty-live':/\b\d+ (?:viewers?|espectadores?)\b/i,
      'human-intern':/\b\d+ captchas?\b/i
    }
    const exact=patterns[card.id]&&text.match(patterns[card.id])?.[0]
    const i=hit?text.toLowerCase().indexOf(hit):-1
    return exact?.length<=24?exact:i<0?'':text.slice(i,i+hit.length)
  }
  function adapt(s,id,i,lang,anchor,foil){
    const t=(a,b)=>lang==='pt'?b:a
    const labels=s.layers.filter(l=>l.kind==='text')
    function replace(n,value){
      const x=labels[n]
      const old=x.value
      x.size=Math.max(1,Math.floor(x.size*Math.min(1,old.length/value.length)))
      x.value=value
    }
    if(id==='gas-headliner'){
      const item=foil||t('the art','a arte')
      if(i===0)replace(3,t('opening act   /   ','abertura   /   ')+item)
      if(i===1)replace(3,foil||t('bonus','brinde'))
      if(i===2)replace(4,t('free with purchase   /   ','brinde   /   ')+item)
    }
    if(id==='crop-the-dip'&&i===0)replace(1,t('OUCH','AI'))
    if(id==='farm-resume'){
      if(i===0){replace(1,t('FINAL','FINAL'));replace(6,t('SOON','EM BREVE'))}
      if(i===1)replace(3,'+1')
      if(i===2)replace(1,t('crumbs','migalhas'))
    }
    if(id==='audio-da-tia'&&i===0)replace(2,'…')
    if(id==='pix-do-ex'){
      if(i===0)replace(2,t('hey','oi'))
      if(i===1)for(let n=1;n<=3;n++)replace(n,t('+ hey stranger','+ oi sumida'))
    }
    if(id==='palm-alibi'&&i<2){
      for(let n=0;n<3;n++){
        replace((i===0?1:2)+n*2,t('SITE ','LOCAL ')+(n+1))
        replace((i===0?2:3)+n*2,t('NOW','AGORA'))
      }
    }
    return s
  }
  return {suggestion,adapt}
})()

