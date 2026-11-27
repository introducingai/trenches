// Research reference. The wire word is uint256, low bits first, printed as 32 big-endian bytes.
const COMMON = [['version',8],['kind',1],['id',12],['family',2]];
const TRENCH = [...COMMON,['shapeSeed',14],['stone',2],['fitting',2],['pieces',3],
  ['bend0',3],['bend1',3],['bend2',3],['bend3',3],['widthQ',12],['depthQ',12],
  ['reliefQ',13],['sourceStart',8],['sourceCount',8],['group',2],['openings',3],['slots',3]];
const RESIDENT = [...COMMON,['plateSeed',16],['habit',2]];
const STONES = ['Chalk','Ironstone','Grey marl','Ochre shale'];
const GROUPS = ['area-c','area-f','western-sounding','mound-transect'];

export function wordLayout(kind) {
  if (kind !== 0 && kind !== 1) throw RangeError('unknown kind');
  return kind === 0 ? TRENCH : RESIDENT;
}
function validate(f) {
  if (f.version !== 1 || f.id < 1 || f.id > 4000) throw RangeError('version or catalogue ID');
  if (f.kind === 1) {
    const mixed = (f.id * 40503 + 137) % 65536;
    const seed = mixed ^ (mixed >>> 7);
    if (f.family !== (f.id-1)%4 || f.plateSeed !== seed || f.habit !== ((seed>>>7 ^ seed>>>11)&3)) throw RangeError('resident invariant');
  } else {
    if (f.family !== ((((f.id-1)*2389+1637)%4096)>>>10) || f.fitting !== (f.id-1)%4 ||
        f.pieces < 2 || f.pieces > 6 || f.shapeSeed < 1 || !f.widthQ || !f.depthQ || !f.reliefQ) throw RangeError('trench invariant');
    if (f.family === 0 ? f.sourceCount<62 || f.sourceStart+f.sourceCount>168 :
        f.sourceStart!==0 || f.sourceCount!==0) throw RangeError('source window');
    if (f.family !== 1 && f.group!==0) throw RangeError('Kenan group');
  }
}
export function pack(f) {
  let value = 0n, offset = 0n;
  for (const [key,bits] of wordLayout(f.kind)) {
    const n = f[key];
    if (!Number.isSafeInteger(n) || n<0 || n>=2**bits) throw RangeError(key);
    value |= BigInt(n)<<offset;
    offset += BigInt(bits);
  }
  validate(f);
  return value;
}
export function unpack(value) {
  if (typeof value!=='bigint' || value<0n || value>=(1n<<256n)) throw RangeError('uint256');
  const kind = Number((value>>8n)&1n), fields = {};
  let offset=0n;
  for (const [key,width] of wordLayout(kind)) {
    const bits = BigInt(width);
    fields[key] = Number((value>>offset)&((1n<<bits)-1n));
    offset += bits;
  }
  if ((value>>offset)!==0n) throw RangeError('reserved bits');
  validate(fields);
  return fields;
}
export const hexWord = value => '0x'+value.toString(16).padStart(64,'0');
export function trenchFields(e) {
  const section=e.sourceSelection;
  return {version:1,kind:0,id:e.id,family:e.family,shapeSeed:e.shapeSeed,stone:STONES.indexOf(e.stone),
    fitting:(e.id-1)%4,pieces:e.pieces,bend0:e.bends[0],bend1:e.bends[1],bend2:e.bends[2],bend3:e.bends[3],
    widthQ:Math.round(e.width*4096),depthQ:Math.round(e.depth*4096),reliefQ:Math.round(e.relief*4096),
    sourceStart:e.family===0?section.firstVertex:0,sourceCount:e.family===0?section.lastVertex-section.firstVertex+1:0,
    group:e.family===1?GROUPS.indexOf(section.id):0,openings:e.windows.length,slots:e.slots.length};
}
export function residentFields(id) {
  const mixed = (id*40503+137)%65536, plateSeed=mixed^(mixed>>>7);
  return {version:1,kind:1,id,family:(id-1)%4,plateSeed,habit:((plateSeed>>>7)^(plateSeed>>>11))&3};
}
