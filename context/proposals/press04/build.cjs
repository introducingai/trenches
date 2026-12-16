// Run from the directory containing Press-02.html, Press-03.html and Run01.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict')
const sha=x=>crypto.createHash('sha256').update(x).digest('hex')
const text=p=>fs.readFileSync(p,'utf8')
const local=f=>text(__dirname+'/'+f)
function pinned(f,h){const s=text(f);assert.equal(sha(s),h,f);return s}
function renderer(n,h){return pinned('Press-0'+n+'.html',h).split('<script>')[1].split('</script>')[0]}
const a=renderer(2,'8c3294cf24b312c7b720c1abc3c9fe02c9dbe238dd6d8515d2a51e00440698ee')
const b=renderer(3,'6fb6c083c131ba1fade7314528afae0c73a438ad0e20181aab9d702971f06fd4')
const mods=JSON.parse(pinned('Run01/modules.json','e29705f0193d8214c7d000e9c2ec4d319017d9488ac729e7f343dd2672b09e47'))
const files={},keys={}
for(const m of mods){
 keys[m.ticket]=m.field.sha256
 if(!m.archive)continue
 const pair=files[m.ticket]={}
 for(const [kind,v] of Object.entries(m.archive)){
  const get=f=>fs.readFileSync('Run01/'+v.archive+'/'+f)
  const manifest=JSON.parse(get('manifest.json'))
  assert.equal(manifest.kind,kind)
  assert.equal(manifest.profile,v.profile)
  const img=get('plate.svg'),wav=get('carrier.wav'),xy=get('trace.bin')
  assert.equal(sha(img),v.art);assert.equal(v.art,manifest.artSha256)
  assert.equal(sha(wav),v.wav);assert.equal(v.wav,manifest.wavSha256)
  assert.equal(sha(xy),manifest.traceTableSha256);assert.equal(xy.length,2048)
  pair[kind]={manifest,svg:img.toString('base64'),wav:wav.toString('base64'),xy:xy.toString('base64')}
 }
}
assert.deepEqual(Object.keys(files),['6','9','43','3132'])
const bundle='const land=(()=>{'+a+';return {rows,recipes,render}})(),people=(()=>{'+b+';return {rows,render}})(),archive='+JSON.stringify(files)+',keys='+JSON.stringify(keys)+';\n'+local('pair.js')
const api=Function(bundle+';return {pair,land,people}')()
assert.equal(mods.length,4000)
for(const m of mods){
 const id=m.ticket,{g,t}=api.pair(id)
 assert.equal(t.id,id);assert.equal(t.family,g.family);assert.equal(g.trench,id)
 assert.equal(g.bed,t.stone.toLowerCase());assert.equal(t.form,m.field.form)
 assert.equal(sha(Buffer.from(api.land.recipes[id-1],'base64')),m.field.sha256)
 assert.equal(g.tool,m.cutRoom.tool);assert.equal(g.craft,m.cutRoom.craft)
 assert.equal(m.cutRoom.canSubmit,false);assert.equal(m.strata.listed,false)
}
const html=local('view.html').replace('/*DATA*/',()=>bundle).replace('/*UI*/',()=>local('ui.js'))
fs.writeFileSync('Press-04.html',html)
console.log('4000 tickets, 8 archive sets',html.length)
