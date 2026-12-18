const assert=require('assert/strict'),fs=require('fs'),vm=require('vm')
const filters=['kin','family','build','setting'].map(id=>({id,add(){}}))
const nodes={dialog:{showModal(){this.open=true}},'#switch':{},section:{},main:{},span:{}}
const ctx={Option:class{},document:{querySelectorAll:()=>filters,querySelector:s=>nodes[s]}}
vm.runInNewContext(fs.readFileSync('Press-32.html','utf8').split('<script>')[1].split('</script>')[0],ctx)
assert.equal(nodes.span.textContent,'100 / 100')
filters[2].value='Uninhabited'
filters[2].onchange()
assert.equal(nodes.span.textContent,'19 / 100')
ctx.focusPair(0)
const first=nodes.section.innerHTML
ctx.focusPair(1)
assert.notEqual(nodes.section.innerHTML,first)
ctx.focusPair(19)
assert.equal(nodes.section.innerHTML,first)
nodes['#switch'].onclick();assert(nodes.main.innerHTML.includes('31 → 32'))
console.log('Gallery logic OK')
