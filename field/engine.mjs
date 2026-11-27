// The field has one shared clock. Completed rounds are returned to the host for archival.
export const RESIDENTS = [
  { id: 'graft', name: 'Dr. Graft', role: 'surgeon', cutRoom: { character: 'vandal', fit: 'native', name: 'Vandal' } },
  { id: 'lobo', name: 'Lobo', role: 'broadcaster', cutRoom: { character: 'splicer', fit: 'native', name: 'Splicer' } },
  { id: 'avo', name: 'Avózinha', role: 'cook', cutRoom: { character: 'billposter', fit: 'native', name: 'Billposter' } },
  { id: 'console', name: 'Console', role: 'archivist', cutRoom: { character: 'captionist', fit: 'jersey', name: 'Captionist' } }
];
export const ROLES = ['cook', 'broadcaster', 'surgeon', 'archivist'];
export const MOTIFS = ['bowl', 'radio', 'chair', 'banner'];
export const MOVES = ['place', 'overprint', 'relay'];
const ALL_IDS = RESIDENTS.map(resident => resident.id);
const FAVORITES = { cook: 'bowl', broadcaster: 'radio', surgeon: 'banner', archivist: 'chair' };
const SLOT = Object.fromEntries(RESIDENTS.map((resident, i) => [resident.role, i]));

const BRIEFS = [
  { prompt: 'Build a monument to everyone who said “still here.”', motif: 'chair', move: 'place' },
  { prompt: 'Give a rumor somewhere to sleep.', motif: 'radio', move: 'place' },
  { prompt: 'Send yesterday’s last meal around the bend.', motif: 'bowl', move: 'relay' },
  { prompt: 'Correct the official version with one small edit.', motif: 'banner', move: 'overprint' },
  { prompt: 'Broadcast an apology to the empty seats.', motif: 'radio', move: 'relay' },
  { prompt: 'Leave a place at the table for a missing regular.', motif: 'chair', move: 'place' },
  { prompt: 'Turn a hand-me-down into a public notice.', motif: 'banner', move: 'relay' },
  { prompt: 'Repair an object so its last owner would recognize it.', motif: 'bowl', move: 'overprint' }
];
const MUTATIONS = {
  graft: { text: 'The seam stays visible. Overprints get extra weight.', favors: entry => entry.move === 'overprint' },
  lobo: { text: 'The pirate station goes live. Relays get extra weight.', favors: entry => entry.move === 'relay' },
  avo: { text: 'The kitchen reopens. Reusing a prop already on the ground gets extra weight.', favors: (entry, scene) => scene.some(prop => prop.motif === entry.motif) },
  console: { text: 'The caption board goes dark. Props with recognizable silhouettes get extra weight.', favors: entry => entry.motif !== 'banner' }
};
const INSCRIPTIONS = {
  cook: { bowl: 'One more portion', radio: 'Dinner at the bend', chair: 'Kept warm', banner: 'Come hungry' },
  broadcaster: { bowl: 'Soup FM', radio: 'You are still on air', chair: 'Reserved for dead air', banner: 'Listen around the corner' },
  surgeon: { bowl: 'Handle with stitches', radio: 'Signal graft', chair: 'One spare limb', banner: 'Look for the seam' },
  archivist: { bowl: 'Recovered at supper', radio: 'Copy of a rumor', chair: 'Last known occupant', banner: 'Filed under: still here' }
};
const VERBS = { place: 'placed', relay: 'relayed', overprint: 'overprinted' };
const NAMES = { bowl: 'soup bowl', radio: 'field radio', chair: 'folding chair', banner: 'cloth banner' };
const RECENT_LIMIT = 5;
const REVEAL_FRACTIONS = [[], [0.1], [0.1, 0.72], [0.1, 0.41, 0.72], [0.1, 0.27, 0.54, 0.72]];

function checkedTime(now) {
  if (!Number.isSafeInteger(now) || now < 0) throw new Error('A valid clock time is required.');
  return now;
}

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function openRound(state, startsAt) {
  state.currentIds = [...state.nextIds];
  state.postings = {...state.nextPostings};
  state.carries = {...state.nextCarries};
  state.human = null;
  if (state.currentIds.length === 0) {
    state.startedAt = state.closesAt = state.mutationAt = null;
    return;
  }
  const duration = (120 - 15 * state.currentIds.length) * 1000;
  state.startedAt = startsAt;
  state.closesAt = startsAt + duration;
  state.mutationAt = startsAt + duration / 2;
}

export function fresh(now, initiallyActive = ALL_IDS) {
  checkedTime(now);
  const initialBowl = {
    id: 'prop-bowl', motif: 'bowl', author: 'Avózinha', authorId: 'avo', role: 'cook',
    originRound: 0, originAuthor: 'Avózinha', originSlotId: 'avo', round: 0,
    slotId: 'avo', previousSlotId: null, position: 2, move: 'place', edits: 0, inscription: 'One more portion'
  };
  const state = {
    version: 1, round: 1, observedAt: now, nextIds: [...initiallyActive],
    scene: [initialBowl], inheritedId: initialBowl.id, recent: []
  };
  openRound(state, now);
  return state;
}

