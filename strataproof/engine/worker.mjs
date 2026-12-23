import { jobs, propose, verify } from './jobs.mjs';

const [role, id] = process.argv.slice(2);
if (!jobs.some(job => job.id === id) || !['propose', 'verify'].includes(role)) {
  throw new Error('Unknown worker job or role');
}
const chunks = [];
let bytes = 0;
for await (const chunk of process.stdin) {
  bytes += chunk.length;
  if (bytes > 2 * 1024 * 1024) throw new Error('Worker input exceeds budget');
  chunks.push(chunk);
}
const {context, candidate} = JSON.parse(Buffer.concat(chunks).toString('utf8'));
const value = role === 'propose' ? await propose(id, context) : await verify(id, context, candidate);
if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Worker must return a JSON record');
process.stdout.write(JSON.stringify(value));
