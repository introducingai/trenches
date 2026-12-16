const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict')
const hash=x=>crypto.createHash('sha256').update(x).digest('hex')
const scripts=fs.readFileSync('Press-04.html','utf8').split('<script>').slice(1).map(s=>s.split('</script>')[0])
assert.equal(scripts.length,2)
const els={},get=q=>els[q]??={value:'',dataset:{},add(){},setAttribute(k,v){this[k]=v},pause(){this.paused=true}}
const modes=['pair','field','strata','cut','audio'].map(mode=>Object.assign(get('mode'+mode),{dataset:{mode}}))
const founders=[6,9,3132,43].map(id=>Object.assign(get('home'+id),{dataset:{id}}))
const audio=[get('left'),get('right')]
const dom={querySelector:get,querySelectorAll:q=>({'[data-mode]':modes,'[data-id]':founders,audio}[q]||[])}
const api=Function('document','Option',scripts.join('\n')+';return {pair,plan,land,people,archive,bytes,jump}')(dom,class{})
const body=()=>get('article').innerHTML
for(const f of founders){
 f.onclick();modes[0].onclick();assert(body().includes(api.pair(f.dataset.id).g.name))
 modes[1].onclick();assert(body().includes('Measured cut'))
 modes[2].onclick();assert(body().includes('Save study record'))
 modes[4].onclick();assert.equal(body().split('<audio').length,3)
 audio[1].paused=false;audio[0].onplay();assert(audio[1].paused)
 for(const x of Object.values(api.archive[f.dataset.id])){
  assert.equal(hash(api.bytes(x.svg)),x.manifest.artSha256)
  assert.equal(hash(api.bytes(x.wav)),x.manifest.wavSha256)
  assert.equal(hash(api.bytes(x.xy)),x.manifest.traceTableSha256)
 }
}
api.jump(1);assert(!body().includes('<audio'))
modes[3].onclick();get('#setup').value='Draft A';get('#setup').oninput()
get('#next').onclick();assert.equal(get('#setup').value,'')
get('#prev').onclick();assert.equal(get('#setup').value,'Draft A')
modes[0].onclick()
for(const k of new Set(api.people.rows.map(g=>g.kin)))for(const shape of new Set(api.land.rows.map(t=>t.form))){
 get('#kin').value=k;get('#form').value=shape;get('#form').onchange()
 const {g,t}=api.pair(+get('#number').value)
 assert.equal(t.form,shape);assert.equal(g.kin,k)
}
api.jump(4000);get('#next').onclick();assert.equal(+get('#number').value,1)
const resident=JSON.parse(fs.readFileSync('proofs/index.json'))
let hashes=''
for(let id=1;id<=4000;id++){
 assert(api.plan(id).svg.includes('<clipPath'))
 assert.equal(hash(api.people.render(id)),resident[id-1].sha256)
 hashes+=hash(api.land.render(id))+'  '+id+'.svg\n'
}
assert.equal(hash(hashes),'8e5373c7dbd8a125ec2a287140a693ae6a384d1307c45c90ccd5217f3455bf87')
console.log('8000 hashes, 4000 plans, archive hashes, 32 filters, navigation, simulated audio and drafts passed')
