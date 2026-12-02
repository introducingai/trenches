const issuer = 'https://token.actions.githubusercontent.com';
const audience = 'trenches-field-genesis-index';
const workflow = 'introducingai/trenches/.github/workflows/refresh-genesis.yml@refs/heads/main';
const decode = part => Uint8Array.from(atob(part.replace(/-/g,'+').replace(/_/g,'/')), c=>c.charCodeAt(0));
const json = part => JSON.parse(new TextDecoder().decode(decode(part)));

export async function allowedIndexTrigger(request) {
  try {
    const match = /^Bearer ([\w.-]{1,12000})$/.exec(request.headers.get('authorization') || '');
    if (!match) return false;
    const parts = match[1].split('.');
    if (parts.length !== 3) return false;
    const [header,payload] = parts.map((part,i)=>i<2 ? json(part) : null);
    const now = Date.now()/1000;
    if (header.alg !== 'RS256' || payload.iss !== issuer || payload.aud !== audience ||
        payload.workflow_ref !== workflow || payload.repository_id !== '1472634772' || payload.ref !== 'refs/heads/main' ||
        !['push','schedule','workflow_dispatch'].includes(payload.event_name) ||
        !Number.isFinite(payload.exp) || payload.exp <= now || !Number.isFinite(payload.nbf) || payload.nbf > now+30) return false;
    const response = await fetch(issuer+'/.well-known/jwks',{redirect:'error',signal:AbortSignal.timeout(5000)});
    if (!response.ok) return false;
    const key = (await response.json()).keys.find(k=>k.kid===header.kid && k.kty==='RSA');
    if (!key) return false;
    const algorithm={name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'};
    const publicKey=await crypto.subtle.importKey('jwk',key,algorithm,false,['verify']);
    return crypto.subtle.verify(algorithm,publicKey,decode(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1]));
  } catch {return false;}
}
