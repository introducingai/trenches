import {mkdtempSync,readFileSync,writeFileSync,cpSync,rmSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const parcels=resolve(process.argv[2],'parcels'),out=resolve(process.argv[3])
const tmp=mkdtempSync(join(tmpdir(),'plans-'))
try{
 const {edition,planSvg}=await import(pathToFileURL(join(parcels,'catalogue/edition.mjs')))
 cpSync(join(parcels,'catalogue'),join(tmp,'catalogue'),{recursive:true})
 // Expand the extraction scope in a disposable copy only.
 const script=readFileSync(join(parcels,'extract.mjs'),'utf8')
 const needle='for(const id of [3132,43,9,6])'
 assert.equal(script.split(needle).length,2)
 writeFileSync(join(tmp,'all.mjs'),script.replace(needle,'for(let id=1;id<=4000;id++)'))
 await import(pathToFileURL(join(tmp,'all.mjs')))
 mkdirSync(out)
 mkdirSync(join(out,'trenches'))
 let rows=[]
 for(let id=1;id<=4000;id++){
  const e=edition(id,3),recipe=readFileSync(join(tmp,'recipes',id+'.bin'))
  assert(recipe.length<=512 && recipe.readUInt16LE(4)===id && recipe[6]===e.family)
  if([6,9,43,3132].includes(id))assert.deepEqual(recipe,readFileSync(join(parcels,'recipes',id+'.bin')))
  writeFileSync(join(out,'trenches',id+'.bin'),recipe)
  writeFileSync(join(out,'trenches',id+'.svg'),planSvg(e))
  rows.push({id,family:e.family,form:e.form,stone:e.stone,pigment:e.pigment.name,study:e.evidence.site})
 }
 writeFileSync(join(out,'catalogue.json'),JSON.stringify(rows))
}finally{rmSync(tmp,{recursive:true,force:true})}
