function pair(id){
 if(!Number.isInteger(id)||id<1||id>4000)throw RangeError('Ticket')
 return {g:people.rows[id-1],t:land.rows[id-1],a:archive[id]}
}
function bytes(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
function plan(id){
 const b=bytes(land.recipes[id-1]),v=new DataView(b.buffer)
 if(v.getUint16(4,true)!==id||v.getUint32(0,false)!==0x53545031)throw Error('Invalid STP1')
 let j=17
 const n=()=>{j+=2;return v.getInt16(j-2,true)},pt=()=>[n(),n()],read=(count,f)=>Array.from({length:count},f)
 const hull=read(b[7],pt),route=read(b[8],pt),slots=read(b[9],()=>[pt(),pt(),n()]),rooms=read(b[10],()=>[pt(),pt()])
 if(j!==b.length)throw Error('STP1 length')
 const x=hull.map(a=>a[0]),y=hull.map(a=>a[1]),w=Math.max(...x)-Math.min(...x),h=Math.max(...y)-Math.min(...y),d=Math.max(w,h)*.09
 const outline='M'+hull.join('L')+'Z'
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+[Math.min(...x)-d,Math.min(...y)-d,w+2*d,h+2*d].join(' ')+'"><defs><clipPath id="cut"><path d="'+outline+'"/></clipPath></defs><path fill="#e6c9a0" d="'+outline+'"/><g clip-path="url(#cut)" fill="#183e42" stroke="#183e42" stroke-linecap="round" stroke-linejoin="round"><path fill="none" stroke-width="'+(2*v.getInt16(13,true))+'" d="M'+route.join('L')+'"/>'+slots.map(([a,b,r])=>'<path stroke-width="'+2*r+'" d="M'+a+'L'+b+'"/>').join('')+rooms.map(([[a,b],[w,h]])=>'<rect x="'+(a-w/2)+'" y="'+(b-h/2)+'" width="'+w+'" height="'+h+'"/>').join('')+'<path fill="none" stroke="#ffac65" stroke-width="55" d="M'+route.join('L')+'"/></g></svg>'
 return {svg,slots:slots.length,rooms:rooms.length,points:route.length,size:b.length}
}
function scope(s){
 const v=new DataView(bytes(s).buffer),p=[]
 for(let i=0;i<512;i++)p.push([v.getInt16(i*4,true),-v.getInt16(i*4+2,true)])
 return '<svg viewBox="-30000 -30000 60000 60000"><path fill="none" stroke="#ffb570" stroke-width="420" d="M'+p.join('L')+'Z"/></svg>'
}
