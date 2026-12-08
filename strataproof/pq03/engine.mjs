// Portable factory, embedded verbatim in the hosted release and used in public replays.
export function createPQ03Engine(pqCrypto) {
  const encoder=new TextEncoder();
  const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  const bytes=value=>Uint8Array.from(value.match(/../g),b=>Number.parseInt(b,16));
  const digest=async value=>new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value)));
  const sha=async value=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',value)));
  let cachedDraw=null;
  const pairs=new Map();
  async function caseAt(freezeSha256,seed,index) {
    if(!/^[a-f0-9]{64}$/.test(freezeSha256)||!/^[a-f0-9]{64}$/.test(seed)||!Number.isInteger(index)||index<0||index>5)throw Error('Invalid held-out draw');
    const pair=Math.floor(index/2)+1,draw=freezeSha256+'/'+seed;
    if(cachedDraw!==draw){pairs.clear();cachedDraw=draw;}
    if(pairs.has(pair))return pairs.get(pair)[index%2];
    const body='freeze-sha256='+freezeSha256+'\nseed='+seed+'\ncase='+pair+'\n';
    const key=pqCrypto.keygen(await digest('STRATA/PQ-03/HELD-OUT-KEY/1\n'+body));
    const message=await digest('STRATA/PQ-03/HELD-OUT-MESSAGE/1\n'+body);
    const signature=pqCrypto.sign(message,key.secretKey);
    const altered=new Uint8Array(message);altered[0]^=1;
    if(!pqCrypto.verify(signature,message,key.publicKey)||pqCrypto.verify(signature,altered,key.publicKey))throw Error('Internal held-out signature check failed');
    const common={source:'held-out',pk:hex(key.publicKey),context:'',signature:hex(signature)};
    const rows=[{id:'held-out-'+pair+'-valid',...common,message:hex(message),expected:true},
      {id:'held-out-'+pair+'-altered',...common,message:hex(altered),expected:false}];
    if(cachedDraw===draw)pairs.set(pair,rows);
    return rows[index%2];
  }
  return {caseAt,sha:async value=>sha(new Uint8Array(value)),hashJSON:async obj=>hex(await digest(JSON.stringify(obj))),unhex:bytes};
}
