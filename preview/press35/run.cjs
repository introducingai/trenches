process.chdir(__dirname)
const fs=require('fs'),p=require('../press34/people.cjs'),fit=require('../press34/press28/fit.cjs'),assert=require('assert/strict')
for(const r of require('../press34/expected.json').log)p.rows[r.id-1].collar=r.to
const ids=[1140,2950,761,1881,2581,2654,2901,2926]
const path=(fill,d)=>'<path fill="#'+fill+'" d="'+d+'"/>'
function revise(s,r){
 const dark=['cowl','crest'].includes(r.kin)
 if(dark)s=s.replace('<g id="eyes">','<g id="eyes">'+path('ac6b60','M299 242Q333 287 400 293Q341 303 299 242M431 294Q459 280 468 258Q465 285 431 294'))
 if(r.mask==='bandana'){
 const [base,shadow,light]=dark?['7bbda7','376e68','d5ebc6']:['34496a','1f223f','7490a2']
 const cloth=path(shadow,'M243 282Q208 274 181 312Q213 299 230 311Q200 329 203 383Q228 368 245 318L267 299Z')+
 path(base,'M203 370Q212 318 243 298L226 340ZM190 304Q213 283 238 290L220 299Z')+
 path(shadow,'M226 265Q346 316 404 292L462 302Q453 368 409 431Q313 379 244 321Z')+
 path(base,'M230 269Q342 320 404 296L458 305Q446 367 408 422Q322 372 244 314Z')+
 path(shadow,'M244 287Q307 328 432 319Q323 346 244 287M267 322Q323 354 403 354Q342 369 267 322M327 368Q370 379 424 365L406 401Z')+
 path(light,'M245 278Q329 311 392 301Q331 321 245 278M410 301L454 307L416 309ZM318 344Q375 344 435 329Q395 350 318 344')+
 '<path stroke="#'+light+'" stroke-width="2" stroke-dasharray="5 4" fill="none" d="M265 323Q334 379 407 414Q437 372 450 321"/>'
 s=s.replace(/<g id="mask">([\s\S]*?)<\/g>/,(_,old)=>'<g id="mask"><g id="kerchief">'+cloth+'</g>'+ (old.match(/<path fill="#F24723"[^>]+>/g)||[]).join('')+'</g>')
 }
 if(r.garment==='whitesuit'){
 const silk={A:'24516b',B:'984835',C:'33655e'}[r.colourway]
 s=s.replace('<g id="trade">','<g id="facing">'+path(silk,'M171 363Q210 386 296 418L335 563Q279 519 223 492L169 465L195 429L168 431ZM395 448L425 435L407 478L351 608Z')+path('ffde9f','M175 371L291 421L320 526L286 425ZM172 461L308 538L221 493Z')+'<circle cx="258" cy="449" r="10" fill="#301f29"/><circle cx="258" cy="447" r="8" fill="#edbb77"/>'+path('fff2c9','M251 446Q256 435 265 445L258 443Z')+'</g><g id="trade">')
 }
 return s
}
let max=0,count=0
const seen=new Set()
for(let id=1;id<=4000;id++){
 if([6,9,43,3132].includes(id))continue
 const r=p.rows[id-1],old=fit(p.render(id),r),s=revise(old,r)
 assert.equal(s,revise(old,r))
 assert.equal(s.split('#F24723').length,old.split('#F24723').length)
 const a=s.slice(s.indexOf('<g id="neck">'),s.lastIndexOf('<path'))
 seen.add(a);max=Math.max(max,Buffer.byteLength(s));count+=s!==old
 if(ids.includes(id))for(const [k,x] of [['old',old],['new',s]]){fs.writeFileSync(k+id+".svg",x);fs.writeFileSync("cut"+k+id+".svg",x.split('<g id="paper">')[0]+x.slice(x.indexOf('<g id="neck">'),x.lastIndexOf("<path"))+"</svg>")}
}
console.log({count,max,unique:seen.size})
assert(max<=24000&&seen.size===3996)
