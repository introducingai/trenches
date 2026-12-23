const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{stripTypeScriptTypes}=require('node:module'),hash=s=>require('node:crypto').createHash('sha256').update(s).digest('hex')
const [repo,press,dest]=process.argv.slice(2)
const read=f=>fs.readFileSync(f,'utf8'),local=f=>read(path.join(__dirname,f)),app=f=>read(path.join(repo,f))
const html=read(press)
assert.equal(hash(html),'93e5b5ad6b8a2b89cecb82f77a8c7805aa438b97b4ed81286dc89ccc6b18cb4b')
const base=html.split('<script>')[1].split('</script>')[0]
const wrap=(code,names)=>'(()=>{\n'+code.replace(/^import .*$/gm,'').replace(/^export /gm,'')+'\nreturn {'+names+'}})()'
const catalogue=['edition-pigments','kenan-study','source','edition'].map(n=>{
 const f=app('field/web/'+n+'.mjs')
 assert.equal(f,app('storefront/public/field-catalogue/'+n+'.mjs'))
 return f
}).join('\n')
const apps='const Field='+wrap(catalogue,'edition,planSvg')+',Market='+wrap('const {edition,planSvg}=Field;\n'+app('storefront/public/market-data.mjs'),'getEdition')+',Fry='+wrap(stripTypeScriptTypes(app('cut-room/lib/game/deep-fry.ts')),'DEEP_FRY_PRESETS,deepFryCanvas,deepFryCssFilter')+';'
const fixtures=Function(base+';return people.rows')()
const names=['highcoat','strapcoat','jersey','windbreaker','patchwork','whitesuit']
const founders=[6,9,43,3132]
const bins=Object.fromEntries(names.map(n=>[n,0]))
for(const craft of ['billposter','splicer']){
 const pool=fixtures.filter(g=>g.craft===craft&&!founders.includes(g.trench)).map(g=>[hash('05/'+g.trench),g]).sort(([a],[b])=>a<b?-1:1)
 assert.equal(pool.length,999)
 pool.forEach(([,g],j)=>{g.garment=names[(j+(craft==='splicer'?3:0))%6]})
}
for(const g of fixtures)if(names.includes(g.garment))bins[g.garment]++
const swap=(s,key,fn)=>{assert(s.includes(key),key);return s.replace(key,fn)}
let js=swap(base,'const style={',()=> 'const style={\n'+local('parts.js'))
js=swap(js,"if(g.overlay==='sash')",()=>local('style.js')+"\n if(g.overlay==='sash')")
js=swap(js,'function render(id){return pinned',()=> 'rows.splice(0,rows.length,...'+JSON.stringify(fixtures)+');function render(id){return pinned')
js+='\n'+apps+'\n'+local('bridge.js')
const page=local('index.html').replace('/*DATA*/',()=>js).replace('/*UI*/',()=>local('ui.js'))
fs.mkdirSync(dest,{recursive:true})
fs.writeFileSync(path.join(dest,'index.html'),page)
console.log('Assembly',bins,page.length)
