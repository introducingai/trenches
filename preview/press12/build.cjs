const fs=require('fs'),assert=require('assert'),h=fs.readFileSync('Press-11.html','utf8')
assert.equal(require('crypto').createHash('sha256').update(h).digest('hex'),'dec3f757ffcd636c7b9a8a1b303ba5c403beb62d17558ba16b5766749dbdf26c')
const code=fs.readFileSync(__dirname+'/finish.js','utf8')
const out=h.replace('</script>',()=> '\n'+code+'\nconst prior12=people.render;people.render=id=>[6,9,43,3132].includes(id)?prior12(id):finish12(prior12(id),people.rows[id-1])\n</script>').replace('Press 11　','Press 12　').replace('url(original11(id))','url(prior12(id))').replace('11 · ','12 · ').replace('09 · ','11 · ').replace('11-resident-','12-resident-').replace('09-resident-','11-resident-').replace('let id=1,','let id=90,').replace('Press 09 vs Press 11','Press 11 vs Press 12')
 .replace('<button id="clear">','<select id="mask" aria-label="Mask"><option value="">All masks</option></select><select id="tool" aria-label="Tool"><option value="">All tools</option></select><button id="clear">')
 .replace("['kin','form','garment']","['kin','form','garment','mask','tool']")
 .replace("['garment',people.rows]","['garment',people.rows],['mask',people.rows],['tool',people.rows]")
 .replace('list=land.rows.filter(t=>',"list=land.rows.filter(t=>['mask' ,'tool'].every(k=>!document.getElementById(k).value||people.rows[t.id-1][k]===document.getElementById(k).value)&&")
const [d,u]=out.split('<script>').slice(1).map(x=>x.split('</script>')[0])
Function(u)
const {people,prior12}=Function(d+';return {people,prior12}')()
let max=0
fs.mkdirSync('samples',{recursive:true})
for(let i=1;i<=4000;i++){
 const a=prior12(i),b=people.render(i)
 assert.equal(a===b,[6,9,43,3132].includes(i))
 assert(b===people.render(i)&&!(/undefined|NaN/.test(b)))
 assert.deepEqual(a.match(/#(?:F24723|ED4729)/ig),b.match(/#(?:F24723|ED4729)/ig))
 max=Math.max(max,Buffer.byteLength(b))
 if([90,320,10,2,32,80,142,84,3,5,11].includes(i)){
 fs.writeFileSync('samples/'+i+'a.svg',a);fs.writeFileSync('samples/'+i+'b.svg',b)
 }
}
assert(max<=24576)
console.log(max)
fs.writeFileSync('Press-12.html',out)
