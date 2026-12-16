import {catalogue,stage} from './build.mjs'
import {createHash} from 'node:crypto'
import {copyFileSync,existsSync,mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const data=catalogue()
assert.equal(createHash('sha256').update(JSON.stringify(data)+'\n').digest('hex'),'589c8d9971b311a936612f8847c6e9c84551ba3844cfdd7b779719a25d102e99')
data.entries.forEach((row,i)=>assert.equal(row.id,i+1))
console.log('4,000 catalogue records verified')
if(process.argv[2]){
 const root=mkdtempSync(join(tmpdir(),'check-'))
 try{
  const a=join(root,'a'), b=join(root,'b')
  const m=stage(process.argv[2],a)
  assert.deepEqual(stage(process.argv[2],b),m)
  for(const k of [...Object.keys(m.files),'manifest.json'])assert.deepEqual(readFileSync(join(a,k)),readFileSync(join(b,k)))
  assert.throws(()=>stage(process.argv[2],a),{code:'EEXIST'})
  copyFileSync(join(a,'6-portrait.svg'),join(root,'6s.svg'))
  assert.throws(()=>stage(root,join(root,'bad')),/surface 6/)
  assert(!existsSync(join(root,'bad')))
  console.log('Rebuild, overwrite and swapped surface checks passed')
 }finally{rmSync(root,{recursive:true,force:true})}
}
