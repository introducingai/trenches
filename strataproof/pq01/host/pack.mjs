import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createEngine} from './engine.mjs';
import {createPQHandler} from './runtime.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const inputs = ['engine.mjs','runtime.mjs','pack.mjs','crypto/vendor.mjs','crypto/entry.mjs','crypto/package-lock.json'];
export async function readRules() {
  const files = Object.fromEntries(await Promise.all(inputs.map(async name => [name,sha(await readFile(new URL(name,import.meta.url)))])));
  const rules = {schema:'strata.pq01.hosted-rules/1',campaign:'strata.pq01.studio.inaugural.v1',files,
    signaturesPerStep:2,maximumActions:63,maximumSeeds:1,controllers:['host','studio','guest'],
    strategies:['per-action','merkle'],signature:'ML-DSA-65 / FIPS 204, pure, empty context',
    fixtureKeys:'Public deterministic research keys derived from the Worker seed, with zero rights or funds.',
    scoring:'Fewest verified root signatures, then modeled evidence bytes. Per batch 3,309 + 32 + 1 bytes plus 2 + 32 * sibling count per item. Public keys, action payloads, serialization and EVM gas excluded.',
    seedRule:'Worker Web Crypto draws 32 bytes after a separate durable freeze. First conditional draw wins. Coordinator-operated entropy, no external randomness beacon.',
    generator:'SHA3-256 domain-separated counter draws for 48–63 actions. Encoding and roots match the supplied reference. The action generator and public key schedule differ from the reference Python PRNG.',
    scope:'Checks controller binding, inclusion and coverage in a finite trace. No transfer, settlement, escrow, expiration or revocation enforcement.'};
  return {...rules,rulesSha256:sha(JSON.stringify(rules))};
}
export async function buildPQ01Expression() {
  const vendor = await readFile(new URL('crypto/vendor.mjs',import.meta.url),'utf8');
  if (!vendor.includes('export {\n  pqCrypto\n};')) throw Error('Unexpected crypto bundle export');
  const portable = vendor.replace('export {\n  pqCrypto\n};','');
  return `(()=>{\n${portable}\nreturn (${createPQHandler.toString()})(${JSON.stringify(await readRules())},(${createEngine.toString()})(pqCrypto));\n})()`;
}
