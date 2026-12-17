// Exercise embedded renderer and viewer event handlers with a minimal DOM.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const rows=[],buttons=Array.from({length:4},()=>({setAttribute(){}})),files=new Map()
const document={
 createElement(){return {style:{setProperty(k,v){this[k]=v}},querySelector(){return {style:{}}},insertAdjacentHTML(_,s){this.innerHTML+=s}}},
 querySelector(){return {append:r=>rows.push(r)}},
 querySelectorAll(k){return k==='button'?buttons:rows}
}
const code=fs.readFileSync('Press-20.html','utf8').split('<script>')[1].split('</script>')[0]
vm.runInNewContext(code,{document,Blob,URL:{createObjectURL(b){let id='blob:'+files.size;files.set(id,b);return id}}})
async function check(){
 assert.equal(rows.length,4)
 for(const b of buttons)b.onclick()
 assert.ok(rows.every(r=>r.style['--scale']===2.15))
 buttons[0].onclick()
 assert.ok(rows.every(r=>r.style['--scale']===1))
 for(const r of rows){
 const [,id,key]=r.innerHTML.match(/download="(\d+)-20.svg" href="(blob:\d+)"/)
 assert.equal(await files.get(key).text(),fs.readFileSync('samples/'+id+'.svg','utf8'))
 console.log('Viewer SVG',id,'OK')
 }}
check().catch(e=>{console.error(e);process.exitCode=1})
