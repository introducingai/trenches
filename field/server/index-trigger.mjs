const pinnedUntil = Date.parse('2026-12-03T15:33:00Z')/1000;
const pinnedKeys = [{"kid":"cc413527-173f-5a05-976e-9c52b1d7b431","kty":"RSA","n":"w4M936N3ZxNaEblcUoBm-xu0-V9JxNx5S7TmF0M3SBK-2bmDyAeDdeIOTcIVZHG-ZX9N9W0u1yWafgWewHrsz66BkxXq3bscvQUTAw7W3s6TEeYY7o9shPkFfOiU3x_KYgOo06SpiFdymwJflRs9cnbaU88i5fZJmUepUHVllP2tpPWTi-7UA3AdP3cdcCs5bnFfTRKzH2W0xqKsY_jIG95aQJRBDpbiesefjuyxcQnOv88j9tCKWzHpJzRKYjAUM6OPgN4HYnaSWrPJj1v41eEkFM1kORuj-GSH2qMVD02VklcqaerhQHIqM-RjeHsN7G05YtwYzomE5G-fZuwgvQ","e":"AQAB"},{"kid":"38826b17-6a30-5f9b-b169-8beb8202f723","kty":"RSA","n":"5Manmy-zwsk3wEftXNdKFZec4rSWENW4jTGevlvAcU9z3bgLBogQVvqYLtu9baVm2B3rfe5onadobq8po5UakJ0YsTiiEfXWdST7YI2Sdkvv-hOYMcZKYZ4dFvuSO1vQ2DgEkw_OZNiYI1S518MWEcNxnPU5u67zkawAGsLlmXNbOylgVfBRJrG8gj6scr-sBs4LaCa3kg5IuaCHe1pB-nSYHovGV_z0egE83C098FfwO1dNZBWeo4Obhb5Z-ZYFLJcZfngMY0zJnCVNmpHQWOgxfGikh3cwi4MYrFrbB4NTlxbrQ3bL-rGKR5X318veyDlo8Dyz2KWMobT4wB9U1Q","e":"AQAB"},{"kid":"38E9B30B3A023A1B72309921A69A42FCC496C42C","kty":"RSA","n":"tEq2Fp9HcdT5MwMsB_UTm8j_woJJLi3sA-y0RX2tioTm581seyfvOH6lJ5JmHVtS-_fb8B2tRT1pznHQSNq14PsJdu9bp5egbWmIz-5RvhqoM-oKem_MJENCNFuqXijRLT47FRdfH3inqde1vJlA_JJHCqYMKIpHH7kqNFYcCpwr0vk80Hc2rTyL0uBXI7NqBZbtUgNoyucWO5O7QQrPNOmlr-GI8aFckFRfobCaCOiH9qW02FtkV74fwBGVCNhNf3a1CK81-O8xEGimvVydI_pQA5B8QqVuQjY_ntOu555HdirA0hKkY6fsE9eZCMFmWDHZ2kSWLjhabxWxIzSzXQ","e":"AQAB"},{"kid":"4F3E9AD8C9A6F5EB3173006F4FA630E28F43DCE9","kty":"RSA","n":"tGevqhkBGn8NB0dKxs8Ddxhn-xZPm55svcSlkJZEOwDOXDLl_0-iVOVKNJfcHHLHvMqa6zh2DDcpAWZi2FpeBAJupsrymqwzllxOODWKWoVIoaIjOO7h1JLiF9Knwuq-o6BPtKdwOT-bOrXRzChMtQsc5C1Auex-D0Z6loObBuK1Lkm0RK9ISQsLqBEwq8g0OOupI_shU1r2rT2G0nkZ0CvxVlQeUGShFi8Mdys2s5LPqBwjC4LKwjk8moWQV32KEccbTPKxnG_539DxRglHJgHPHisSVGsfZIUXi2chtXdQHZPdVve8ZRmknCykZtkJ6K87llSUXi7oyzhCIZdiUQ","e":"AQAB"}];
const issuer = 'https://token.actions.githubusercontent.com';
const audience = 'trenches-field-genesis-index';
const workflow = 'introducingai/trenches/.github/workflows/refresh-genesis.yml@refs/heads/main';
const decode = part => Uint8Array.from(atob(part.replace(/-/g,'+').replace(/_/g,'/')), c=>c.charCodeAt(0));
const json = part => JSON.parse(new TextDecoder().decode(decode(part)));

export async function allowedIndexTrigger(request,digest,cache,publicMint=false) {
  try {
    const match = /^Bearer ([\w.-]{1,12000})$/.exec(request.headers.get('x-strata-identity') || request.headers.get('authorization') || '');
    if (!match) return false;
    const parts = match[1].split('.');
    if (parts.length !== 3) return false;
    const [header,payload] = parts.map((part,i)=>i<2 ? json(part) : null);
    const now = Date.now()/1000;
    if (header.alg !== 'RS256' || payload.iss !== issuer || payload.aud !== (publicMint?'trenches-field-public-mint-index':audience)+':'+digest ||
        payload.workflow_ref !== (publicMint?'introducingai/trenches/.github/workflows/refresh-public-mint.yml@refs/heads/main':workflow) || payload.repository_id !== '1472634772' || payload.ref !== 'refs/heads/main' ||
        !['push','schedule','workflow_dispatch'].includes(payload.event_name) ||
        !Number.isFinite(payload.exp) || payload.exp <= now || !Number.isFinite(payload.nbf) || payload.nbf > now+30) return false;
    let key;
    try {
      const response=await fetch(issuer+'/.well-known/jwks',{redirect:'error',signal:AbortSignal.timeout(3000)});
      if(response.ok) key=(await response.json()).keys.find(k=>k.kid===header.kid && k.kty==='RSA');
      else throw Error('Key service unavailable');
    } catch {
      if(cache?.until>Date.now()) key=cache.keys.find(k=>k.kid===header.kid);
      else if(now < pinnedUntil) key=pinnedKeys.find(k=>k.kid===header.kid);
    }
    if (!key) return false;
    const algorithm={name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'};
    const publicKey=await crypto.subtle.importKey('jwk',key,algorithm,false,['verify']);
    return crypto.subtle.verify(algorithm,publicKey,decode(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1]));
  } catch {return false;}
}

