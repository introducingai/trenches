const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8')
let h=read(process.argv[2]||'Press-05.html')
require('assert').equal(require('crypto').createHash('sha256').update(h).digest('hex'),'5fe53b1c49062cd925bde2b5f09755f6d3536fd904d78ded771b4e0bc95c9b5b')
const ui=h.split('<script>')[2].split('</script>')[0]
const next=ui.replace('let id=6','let id=10').replace('pair|field','pair|compare|field').replace("if(mode==='pair'){",`if(mode==='compare'){
 html=fig(url(oldFace(id)),'05 · Resident','Previous edition','05-resident-'+id+'.svg')+fig(url(oldCoast(id)),'05 · Trench','Previous edition','05-trench-'+id+'.svg')+resident()+trench()
 note=founders.has(id)?'Founder reference · unchanged':'Press 05 above · Press 06 below · '+setting(id).place+' / '+setting(id).sky
 }else if(mode==='pair'){`).replace("'Resident and home study · Select either image to enlarge it.'","founders.has(id)?'Founder reference · unchanged':setting(id).place+' / '+setting(id).sky+' · Select either image to enlarge it.'")
h=h.replace(ui,()=>next).replace('>Pair</button>','>Pair</button><button data-mode="compare">Compare</button>').replace(/Press 05/gi,'Press 06').replace('</script>',()=>['',read(__dirname+'/finish.js'),read(__dirname+'/coast.js'),'</script>'].join('\n'))
fs.writeFileSync('Press-06.html',h)
