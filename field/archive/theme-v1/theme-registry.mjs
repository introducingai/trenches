// The registry accepts the bounded JSON vocabulary of the v1 printing engine.
// Admission stages are stored separately from immutable authorship and artwork.
const kinds = ['theme','kit','template','tool','juror','loadout'];
const stages = ['draft','trial','live','retired'];
const rooms = ['line','court','return','slots'];
const common = ['kind','id','version','title','author','description','editor','origin'];
const validId = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const refSyntax = /^([a-z][a-z0-9]*(?:-[a-z0-9]+)*)(?:@([1-9][0-9]{0,4}))?$/;
// Digest of the ordered {name,svg} woodblocks embedded in immutable RecipePressV2.
const v2Woodblocks='b4689ab0f5b82db1f4a640d375788ea4da362089eb4c6bd1c9dbf0b206353b45';
const key = o => o.kind+'/'+o.id+'@'+o.version;
const own = (o,k) => Object.hasOwn(o,k);
function check(ok,message){if(!ok)throw Error(message);}
function map(o){return o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);}
function fields(o,allowed){
  check(map(o),'Expected a JSON object.');
  for(const k of Object.keys(o))check(allowed.includes(k),'Unknown field '+k+'.');
}
function str(s,max=128){check(typeof s==='string'&&s.length>0&&s.length<=max&&s.trim()===s&&!/[\u0000-\u001f\u007f]/u.test(s),'Invalid or overlong text.');}
function paper(s,max=40){str(s,max);check(/^[ -~]+$/.test(s)&&!/[<>&]/.test(s),'Caption contains a character outside the v2 printing alphabet.');}
function int(n,lo,hi){check(Number.isSafeInteger(n)&&n>=lo&&n<=hi,'Expected integer '+lo+'…'+hi+'.');}
function id(x){str(x,64);check(validId.test(x),'Invalid stable ID '+x+'.');}
function array(xs,min,max){check(Array.isArray(xs)&&xs.length>=min&&xs.length<=max,'Expected array of '+min+'…'+max+' items.');}
function unique(xs,where){check(new Set(xs).size===xs.length,'Duplicate '+where+'.');}
function refs(xs,min,max){array(xs,min,max);for(const x of xs)refParts(x);unique(xs.map(x=>refParts(x).join('@')),'reference');}
function refParts(x){
  str(x,72);const m=refSyntax.exec(x);check(m,'Invalid add-on reference '+x+'.');
  id(m[1]);return [m[1],m[2]?Number(m[2]):1];
}
function block(n){int(n,1,64);}
function asciiList(xs,min,max){array(xs,min,max);xs.forEach(s=>paper(s));}
function effect(e){
  fields(e,['op','target','value']);
  if(e.op==='transform'){check(['actor','prop'].includes(e.target)&&e.value==='flip','Unknown transform.');return;}
  if(e.target==='block'){check(['add','require','forbid'].includes(e.op),'Unknown block operation.');block(e.value);return;}
  check(e.target==='caption'&&['add','require'].includes(e.op),'Unknown halfway effect.');paper(e.value,32);
}
function validate(o){
  check(map(o)&&kinds.includes(o.kind),'Unknown add-on kind.');
  id(o.id);int(o.version,1,99999);str(o.title,96);str(o.author,96);
  if(own(o,'editor'))str(o.editor,96);
  if(own(o,'origin'))check(['human','ai','mixed'].includes(o.origin),'Unknown authorship origin.');
  if(own(o,'description'))str(o.description,800);
  switch(o.kind){
    case 'theme':
      fields(o,[...common,'kit','templates','loadouts','briefs','rules','interaction']);
      if(own(o,'interaction')){
        fields(o.interaction,['halfway']);
        check(['draw','visitor-choice'].includes(o.interaction.halfway),'Unknown halfway interaction.');
        if(o.interaction.halfway==='visitor-choice')array(o.rules,2,24);
      }
      refParts(o.kit);refs(o.templates,1,24);refs(o.loadouts,4,32);
      array(o.briefs,1,32);unique(o.briefs.map(b=>b.id),'brief ID');
      for(const b of o.briefs){
        fields(b,['id','text','scenes','author']);id(b.id);str(b.text,160);
        if(own(b,'author'))str(b.author,96);
        array(b.scenes,4,32);unique(b.scenes.map(s=>s.id),'scene ID in '+b.id);
        for(const s of b.scenes){
          fields(s,['id','actor','prop','setup','draft','endings','voices','cues','author']);
          id(s.id);block(s.actor);block(s.prop);check(s.actor!==s.prop,'Scene requires different actor and prop.');
          paper(s.setup);paper(s.draft);asciiList(s.endings,3,3);unique(s.endings,'ending');
          if(own(s,'voices'))asciiList(s.voices,1,3);
          array(s.cues,1,8);s.cues.forEach(c=>str(c,120));
          if(own(s,'author'))str(s.author,96);
        }
      }
      array(o.rules,1,24);unique(o.rules.map(r=>r.id),'rule ID');
      for(const r of o.rules){
        fields(r,['id','text','effects']);id(r.id);str(r.text,160);array(r.effects,1,2);r.effects.forEach(effect);
        check(r.effects.filter(e=>e.target==='caption').length<=1,'A rule supports one extra caption.');
        unique(r.effects.map(e=>e.op+'/'+e.target+'/'+e.value),'rule effect');
      }
      break;
    case 'kit':
      fields(o,[...common,'codec','artSha256','blocks']);check(o.codec===2&&o.artSha256===v2Woodblocks,'Kit requires a v2 art fingerprint.');
      array(o.blocks,1,64);unique(o.blocks.map(b=>b.id),'kit block');
      for(const b of o.blocks){
        fields(b,['id','label','tags','anchors']);block(b.id);str(b.label,80);
        array(b.tags,1,12);b.tags.forEach(t=>id(t));unique(b.tags,'block tag');
        fields(b.anchors,['head','hand','speech']);
        for(const k of ['head','hand','speech']){array(b.anchors[k],2,2);b.anchors[k].forEach(n=>int(n,0,100));}
      }
      break;
    case 'template':
      fields(o,[...common,'layout','rooms']);check(['exchange','notice','strip','panels'].includes(o.layout),'Unknown layout primitive.');
      fields(o.rooms,rooms);
      for(const k of rooms){
        const v=o.rooms[k];fields(v,o.layout==='panels'?['spread','drop','panels']:['spread','drop']);
        int(v.spread,-20,20);int(v.drop,-16,16);
        if(o.layout==='panels'){
          array(v.panels,2,2);
          for(const p of v.panels){
            fields(p,['x','y','width','height']);int(p.width,22,120);int(p.height,22,120);
            int(p.x,3,237-p.width);int(p.y,38,147-p.height);
          }
          const [a,b]=v.panels;
          check(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y,'Template panels must have separate apertures.');
        }
      }
      break;
    case 'tool':
      fields(o,o.steps?[...common,'steps']:[...common,'operation','target','block']);
      if(own(o,'steps')){array(o.steps,1,3);for(const s of o.steps)fields(s,['operation','target','block']);}
      {
        const spliced=new Set();
        for(const s of o.steps??[o]){
          check(['mark','splice','paste','voice'].includes(s.operation),'Unknown print tool operation.');
          check(['actor','prop','both'].includes(s.target),'Unknown intervention target.');block(s.block);
          if(s.operation==='splice')for(const side of (s.target==='both'?['actor','prop']:[s.target])){
            check(!spliced.has(side),'A tool can splice each side only once.');spliced.add(side);
          }
        }
      }
      break;
    case 'juror':
      fields(o,[...common,'weights']);fields(o.weights,['answer','turn','voice','material']);
      for(const k of ['answer','turn','voice','material'])int(o.weights[k],0,8);
      check(Object.values(o.weights).some(n=>n>0),'A juror needs an active reading.');break;
    case 'loadout':
      fields(o,[...common,'tools','templates','juror','voice','role','address']);if(own(o,'address'))check(['actor','prop','both'].includes(o.address),'Invalid voice address.');refs(o.tools,3,3);refs(o.templates,1,24);refParts(o.juror);str(o.voice,120);id(o.role);break;
  }
}
// Only JSON data enter fingerprints. Keys use code-unit order and integers use
// JSON decimal notation. UTF-8 preserves authored punctuation and spelling.
export function canonicalJSON(value){
  let nodes=0;
  function write(v,depth){
    check(depth<=16&&++nodes<=350000,'Add-on JSON exceeds structural limits.');
    if(v===null||typeof v==='boolean')return JSON.stringify(v);
    if(typeof v==='string'){check(v.length<=8192,'JSON string too long.');return JSON.stringify(v);}
    if(typeof v==='number'){check(Number.isSafeInteger(v),'Only safe JSON integers are supported.');return JSON.stringify(v);}
    if(Array.isArray(v)){array(v,0,4096);return '['+v.map(x=>write(x,depth+1)).join(',')+']';}
    check(map(v),'Only plain JSON values are supported.');
    const names=Object.keys(v).sort();check(names.length<=512,'Too many fields.');
    return '{'+names.map(k=>{
      check(k.length<=128&&!['__proto__','constructor','prototype'].includes(k),'Invalid JSON key.');
      return JSON.stringify(k)+':'+write(v[k],depth+1);
    }).join(',')+'}';
  }
  return write(value,0);
}
// FIPS 180-4 SHA-256, used synchronously during archive resolution in both Node
// and the browser. Native node:crypto test vectors cover Unicode and padding.
const constants=new Uint32Array([
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
]);
const rotate=(x,n)=>(x>>>n)|(x<<(32-n));
function digest(text){
  const bytes=new TextEncoder().encode(text);
  const data=new Uint8Array(Math.ceil((bytes.length+9)/64)*64);data.set(bytes);data[bytes.length]=128;
  const words=new DataView(data.buffer);words.setUint32(data.length-4,bytes.length*8);
  const state=new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
  const w=new Uint32Array(64);
  for(let offset=0;offset<data.length;offset+=64){
    for(let i=0;i<16;i++)w[i]=words.getUint32(offset+4*i);
    for(let i=16;i<64;i++){
      const x=w[i-15],y=w[i-2];
      w[i]=(rotate(x,7)^rotate(x,18)^(x>>>3))+w[i-16]+(rotate(y,17)^rotate(y,19)^(y>>>10))+w[i-7];
    }
    let [a,b,c,d,e,f,g,h]=state;
    for(let i=0;i<64;i++){
      const t=h+(rotate(e,6)^rotate(e,11)^rotate(e,25))+((e&f)^((~e)&g))+constants[i]+w[i];
      const u=(rotate(a,2)^rotate(a,13)^rotate(a,22))+((a&b)^(a&c)^(b&c));
      h=g;g=f;f=e;e=(d+t)>>>0;d=c;c=b;b=a;a=(t+u)>>>0;
    }
    [a,b,c,d,e,f,g,h].forEach((v,i)=>{state[i]+=v;});
  }
  return [...state].map(n=>n.toString(16).padStart(8,'0')).join('');
}
export function fingerprint(value){return digest(canonicalJSON(value));}
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;}

