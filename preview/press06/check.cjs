const fs=require('fs'),assert=require('assert')
const [d,u]=fs.readFileSync('Press-06.html','utf8').split('<script>').slice(1).map(s=>s.split('</script>')[0])
Function(u)
const {people,land,oldFace,oldCoast,setting}=Function(d+';return {people,land,oldFace,oldCoast,setting}')()
let max=0,counts={},over=0
for(let i=1;i<=+(process.argv[2]||4000);i++){
 let p=people.render(i),s=land.render(i),b=oldCoast(i),a=oldFace(i)
 if(i<=12&&fs.existsSync('samples'))for(let [k,v] of Object.entries({p,s,a,b}))fs.writeFileSync('samples/'+i+k+'.svg',v)
 let f=[6,9,43,3132].includes(i)
 assert((p===a)===f&&(b===s)===f,'change '+i)
 assert(!/NaN|undefined/.test(p+s),'invalid '+i)
 if(!f){
 const tail=x=>x.slice(x.indexOf('<clipPath id="paving"'))
 assert(tail(b)===tail(s))
 const key=Object.values(setting(i)).join(' ')
 counts[key]=(counts[key]||0)+1
 }
 max=Math.max(max,Buffer.byteLength(p))
 if(Buffer.byteLength(p)>24576)over++
}
console.log({max,over,counts})
