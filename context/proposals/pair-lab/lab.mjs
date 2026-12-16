// Rehearsal only. No production seed, draw, mint or renderer writes.
import {edition} from '../../../genesis/parcels/catalogue/edition.mjs'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const read = name => JSON.parse(readFileSync(new URL('../../../genesis/residents/rig/'+name+'.json',import.meta.url)))
const rig=read('rig'), fit=read('compat'), founders=Object.values(read('founders'))
const words=s=>s.split(' ')
const kin=words('anvil crest fan dome heart cowl spire hook')
const crafts=words('vandal captionist billposter splicer')
const tools=['blade needle scalpel stitch-hook pole-roller','brush stamp quill type-stick liner-brush','pastepot spatula roller poster-roll bucket-brush','filmloop reel splicer tape burned-disc'].map(words)
const clothes=['cowlrobe wraprobe biasrobe foldedcape poncho splitrobe stoledrape tabard','strapcoat highcoat windbreaker jersey white-suit patched-jacket'].map(words)
const overlays=['none sash cord-wrap shoulder-drape rope-collar','none straps bandolier rivet-yoke chest-strap'].map(words)
const beds={'chalk':['silver'],'ironstone':['gold','emerald'],'grey marl':['niobium'],'ochre shale':['sapphire']}
const types=words('plain patched mottled veined')
const fields=words('bone sand poster-wall survey strata sky gallery dots flare catalogue night rooftops tiles')
const prints=words('none misregister paste tear stamp tape splatter redact halo caption')
const schema={
 kin,craft:crafts,skin:types,garment:clothes.flat(),overlay:[...new Set(overlays.flat())],
 collar:words('band cowl high wrap'),markings:words('none brow dome slit piercing liner crown-line'),
 mask:words('bandana grill pleated riveted stitched toothgrill toothpick'),
 headgear:words('none mirror shades dish'),toolIndex:[0,1,2,3,4],field:fields,
 disc:words('solid ring broken absent'),print1:prints,print2:prints,
 texture:words('none stipple dots hatch wood crease riso'),sticker:words('none seal mole crow dog emblem badge fragment chair'),
 wear:words('none tear holes fold worn strip'),colourway:words('A B C')
}
// Craft selects the wardrobe. Unused Assembly indices must fail decoding.
const entries=Object.entries({...schema,garment:clothes[0],overlay:overlays[0]})
function wardrobe(key,craft,pool){
 const l=crafts.indexOf(craft)>>1
 return key==='garment'?clothes[l]:key==='overlay'?overlays[l]:pool
}
const capacity=entries.reduce((v,[,pool])=>v*BigInt(pool.length),1n)

