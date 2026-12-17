const m=require('../press24/lab.cjs'),fs=require('fs'),hash=x=>require('crypto').createHash('sha256').update(x).digest('hex')
const families=['Returned Enclosure','Sounding Court','Evaluation Comb','Folded Traverse']
const all=m.draw24(2401).map(code=>{
 const {t,s}=m.read24(code)
 const row={code,family:families[t.layout%4]}
 for(const [key,value] of Object.entries({...t,...s}))row[key]=(m.axes[key]||m.struct[key])[value]
 return row
})
const groups=families.map(f=>all.filter(r=>r.family===f).map(r=>[hash('P25/'+r.code),r]).sort(([a],[b])=>a<b?-1:a>b?1:0))
const selected=Array.from({length:100},(_,i)=>({study:i+1,...groups[i%4][Math.floor(i/4)][1]}))
fs.mkdirSync('proof25',{recursive:true})
fs.writeFileSync('proof25/rows.json',JSON.stringify(selected))
fs.writeFileSync('proof25/population.json',JSON.stringify(all))
if(process.argv[2]==='render')for(const r of selected){
 const v=m.plate(r.code)
 if(/NaN|undefined|Infinity|<image|<script/.test(v))throw Error('bad SVG')
 fs.writeFileSync('proof25/'+r.study+'.svg',v)
}
