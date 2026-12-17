const fs=require('fs'),assert=require('assert'),h=fs.readFileSync('Press-09.html','utf8')
assert.equal(require('crypto').createHash('sha256').update(h).digest('hex'),'dfa0a5f6dc97575cdf642c1de44127b308d82f4bab967c55296bd7491ab5839c')
const p=Function(h.split('<script>')[1].split('</script>')[0]+';return people')()
const kin=['dome','hook','anvil','crest','heart','fan','spire','cowl']
const ids=[1138,215,3132,149,384,43,3812,83]
function proof(s,k,index){
 const dark=k==='crest'||k==='cowl'
 const [bone,warm,mid,shade,lip,lit]=dark?
 ['B67C83','996270','754958','43283E','21192C','F3B77C']:
 ['FFF1D3','F6CBA1','DAA47F','A96C52','482538','FFE9BB']
 const fill=(c,d)=>'<path fill="#'+c+'" d="'+d+'"/>'
 const [x,y,width,bow,angle]=[[406,355,32,3,0],[408,351,27,-2,3],[405,352,36,6,2],[407,349,31,1,-4],[402,350,35,5,0],[409,353,26,1,-1],[407,355,23,0,-4],[403,351,34,4,4]][index]
 const facets=fill(shade,'M273 292Q320 338 374 383L301 345Z')
 +fill(mid,'M297 293Q342 307 362 338L389 383Q349 332 297 293')
 +fill(warm,'M317 295Q362 303 391 336L359 316Z')
 +fill(bone,'M346 298Q375 303 400 327L374 311Z')
 +fill(warm,'M456 301Q432 320 424 339L432 344Z')
 +fill(bone,'M419 289Q411 309 397 322L417 324Z')
 +fill(mid,'M421 293L429 316L420 330L416 322Z')
 +fill(shade,'M401 325L414 329L420 324L415 332Z')
 +fill(lip,'M395 319Q406 319 410 329Q401 326 395 319M421 328Q421 321 428 319L425 325Z')
 +fill(warm,'M384 362Q403 370 425 362L413 384L399 390Z')
 +fill(bone,'M396 380Q410 373 420 371L410 390Z')
 +'<g transform="translate('+x+' '+y+') rotate('+angle+')">'
 +fill(mid,'M-20 6Q-6 13 16 6L4 15L-12 13Z')
 +fill(lip,'M-'+width+' 3Q-16 -2 -6 '+(-bow)+'L1 -2L8 '+(-bow)+'Q16 -2 '+(width-6)+' 2Q13 2 4 4L-10 2Z')
 +fill(lit,'M-14 5Q2 7 15 4L5 9Z')+'</g>'
 const jaw=k==='cowl'?fill('CB9286','M330 356L396 390L414 396L402 400Z')+fill('EFB47F','M390 380L416 375L408 389Z'):''
 const surface= s.match(/<g id="anatomy">(?:<g id="dome">)?\s*<path [^>]+>/)[0]
 const shape=surface.slice(surface.indexOf('<path')).match(/ d="([^"]+)"/)[1]
 let r=84921,rand=n=>(r=Math.imul(1664525,r)+1013904223>>>0)%n
 let grain=''
 for(let n=0;n<3;n++){
  let d=''
  for(let j=0;j<68;j++)d+='M'+rand(97)+' '+rand(101)+'l.9 .4'
  grain+='<path stroke="#'+(dark?['935D68','744559','A67676']:['DAAF87','EABF94','FFF0CA'])[n]+'" stroke-width=".85" d="'+d+'"/>'
 }
 const texture='<defs><pattern id="fleck" width="97" height="101" patternUnits="userSpaceOnUse">'+grain+'</pattern></defs><path fill="url(#fleck)" d="'+shape+'"/>'
 return s.replace(/<g id="mask">[\s\S]*?<\/g>/,()=>'<g id="unmasked">'+facets+jaw+texture+'</g>')
}
fs.mkdirSync('samples',{recursive:true})
let cards=''
kin.forEach((k,j)=>{
 const i=ids[j],s=p.render(i),a=proof(s,k,j)
 assert.equal(p.rows[i-1].kin,k)
 assert(!a.includes('--')&&a.includes('id="unmasked"')&&!a.includes('id="mask"'))
 assert(a===proof(p.render(i),k,j)&&Buffer.byteLength(a)<=24576)
 assert.equal(s.split('<g id="costume">')[1],a.split('<g id="costume">')[1])
 console.log(k,i,Buffer.byteLength(a))
 fs.writeFileSync('samples/'+k+'.svg',a)
 const uri=v=>'data:image/svg+xml;base64,'+Buffer.from(v).toString('base64')
 cards+='<section><button aria-label="Enlarge '+k+'"><img src="'+uri(a)+'" data-other="'+uri(s)+'" alt="'+k+'"></button><footer>'+k+' <a download="'+k+'.svg" href="'+uri(a)+'">SVG ↓</a></footer></section>'
})
fs.writeFileSync('Press-10.html',`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>The Trenches • Press 10</title>
<style>body{margin:3vw;background:#17161b;color:#f7e7cd;font:16px Arial}header,footer{display:flex;align-items:center;justify-content:space-between}main{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}button{cursor:pointer;color:inherit;background:none;border:0;padding:0}header button{background:#f9e7c9;color:#161518;padding:12px;border-radius:25px}img,section button{width:100%;display:block}footer{padding:10px 0;text-transform:capitalize}a,small{color:#9ad4bf}dialog{padding:0;border:none;width:min(88vw,88vh)}dialog::backdrop{background:#000b}@media(max-width:760px){main{grid-template-columns:1fr 1fr}h1{font-size:23px}}</style>
<small>THE TRENCHES　 /　 PRESS 10</small><header><h1>Eight faces</h1><button id="toggle">Show masks</button></header><main>${cards}</main><p>Portrait study only · SVG downloads show the bare faces. Select a portrait to enlarge.</p><dialog><img alt="Enlarged portrait"></dialog>
<script>const modal=document.querySelector('dialog');modal.onclick=()=>modal.close();let masked=false;const pics=document.querySelectorAll('section img');for(const img of pics)img.parentNode.onclick=()=>{modal.firstChild.src=img.src;modal.showModal()};document.querySelector('#toggle').onclick=e=>{for(const img of pics)[img.src,img.dataset.other]=[img.dataset.other,img.src];masked=!masked;e.target.textContent=masked?'Show bare faces':'Show masks'}</script>`)
