const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
const nodes={},files=new Map()
let id=0
const element=()=>({options:[],add(o){this.options.push(o)},append(){},classList:{toggle(){return true}}})
const document={getElementById:k=>nodes[k]??=element(),createElement:element}
const ctx=vm.createContext({document,Blob,Option:class{},URL:{createObjectURL(b){files.set(++id,b);return id},revokeObjectURL(k){files.delete(k)}}})
vm.runInContext(fs.readFileSync('Press-23.html','utf8').split('<script>')[1].split('</script>')[0],ctx)
async function test(){
 for(let i=0;i<16;i++){
 assert.equal(await files.get(nodes.save.href).text(),fs.readFileSync('out/'+i+'.svg','utf8'))
 nodes.next.onclick()
 }
 vm.runInContext('fields.weather.value=2;fields.light.value=1;fields.light.onchange()',ctx)
 assert(vm.runInContext('fields.weather.value===0 && fields.weather.options[2].disabled',ctx))
 nodes.compare.onclick()
 assert.equal(files.size,2)
 console.log('viewer exports, weather guard and URL cleanup OK')
}
test().catch(e=>{console.error(e.message.slice(0,100));process.exitCode=1})
