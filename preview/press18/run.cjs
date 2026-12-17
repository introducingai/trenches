const {recipes,render}=require('./press.cjs'),fs=require('fs'),assert=require('assert'),br=s=>require('zlib').brotliCompressSync(Buffer.from(s)).length
for(let o of recipes){
 const v=render(o)
 assert.equal(v,render(JSON.parse(JSON.stringify(o))))
 assert(!/NaN|undefined|Infinity|<image|<script/.test(v))
 fs.writeFileSync('samples/'+o.id+'.svg',v)
 console.log(o.id,Buffer.byteLength(JSON.stringify(o)),v.length)
}
console.log('renderer',br(fs.readFileSync(__dirname+'/press.cjs')))
