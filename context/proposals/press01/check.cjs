const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path')
for(const [file,n] of [[process.argv[2],4000],[process.argv[3],20]]){
 const script=fs.readFileSync(file,'utf8').split('<script>')[1].split('</script>')[0]
 const els={},options=[]
 function el(s){return els[s]??={add(x){options.push(x)},selectedIndex:0,setAttribute(k,v){this[k]=v}}}
 vm.runInNewContext(script,{document:{querySelector:el,querySelectorAll:()=>[]},Option:class{constructor(v){this.v=v}}})
 assert.equal(options.length,n)
 const seen=new Set()
 for(let i=0;i<n;i++){
  const data=JSON.parse(el('pre').textContent)
  assert(!data.cutRoom.canSubmit&&!data.strata.listed)
  assert(!seen.has(data.ticket));seen.add(data.ticket)
  for(const s of ['#fit','#sound','#art']){
   if(el(s).disabled)continue
   el(s).onclick()
   const refs=[...el('article').innerHTML.matchAll(/src="([^"]+)"/g)]
   assert.equal(refs.length,s==='#sound'?4:2)
   for(const [,ref] of refs){
    if(ref.startsWith('data:'))assert(ref.includes(';base64,'))
    else assert(n===4000&&fs.existsSync(path.join(path.dirname(file),ref)))
   }
  }
  el('#next').onclick()
 }
 assert.equal(el('#pick').selectedIndex,0)
 el('#prev').onclick()
 assert.equal(el('#pick').selectedIndex,n-1)
 console.log(file,n,'tickets, mode references and wraparound passed')
}
