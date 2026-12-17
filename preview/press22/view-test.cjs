const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
const cards=[],files=[],buttons=Array.from({length:3},()=>({setAttribute(){}}))
const gallery={dataset:{},append:c=>cards.push(c)}
const document={
 querySelector:k=>k==='main'?gallery:{},
 querySelectorAll:k=>k==='button'?buttons:cards.map(c=>c.ref),
 createElement(){return {ref:{style:{}},querySelector(){return this.ref}}}
}
const code=fs.readFileSync('Press-22.html','utf8').split('<script>')[1].split('</script>')[0]
vm.runInNewContext(code,{document,Blob,URL:{createObjectURL(b){files.push(b);return 'blob:'+files.length}}})
assert.equal(cards.length,8)
buttons.forEach((b,i)=>{b.onclick();assert.equal(gallery.dataset.mode,i)})
Promise.all(cards.map(async(c,i)=>{
 const id=c.innerHTML.match(/download="(\w+)-22.svg"/)[1]
 assert.equal(await files[i].text(),fs.readFileSync('samples/'+id+'.svg','utf8'))
 console.log(id,'viewer OK')
})).catch(e=>{console.error(e);process.exitCode=1})
