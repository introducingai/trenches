const SURGERY_ORIGIN = 'https://meme-surgery-workflow.z3c4.chatgpt.site';
const ROOM_CODE = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;
const BATTLE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const RECORD_ID = /^[A-Za-z0-9-]{1,80}$/;
const GAME_IMAGE = /^\/api\/game\/submissions\/([A-Za-z0-9-]{1,80})\/image$/;
const GAME_PHASES = ['waiting','countdown','creating','mutation_revealed','submitting_locked','voting','reveal','finished','cancelled'];

function roomReference(value) {
  if (typeof value !== 'string') return null;
  if (ROOM_CODE.test(value.toUpperCase())) return value.toUpperCase();
  return BATTLE_UUID.test(value) ? value.toLowerCase() : null;
}

function sourceImagePath(value) {
  if (typeof value !== 'string' || value.length > 1000) return null;
  let url;
  try { url = new URL(value, SURGERY_ORIGIN); } catch { return null; }
  if (url.origin !== SURGERY_ORIGIN || url.username || url.password || url.hash || !GAME_IMAGE.test(url.pathname)) return null;
  const query = new URLSearchParams();
  for (const [name, v] of url.searchParams) {
    if (query.has(name) || !['battleId','roundId','v'].includes(name)) return null;
    if (name === 'v' ? !/^[0-9TtZz :+.-]{1,40}$/.test(v) : !RECORD_ID.test(v)) return null;
    query.set(name, v);
  }
  if (!query.has('battleId') || !query.has('roundId')) return null;
  return url.pathname + '?' + query;
}

async function readBoundedJson(response) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error('The game returned no room data.');
  const decoder = new TextDecoder();
  const pieces = [];
  let bytes = 0;
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 6000000) {
        await reader.cancel();
        throw new Error('The original room record exceeds this reader.');
      }
      pieces.push(decoder.decode(value,{stream:true}));
    }
    pieces.push(decoder.decode());
  } finally { reader.releaseLock(); }
  return JSON.parse(pieces.join(''));
}

// Only two resources from the original v41 service are readable here. No
// request headers, player bearer tokens, guest cookies or source URL from the
// browser are forwarded. The original application owns play and writes.
export function makeSurgerySource(env, fetcher = fetch) {
  const local = env?.TRENCHES_LOCAL === '1';
  const origin = local ? 'http://127.0.0.1:8787' : SURGERY_ORIGIN;
  const access = env?.MEME_SURGERY_SERVICE_TOKEN;
  async function read(path, accept) {
    if (!local && !access) throw new Error('The original game connection is unavailable.');
    const response = await fetcher(origin + path, {
      method:'GET', redirect:'manual', headers:{...(local ? {} : {'OAI-Sites-Authorization':'Bearer '+access}),accept,'cache-control':'no-cache'},
      signal:AbortSignal.timeout(20000)
    });
    if (response.status === 404) return null;
    if (!response.ok || (response.status >= 300 && response.status < 400)) throw new Error('The original game could not be read.');
    return response;
  }
  return {
    async readGameRound(value) {
      const code = roomReference(value);
      if (!code) throw new Error('Invalid game room.');
      const r = await read('/api/game/rooms/' + code, 'application/json');
      if (!r) return null;
      if (!/^application\/json\b/i.test(r.headers.get('content-type') ?? '')) throw new Error('The original room did not return game data.');
      const bundle = await readBoundedJson(r);
      const b = bundle?.battle;
      if (!ROOM_CODE.test(b?.roomCode) || (BATTLE_UUID.test(code) ? b.id !== code : b.roomCode !== code)) throw new Error('The original room did not match the requested room.');
      return bundle;
    },
    async readGameImage(value) {
      const path = sourceImagePath(value);
      if (!path) throw new Error('Invalid original game image.');
      const r = await read(path, 'image/png, image/jpeg, image/webp');
      if (!r) throw new Error('The original game image is unavailable.');
      const type = (r.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
      if (!['image/png','image/jpeg','image/webp'].includes(type)) throw new Error('Unsupported original game image.');
      return r;
    }
  };
}

export async function surgeryStatus(request, source) {
  const reply = (data,status=200) => Response.json(data,{status,headers:{'cache-control':'no-store'}});
  if (request.method !== 'GET') return reply({error:'Use GET to check a game room.'},405);
  const code = roomReference(new URL(request.url).searchParams.get('code')?.trim());
  if (!code) return reply({error:'Enter a Meme Surgery room code or official battle link.'},400);
  try {
    const bundle = await source.readGameRound(code);
    if (!bundle) return reply({error:'No room with that code was found in Meme Surgery.'},404);
    const b = bundle.battle;
    const roundId = b.roundId ?? b.id;
    if (!RECORD_ID.test(roundId) || !GAME_PHASES.includes(b.status)) throw new Error('Incompatible room.');
    const resultType = ['reveal','finished'].includes(b.status) ? b.resultPayload?.resultType : null;
    return reply({roomCode:b.roomCode,roundId,roundNumber:b.roundNumber ?? 1,phase:b.status,
      outcome:['winner','tie','insufficient'].includes(resultType) ? resultType : null});
  } catch {
    return reply({error:'The original game could not be reached. Your room selection stays here.'},503);
  }
}