function brief(state) {
  return BRIEFS[(state.round - 1) % BRIEFS.length];
}

function mutationHost(state) {
  return state.currentIds[(state.round - 1) % state.currentIds.length];
}

function checkOpenAction(state, now) {
  checkedTime(now);
  if (now < state.observedAt) throw new Error('This action arrived behind the field clock. Refresh and try again.');
  if (state.closesAt !== null && now >= state.closesAt) throw new Error('The round has closed. Refresh the field first.');
}

// A roster change takes effect at the next boundary, except waking an empty field.
export function toggle(state, id, active, now = state.observedAt, editionId, carry) {
  if (!ALL_IDS.includes(id) || typeof active !== 'boolean') throw new Error('Select a resident and a valid activation state.');
  checkOpenAction(state, now);
  if (editionId !== undefined) {
    if (!Number.isInteger(editionId) || editionId<1 || editionId>4000 || ALL_IDS[(editionId-1)%4]!==id) throw new Error('Edition and resident do not match.');
    if (!active && state.nextPostings?.[id]!==editionId) throw new Error('A different edition is currently selected.');
    if(carry!=null && (!Number.isSafeInteger(carry.work)||carry.work<1 ||
        !/^[a-zA-Z0-9_-]{1,128}$/.test(carry.entry??'') || !/^[a-z0-9_-]+\.(png|svg|webp)$/i.test(carry.asset??'')))
      throw new Error('Choose a settled fragment from the wall.');
    if(!active || state.nextPostings?.[id]!==editionId || carry!==undefined)
      state.nextCarries={...state.nextCarries,[id]:active && carry ? {work:carry.work,entry:carry.entry,asset:carry.asset}:null};
    state.nextPostings={...state.nextPostings,[id]:editionId};
  }
  state.nextIds = ALL_IDS.filter(key => key === id ? active : state.nextIds.includes(key));
  if (state.currentIds.length === 0 && state.nextIds.length) openRound(state, now);
  state.observedAt = now;
}

export function submit(state, entry, now) {
  checkOpenAction(state, now);
  if (!state.currentIds.length) throw new Error('Activate a resident to open a round.');
  if (!entry || entry.round !== state.round) throw new Error('That entry belongs to another round.');
  if (!ROLES.includes(entry.role) || !MOTIFS.includes(entry.motif) || !MOVES.includes(entry.move)) {
    throw new Error('Choose a valid role, prop and move.');
  }
  if (state.human) throw new Error('The guest entry for this round is already in.');
  const { round, role, motif, move } = entry;
  state.human = { round, role, motif, move, author: 'Guest player', authorId: 'guest', submittedAt: now };
  state.observedAt = now;
}

function residentEntry(state, resident) {
  const inherited = state.scene.find(prop => prop.id === state.inheritedId);
  const lastWork = state.scene.find(prop => prop.authorId === resident.id && prop.round > 0);
  const seed = hash([state.round, resident.id, state.currentIds.join(','), inherited.inscription, lastWork?.edits ?? 0].join('|'));
  const options = [FAVORITES[resident.role], inherited.motif, brief(state).motif, MOTIFS[Math.floor(seed / 64) % MOTIFS.length]];
  return {
    author: resident.name, authorId: resident.id, role: resident.role,
    motif: options[(seed >>> 4) % options.length], move: MOVES[(seed >>> 8) % MOVES.length]
  };
}

function residentEntries(state) {
  return RESIDENTS.filter(resident => state.currentIds.includes(resident.id)).map(resident => residentEntry(state, resident));
}

function workInProgress(entry) {
  const { author, authorId, role, motif, move } = entry;
  return { author, authorId, role, motif, move, inscription: INSCRIPTIONS[role][motif] };
}

function workbench(state, time) {
  if (state.startedAt === null) return [];
  const elapsed = time - state.startedAt;
  const duration = state.closesAt - state.startedAt;
  const fractions = REVEAL_FRACTIONS[state.currentIds.length];
  const entries = residentEntries(state).filter((_, index) => elapsed >= Math.round(duration * fractions[index]));
  if (state.human) entries.push(state.human);
  return entries.map(workInProgress);
}

function rank(state, entry) {
  const task = brief(state);
  const inherited = state.scene.find(prop => prop.id === state.inheritedId);
  const motifFit = entry.motif === task.motif ? 3 : 0;
  const moveFit = entry.move === task.move ? 2 : 0;
  const mutationFit = MUTATIONS[mutationHost(state)].favors(entry, state.scene) ? 2 : 0;
  const continuity = entry.motif === inherited.motif && entry.move !== 'place' ? 1 : 0;
  const breakdown = { motifFit, moveFit, mutationFit, continuity };
  // After total score, fit to the shared brief settles ties before a seeded draw.
  const tie = hash([state.round, state.currentIds.join(','), entry.authorId, entry.motif, entry.move].join('|'));
  return { ...entry, inscription: INSCRIPTIONS[entry.role][entry.motif], score: motifFit + moveFit + mutationFit + continuity, breakdown, tie };
}

