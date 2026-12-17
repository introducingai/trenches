const fs=require('fs'),assert=require('assert')
const [d,u]=fs.readFileSync('Press-09.html','utf8').split('<script>').slice(1).map(s=>s.split('</script>')[0])
Function(u)
assert(u.includes("let id=3132,mode='compare'"))
assert(u.includes("url(pressEight(id))"))
const {people,pressEight}=Function(d+';return {people,pressEight}')()
for(let i=1;i<=4000;i++){
 const p=people.render(i)
 if([6,9,3132,43].includes(i)){fs.mkdirSync("samples",{recursive:true});fs.writeFileSync("samples/"+i+"before.svg",pressEight(i));fs.writeFileSync("samples/"+i+"after.svg",p)}
 assert((p!==pressEight(i))===[43,3132].includes(i))
 if([43,3132].includes(i)){
 assert.equal(p.split('<g id="costume">')[1],pressEight(i).split('<g id="costume">')[1])
 assert(p===people.render(i)&&Buffer.byteLength(p)<24576)
 assert.equal(p.match(/#F24723/g).length,1)
 console.log(i,Buffer.byteLength(p))
 }
}