assert(capacity<=1n<<48n)
function valid(g){
 const c=crafts.indexOf(g.craft), l=c>>1, f=fit[g.kin]
 assert(f && c>=0 && clothes[l].includes(g.garment) && overlays[l].includes(g.overlay))
 assert(f.mask.includes(g.mask) && f.collar.includes(g.collar))
 assert(g.headgear==='none'||f.headgear.includes(g.headgear))
 assert(g.markings!=='brow'||g.kin==='fan')
 assert(g.markings!=='dome'||g.kin==='dome')
 assert(g.markings!=='crown-line'||g.headgear==='none')
 assert(g.mask!=='toothpick'||g.craft!=='vandal')
 assert(g.disc!=='absent'||g.field!=='night'||!['crest','cowl','hook'].includes(g.kin))
 assert(g.print2==='none'||(g.print1!=='none'&&prints.indexOf(g.print1)<prints.indexOf(g.print2)))
 assert([0,1].includes(g.ore)&&Number.isInteger(g.donor)&&g.donor>=0&&g.donor<=8)
 assert(!g.donor||(kin[g.donor-1]!==g.kin && g.markings==='none' && g.skin==='plain'))
}
export function encode(g){
 valid(g)
 let v=0n
 for(const [key,pool] of entries){
  const i=wardrobe(key,g.craft,pool).indexOf(g[key]); assert(i>=0,key)
  v=v*BigInt(pool.length)+BigInt(i)
 }
 return ((v<<16n)+BigInt(g.ore*256+g.donor)).toString(16).padStart(16,'0')
}
export function decode(hex){
 assert(/^[0-9a-f]{16}$/.test(hex))
 let v=BigInt('0x'+hex)
 const g={ore:Number(v>>8n&255n),donor:Number(v&255n)}
 v>>=16n
 for(const [key,pool] of entries.slice().reverse()){
  const n=BigInt(pool.length); g[key]=Number(v%n);v/=n
 }
 assert.equal(v,0n)
 for(const [key,pool] of entries)g[key]=wardrobe(key,g.craft,pool)[g[key]]
 valid(g);return g
}
const hash=s=>createHash('sha256').update(s).digest('hex')
const fixed=Object.fromEntries(founders.map(f=>[f.trench,f]))
export function pair(id,g){
 const e=edition(id,3),bed=e.stone.toLowerCase(),c=crafts.indexOf(g.craft)
 const ore=beds[bed];assert(ore && rig.families[e.family])
 return {home:id,family:e.form,lines:rig.families[e.family],bed,inks:rig.colourways[bed][g.colourway],
 mineral:g.ore?ore[id%ore.length]:null,donorKin:kin[g.donor-1]??null,
 lineage:c<2?'Contour':'Assembly',tool:tools[c][g.toolIndex],
 signal:['mask slash','brush tip','seal band','splice tab'][c],
 study:['roof marks','sign rail','paste wall','tape stall'][c]}
}
export function run(seed='PAIR-LAB-v1'){
 const ids=Array.from({length:4000},(_,i)=>i+1).filter(i=>!fixed[i])
 function deal(list,count,label){
  const deck=list.flatMap((v,i)=>Array(count(i)-founders.filter(f=>f[label]===v).length).fill(v))
  assert.equal(deck.length,ids.length)
  return deck.map((v,i)=>[hash(JSON.stringify([seed,label,i])),v]).sort(([a],[b])=>a<b?-1:a>b?1:0).map(x=>x[1])
 }
 const ks=deal(kin,i=>i<6?560:320,'kin'),cs=deal(crafts,()=>1000,'craft')
 const specials=new Set(crafts.flatMap(c=>ids.filter((_,i)=>cs[i]===c).sort((a,b)=>{
  const h=n=>hash(JSON.stringify([seed,'special',n]));return h(a)<h(b)?-1:h(a)>h(b)?1:0
 }).slice(0,6)))
 const rows=[],seen=new Set()
 function add(id,g,kind){
  const code=encode(g);assert.deepEqual(decode(code),g)
  const {colourway,...visible}=g
  const key=encode({...visible,colourway:'A'})
  if(seen.has(key))return false
  seen.add(key);rows.push({kind,code,...g,...pair(id,g)});return true
 }
 for(const f of founders){
  const g=Object.fromEntries(entries.map(([k,p])=>[k,f[k]??p[0]]))
  g.toolIndex=tools[crafts.indexOf(f.craft)].indexOf(f.tool)
  assert(add(f.trench,{...g,ore:0,donor:0},'founder'))
  assert.equal(rows.at(-1).bed,f.bed);assert.equal(edition(f.trench).family,f.family)
 }
 const tiers={common:0,uncommon:0,rare:0,legendary:0}
 ids.forEach((id,i)=>{
  const k=ks[i],c=cs[i],l=crafts.indexOf(c)>>1,f=fit[k]
  for(let retry=0;retry<100;retry++){
   let j=0
   const rand=()=>parseInt(hash(JSON.stringify([seed,i,retry,j++])).slice(0,12),16)/2**48
   const pick=a=>a[Math.floor(rand()*a.length)]
   const item=pool=>{
    const n=rand(),tier=n<.60?'common':n<.90?'uncommon':n<.99?'rare':'legendary'
    tiers[tier]++
    // Temporary art bins, never promote a rare accessory to a common slot.
    const bin=x=>['dish','shades','toothgrill','white-suit','piercing'].includes(x)?'rare':
     ['patched-jacket','foldedcape','rivet-yoke','rope-collar','crown-line'].includes(x)?'legendary':
     ['mirror','stitched','liner','windbreaker','poncho','bandolier','shoulder-drape'].includes(x)?'uncommon':'common'
    const candidates=pool.filter(x=>bin(x)===tier)
    return pick(candidates.length?candidates:pool.filter(x=>bin(x)==='common'))
   }
   const opt=(pool,empty)=>rand()<empty?'none':pick(pool.slice(1))
   const donor=rand()<.02?kin.indexOf(pick(kin.filter(x=>x!==k)))+1:0
   const headgear=item(['none',...f.headgear])
   const field=pick(fields),dark=field==='night'&&['crest','cowl','hook'].includes(k)
   const p=opt(prints,.4),q=p!=='none'&&rand()<.15?pick(prints.filter(x=>x!==p&&x!=='none')):'none'
   const [print1,print2]=q==='none'?[p,q]:[p,q].sort((a,b)=>prints.indexOf(a)-prints.indexOf(b))
   const g={kin:k,craft:c,skin:donor?'plain':pick(types),garment:item(clothes[l]),overlay:item(overlays[l]),
    collar:pick(f.collar),markings:donor?'none':item(['none','slit','piercing','liner',...(headgear==='none'?['crown-line']:[])]),
    mask:item(f.mask.filter(x=>x!=='toothpick'||c!=='vandal')),headgear,toolIndex:pick(schema.toolIndex),
    field,disc:!dark&&rand()<.03?'absent':pick(schema.disc.slice(0,3)),print1,print2,
    texture:opt(schema.texture,.35),sticker:opt(schema.sticker,.60),wear:opt(schema.wear,.5),
    colourway:pick(schema.colourway),ore:Number(rand()<.03),donor}
   if(add(id,g,specials.has(id)?'special-placeholder':'resident'))return
  }
  throw Error('Duplicate exhaustion '+id)
 })
 return {rows:rows.sort((a,b)=>a.home-b.home),tierRequests:tiers}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {rows,tierRequests}=run(process.argv[2])
 const count=k=>Object.fromEntries([...new Set(rows.map(r=>r[k]))].map(v=>[v,rows.filter(r=>r[k]===v).length]))
 console.log(JSON.stringify({capacity:String(capacity),sha256:hash(JSON.stringify(rows)),kin:count('kin'),craft:count('craft'),family:count('family'),kind:count('kind'),mineral:count('mineral'),chimera:rows.filter(r=>r.donor).length,tierRequests},null,2))
}
