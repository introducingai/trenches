const fs=require('fs'),assert=require('assert'),h=fs.readFileSync('Press-12.html','utf8')
assert.equal(require('crypto').createHash('sha256').update(h).digest('hex'),'2224248fc265f65cdef3832f982ec561c98571b26afd966642eb8d4c730d9585')
const code=fs.readFileSync(__dirname+'/section.js','utf8')
const out=h.replace('</script>',()=> '\n'+code+'\nland.render=id=>section13(id)\n</script>').replace('Press 12　','Press 13　').replace('let id=90,','let id=10,').replace(/html=fig\(url\(prior12.*\n *note=.*/, `html=fig(url(coast12(id)),'12 · Full parcel',t.form,'Surface-'+id+'.svg')+fig(url(land.render(id)),'13 · Section',t.stone,'Section-'+id+'.svg')
  note='Openings follow the cut · Illustrative depth and interiors'`).replace(/note=\[43,3132\].*/,"note='Illustrated section · Compare for full parcel'")
const [d,u]=out.split('<script>').slice(1).map(x=>x.split('</script>')[0])
Function(u);assert(u.includes('Full parcel'))
const {section13,coast12,people}=Function(d+';return {section13,coast12,people}')()
fs.mkdirSync('samples',{recursive:true})
const ids=[6,9,43,3132,10,2,4,90,1,3,11,12]
fs.writeFileSync('Press-13.html',out)
for(let i of process.argv[2]?Array.from({length:4000},(_,i)=>i+1):ids){
 const s=coast12(i),v=section13(i,s)
 const measured=s.slice(s.indexOf('<g id="measured">'),s.lastIndexOf('<defs>'))
 assert(measured.length>100&&v.includes(measured)&&v===section13(i,s)&&!(/NaN|undefined|Infinity/.test(v)),'ticket '+i)
 if(ids.includes(i))for(let [k,t] of Object.entries({s,v,p:people.render(i)}))fs.writeFileSync('samples/s13-'+i+k+'.svg',t)
 if(i%500===0)console.log(i)
}
