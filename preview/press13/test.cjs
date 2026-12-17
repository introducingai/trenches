const assert=require('node:assert/strict'),fs=require('fs')
const h=fs.readFileSync('Press-13.html','utf8')
const src=h.split('<script>')[1].split('</script>')[0]
const {crossing,coast12,section13,people,land}=Function(src+';return {crossing,coast12,section13,people,land}')()
assert.deepEqual(crossing('M10 400L30 400 30 550 10 550ZM29 410L38 410 38 550 29 550ZM40 400L60 400 60 550 40 550Z'),{y:540,spans:[[10,38],[40,60]]})
assert.throws(()=>crossing('M0 0L2 2 4 0Z'))
const prev=Function(fs.readFileSync('Press-12.html','utf8').split('<script>')[1].split('</script>')[0]+';return {people,land}')()
assert.deepEqual(prev.land.recipes,land.recipes)
for(let i=1;i<=4000;i++){
 assert.equal(people.render(i),prev.people.render(i))
}
for(const id of [6,9,43,3132,10,2,4,90,1,3,11,12]){
 const a=prev.land.render(id)
 assert.equal(a,coast12(id))
 assert.equal(land.render(id),section13(id,a))
 const m=a.split('<g id="measured">')[1].split('"')[3]
 const {y,spans}=crossing(m)
 console.log(id,y,spans.length,spans.map(([a,b])=>Math.round(b-a)).join(','))
}
