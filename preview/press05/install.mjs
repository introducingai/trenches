// Apply only to the in-memory Field assets or generated Strata output.
import {readFile,writeFile} from 'node:fs/promises'
export async function field(assets,file){
 const body=await readFile(file,'utf8')
 if(!body.includes('PRESS 05'))throw Error('Invalid preview')
 const entry=assets['/characters.html']
 if(!entry[1].includes('<main id="character-main">'))throw Error('Field shell changed')
 entry[1]=entry[1].replace('<main id="character-main">','$&<p><a href="/collection-preview.html#field/6">Explore paired collection studies</a></p>')
 assets['/collection-preview.html']=['text/html',body]
}
export async function market(dist,file){
 const body=await readFile(file,'utf8')
 if(!body.includes('PRESS 05'))throw Error('Invalid preview')
 await writeFile(new URL('collection-preview.html',dist),body)
 for(const f of ['index.html','collection.html','edition.html']){
  const url=new URL(f,dist),s=await readFile(url,'utf8')
  if(!s.includes('</body>'))throw Error('Market shell changed')
  const a='<a id="preview-link" style="position:fixed;bottom:18px;right:18px;z-index:22;padding:10px 16px;background:#161719;color:#feebd4" href="./collection-preview.html#strata/6">Pair preview</a>'
  await writeFile(url,s.replace('</body>',a+'<script type="module" src="./pair-link.mjs"></script></body>'))
 }
 await writeFile(new URL('pair-link.mjs',dist),`const id=Number(new URLSearchParams(location.search).get('id'))
if(Number.isInteger(id)&&id>=1&&id<=4000)document.querySelector('#preview-link').hash='strata/'+id`)
}
