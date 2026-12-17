const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
const element=()=>({value:'',children:[],setAttribute(){},append(b){this.children.push(b)},add(){},showModal(){this.open=true},close(){this.open=false}})
const nodes={},buttons=[element(),element(),element(),element()]
const $=k=>nodes[k]??=element()
const ctx={document:{querySelector:$,querySelectorAll:()=>buttons,createElement:element},Option:class{}}
vm.runInNewContext(fs.readFileSync('Press-26.html','utf8').split('<script>')[1].split('</script>')[0],ctx)
assert.equal($('main').children.length,100)
for(const b of buttons){
 $('main').children=[]
 b.onclick()
 assert.equal($('main').children.length,100)
 $('main').children[25].onclick()
 assert($('dialog').open)
 if(b===buttons[2])assert($("#focus").innerHTML.split("P26 /").length===3)
 assert($('#focus').innerHTML.includes('155809'))
 $('#next').onclick();$('#prev').onclick()
 $('#close').onclick()
}
assert($('#focus').innerHTML.includes('155809'))
$('#family').value='Sounding Court'
$('#family').onchange()
assert.equal($('#count').textContent,'25 / 100')
console.log('Gallery modes, filters, detail navigation and neighbor checks OK')