export function makeThemeRegistry({objects,states={}}){
  array(objects,1,512);check(map(states),'Invalid lifecycle index.');
  const items=new Map(),pins=new Map(),life=new Map(),bundles=new Map();
  for(const record of objects){
    const json=canonicalJSON(record);check(json.length<=262144,'Add-on exceeds 256 KiB character limit.');
    const o=freeze(JSON.parse(json));validate(o);
    const k=key(o);check(!items.has(k),'Duplicate revision '+k+'.');
    const phase=own(states,k)?states[k]:'draft';check(stages.includes(phase),'Invalid stage '+k+'.');
    items.set(k,o);life.set(k,phase);
    pins.set(k,freeze({kind:o.kind,id:o.id,version:o.version,sha256:digest(json)}));
  }
  for(const k of Object.keys(states))check(items.has(k),'Unknown lifecycle revision '+k+'.');
  function get(kind,id,version=1){const k=key({kind,id,version});check(items.has(k),'Unknown revision '+k+'.');return items.get(k);}
  function pin(o){
    const stored=get(o.kind,o.id,o.version),p=pins.get(key(stored));
    if(stored!==o)check(fingerprint(o)===p.sha256,'Changed add-on content '+key(o)+'.');
    return p;
  }
  function resolve(p){
    fields(p,['kind','id','version','sha256']);const o=get(p.kind,p.id,p.version);
    check(pins.get(key(o)).sha256===p.sha256,'Fingerprint mismatch '+key(o)+'.');return o;
  }
  function bundle(id,version=1){
    const theme=get('theme',id,version);if(bundles.has(key(theme)))return bundles.get(key(theme));
    const members=new Map([[key(theme),theme]]);
    function take(kind,ref){const o=get(kind,...refParts(ref));members.set(key(o),o);return o;}
    const kit=take('kit',theme.kit),templates=theme.templates.map(r=>take('template',r));
    const loadouts=theme.loadouts.map(r=>take('loadout',r)),tools=new Set(),jurors=new Set();
    for(const l of loadouts){
      const eligible=l.templates.map(r=>take('template',r));
      check(eligible.some(t=>templates.includes(t)),'No shared template for '+l.id+'.');
      l.tools.forEach(r=>tools.add(take('tool',r)));jurors.add(take('juror',l.juror));
    }
    const ids=new Set(kit.blocks.map(b=>b.id));
    const used=new Set();
    for(const t of tools)for(const step of t.steps??[t]){
      check(ids.has(step.block),'Tool plate missing from kit: '+t.id+'.');used.add(step.block);
    }
    for(const b of theme.briefs)for(const s of b.scenes){
      check(ids.has(s.actor)&&ids.has(s.prop),'Missing scene plate '+s.id+'.');used.add(s.actor);used.add(s.prop);
    }
    for(const r of theme.rules){
      const required=new Set(used);
      for(const e of r.effects)if(e.target==='block'){
        check(ids.has(e.value),'Missing rule plate '+e.value+'.');if(e.op!=='forbid')required.add(e.value);
      }
      for(const e of r.effects)if(e.op==='forbid')check(!required.has(e.value),'Forbidden block is required in '+r.id+'.');
    }
    const bundlePins=[...members.keys()].sort().map(k=>pins.get(k));
    const result=freeze({theme,kit,templates,loadouts,tools:[...tools],jurors:[...jurors],pins:bundlePins});
    bundles.set(key(theme),result);return result;
  }
  function records(refs){array(refs,1,512);return refs.map(resolve);}
  function replay(refs){
    const found=records(refs).filter(o=>o.kind==='theme');check(found.length===1,'Receipt requires exactly one theme.');
    const result=bundle(found[0].id,found[0].version);
    check(canonicalJSON(refs)===canonicalJSON(result.pins),'Receipt dependency closure differs.');return result;
  }
  function list(kind,allowed=['trial','live']){return [...items.values()].filter(o=>o.kind===kind&&allowed.includes(life.get(key(o))));}
  // Validate references in standalone loadout proposals as well as full themes.
  for(const o of items.values())if(o.kind==='loadout'){
    for(const r of o.templates)get('template',...refParts(r));
    for(const r of o.tools)get('tool',...refParts(r));get('juror',...refParts(o.juror));
  }
  for(const o of items.values())if(o.kind==='theme')bundle(o.id,o.version);
  return Object.freeze({get,pin,resolve,list,stage:o=>life.get(key(o)),bundle,records,replay});
}