function makeProp(state, entry, previous) {
  const home = SLOT[entry.role];
  let position = home;
  if (entry.move === 'relay') position = ((previous?.position ?? home) + 1) % RESIDENTS.length;
  if (entry.move === 'overprint' && previous) position = previous.position;
  return {
    id: 'prop-' + entry.motif, motif: entry.motif, role: entry.role,
    author: entry.author, authorId: entry.authorId, round: state.round,
    originRound: previous?.originRound ?? state.round,
    originAuthor: previous?.originAuthor ?? entry.author,
    originSlotId: previous?.originSlotId ?? ALL_IDS[position],
    slotId: ALL_IDS[position], previousSlotId: previous?.slotId ?? null,
    position, edits: (previous?.edits ?? 0) + 1, move: entry.move,
    inscription: entry.inscription
  };
}

function settle(state) {
  const entries = residentEntries(state);
  if (state.human) entries.push(state.human);
  const finalists = entries.map(entry => rank(state, entry)).sort((a, b) => {
    const fit = entry => entry.breakdown.motifFit + entry.breakdown.moveFit;
    return b.score - a.score || fit(b) - fit(a) || b.tie - a.tie;
  });
  const winner = finalists[0];
  const index = state.scene.findIndex(prop => prop.motif === winner.motif);
  const before = index >= 0 ? state.scene[index] : null;
  const after = makeProp(state, winner, before);
  const inheritedId = state.inheritedId;
  if (index < 0) state.scene.push(after);
  else state.scene[index] = after;
  state.inheritedId = after.id;
  const slot = RESIDENTS[after.position].name;
  const detail = '“' + after.inscription + '” at ' + slot + '’s bend. '
    + (before ? 'First placed ' + (before.originRound ? 'in round ' + before.originRound : 'before the first round') + '.' : 'First appearance on the field.');
  const record = {
    round: state.round, startedAt: state.startedAt, mutationAt: state.mutationAt, closesAt: state.closesAt,
    prompt: brief(state).prompt, mutation: MUTATIONS[mutationHost(state)].text,
    residents: [...state.currentIds], inheritedId, author: winner.author, authorId: winner.authorId,
    role: winner.role, motif: winner.motif, move: winner.move, score: winner.score,
    headline: winner.author + ' ' + VERBS[winner.move] + ' the ' + NAMES[winner.motif],
    detail, finalists, patch: { before, after }
  };
  state.recent = [record, ...state.recent].slice(0, RECENT_LIMIT);
  return record;
}

export function advance(state, now, limit = 200) {
  checkedTime(now);
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 10000) throw new Error('Use a catch-up batch between 1 and 10000 rounds.');
  if (now < state.observedAt) return [];
  const completed = [];
  while (state.closesAt !== null && state.closesAt <= now && completed.length < limit) {
    const boundary = state.closesAt;
    completed.push(settle(state));
    state.round++;
    openRound(state, boundary);
  }
  // Remember the requested horizon, even between catch-up batches, so late
  // input cannot be inserted into a round whose outcome is already due.
  state.observedAt = now;
  return completed;
}

export function project(state, now = state.observedAt) {
  checkedTime(now);
  const paused = state.currentIds.length === 0;
  const roster = RESIDENTS.map(resident => ({
    ...resident, carry:state.carries?.[resident.id]??null, nextCarry:state.nextCarries?.[resident.id]??null, editionId:state.postings?.[resident.id] ?? null, nextEditionId:state.nextPostings?.[resident.id] ?? null, active: state.currentIds.includes(resident.id), nextActive: state.nextIds.includes(resident.id)
  }));
  const mutationOwner = paused ? null : roster.find(resident => resident.id === mutationHost(state));
  const time = Math.max(state.observedAt, now);
  const revealed = !paused && time >= state.mutationAt;
  const duration = paused ? null : (state.closesAt - state.startedAt) / 1000;
  return {
    round: state.round, startedAt: state.startedAt, closesAt: state.closesAt, mutationAt: state.mutationAt,
    now: time, paused, prompt: brief(state).prompt,
    mutation: revealed ? MUTATIONS[mutationOwner.id].text : null, mutationRevealed: revealed,
    mutationHost: mutationOwner?.name ?? null, duration,
    rule: paused ? 'Activate a resident to restart the clock.' : duration + 's turns · ' + mutationOwner.name + ' sets the halfway rule',
    roster, scene: state.scene, recent: state.recent, human: state.human, workbench: workbench(state, time),
    inherited: state.scene.find(prop => prop.id === state.inheritedId)
  };
}
