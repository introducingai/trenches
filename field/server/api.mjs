import { fresh, advance, toggle, submit, project } from '../engine.mjs';
import { worldOrigin } from './world.mjs';

export function json(data, status = 200, extra = {}) {
  return Response.json(data, { status, headers: { 'cache-control': 'no-store', ...extra } });
}

// Each persisted checkpoint is paired with exactly the archive entries it created.
// Multiple readers can bring the same field up to date. Only one wins the revision.
export async function fieldRequest(request, store, clock = Date.now, initiallyActive) {
  const path = new URL(request.url);
  const kind = path.pathname.slice(5);
  const writing = kind === 'active' || kind === 'play';
  if (!['active','play','state','archive'].includes(kind)) return json({error:'Unknown field route.'},404);
  if (request.method !== (writing ? 'POST' : 'GET')) return json({error:'Unsupported method.'},405);
  const headers = writing ? {} : { vary: 'Origin' };
  if (!writing && worldOrigin && request.headers.get('Origin') === worldOrigin) {
    headers['access-control-allow-origin'] = worldOrigin;
    headers['access-control-expose-headers'] = 'Retry-After';
  }
  let form;
  if (writing) {
    const origin = request.headers.get('Origin');
    if (request.headers.get('Sec-Fetch-Site') === 'cross-site' || (origin && origin !== path.origin)) return json({error:'Open this field to take a turn.'},403);
    if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) return json({error:'A JSON entry is required.'},415);
    const raw = await request.text();
    if (raw.length > 2048) return json({error:'Entry exceeds the field form.'},413);
    try { form = JSON.parse(raw); } catch { return json({error:'Unreadable entry.'},400); }
    if (!form || typeof form !== 'object' || Array.isArray(form)) return json({error:'Invalid field form.'},400);
  }

  const beforeText = path.searchParams.get('before');
  const before = beforeText === null ? Number.MAX_SAFE_INTEGER : Number(beforeText);
  if (kind === 'archive' && (!Number.isSafeInteger(before) || before < 1)) return json({error:'Invalid round cursor.'},400,headers);

  // Limit the CPU and DB work in a single invocation after an extended absence.
  // A retry continues from the last durable boundary, without skipping any rounds.
  for (let attempt = 0; attempt < 8; attempt++) {
    const now = clock();
    const {revision, state} = await store.load(fresh(now, initiallyActive));
    const time = Math.max(now, state.observedAt);
    const records = advance(state, time, 30);
    const behind = state.closesAt !== null && state.closesAt <= time;
    let actionError = null;
    if (writing && !behind) {
      try {
        if (kind === 'active') toggle(state, form.id, form.active, time, form.editionId,form.carry);
        else submit(state, form, time);
      } catch (error) { actionError = error.message; }
    }
    if (records.length || (writing && !behind && !actionError)) {
      if (!await store.commit(revision,state,records)) continue;
    }
    if (behind) continue;
    if (actionError) return json({error:actionError},409);
    if (kind === 'archive') {
      const rows = await store.archive(before,21);
      return json({rounds:rows.slice(0,20),more:rows.length > 20},200,headers);
    }
    return json(project(state,time),200,headers);
  }
  return json({error:'The field is recording elapsed rounds. Reconnect in a moment.'},503,{...headers,'Retry-After':'1'});
}
