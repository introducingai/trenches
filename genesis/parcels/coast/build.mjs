// Unsigned staging only. Neither the legacy inventory nor token art is rewritten.
import {edition} from '../catalogue/edition.mjs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,rmSync,realpathSync,mkdirSync} from 'node:fs'
import {join,resolve,basename,dirname,sep} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'

const root=resolve(import.meta.dirname,'../..')
const hash=b=>createHash('sha256').update(b).digest('hex')
const json=x=>JSON.stringify(x)+'\n'
const read=p=>readFileSync(join(root,p))
const inventory=JSON.parse(read('inventory.json'))
const founders=JSON.parse(read('residents/rig/founders.json'))
// Tide 09 surface and compact bust allowlist. No section or cutaway inputs.
const pairs=[
 [6,'court','lobo','6761f2632f619cd1e726c76fc0d9dc8f8b28dc6bac66a2052a7d510a4833c175','670eefa6b3ef05ff665b4c356b03f056184f53c854bcd835bfb60a328733ba8f'],
 [9,'traverse','graft','58e0a433ad00ed3ac042e912e2f7e6c76ea85d1f153de8e083c24ab2dfbfad9b','0b116e57efca43e3fb0663c6b5741829e299f0a4d7f15a49aee4de5d2ded992f']
]
function checked(data,digest,label){
 assert.equal(hash(data),digest,label)
 return data
}
function canonical(path){
 return checked(read(path),inventory[path].sha256,path)
}
export function catalogue(){
 const counts={Form:{},Stone:{},Pigment:{}}
 const entries=Array.from({length:4000},(_,i)=>{
  const e=edition(i+1,3)
  const attributes=Object.entries({Form:e.form,Stone:e.stone,Pigment:e.pigment.name}).map(([trait_type,value])=>{
   assert(value && typeof value==='string')
   const c=counts[trait_type]
   c[value]=(c[value]??0)+1
   return {trait_type,value}
  })
  return {id:e.id,attributes,study:e.evidence.site,pigmentOrigin:e.pigment.origin}
 })
 return {version:3,counts,entries}
}
export function stage(source,out){
 const dest=join(realpathSync(dirname(resolve(out))),basename(resolve(out)))
 assert(!dest.startsWith(root+sep),'stage outside genesis')
 const work=mkdtempSync(join(tmpdir(),'coast-'))
 const files=new Map()
 const index=catalogue()
 files.set('traits.json',json(index))
 try{
  for(const [id,key,name,s,p] of pairs){
   const recipe='parcels/recipes/'+id+'.bin'
   const bytes=canonical(recipe)
   assert(bytes.length<=512)
   const e=edition(id,3),f=founders[name]
   assert.equal(f.trench,id)
   assert.equal(f.family,e.family)
   assert.equal(f.bed,e.stone.toLowerCase())
   const dir=join(work,key)
   execFileSync('python3',['-B','parcels/render.py',recipe,dir],{cwd:root})
   const plate='public/'+key+'/plate.svg'
   const data=readFileSync(join(dir,'plate.svg'))
   assert.deepEqual(hash(data),hash(canonical(plate)))
   files.set(id+'-canonical.svg',data)
   const surface=checked(readFileSync(join(source,id+'s.svg')),s,'surface '+id)
   const portrait=checked(readFileSync(join(source,id+'p.svg')),p,'portrait '+id)
   assert(portrait.length<=24*1024)
   files.set(id+'-surface.svg',surface)
   files.set(id+'-portrait.svg',portrait)
   files.set(id+'-pair.json',json({trench:index.entries[id-1],resident:f,recipeBytes:bytes.length,recipeSha256:hash(bytes)}))
  }
  const manifest={status:'unsigned review',files:Object.fromEntries([...files].map(([k,b])=>[k,{bytes:Buffer.byteLength(b),sha256:hash(b)}]))}
  mkdirSync(dest)
  for(const [k,b] of files)writeFileSync(join(dest,k),b,{flag:'wx'})
  writeFileSync(join(dest,'manifest.json'),json(manifest),{flag:'wx'})
  return manifest
 }finally{rmSync(work,{recursive:true,force:true})}
}
if(import.meta.main){
 assert.equal(process.argv.length,4,'node build.mjs TIDE9 NEW_DIRECTORY')
 console.log(json(stage(...process.argv.slice(2))))
}
