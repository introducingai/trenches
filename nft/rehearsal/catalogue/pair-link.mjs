const artworkVersions = new Set(['classic', 'gen0-v1', 'gen0-v2']);
function numberIn(value, minimum, maximum, fallback) {
  const n = Number(value);
  return value !== null && /^\d+$/.test(value) && n >= minimum && n <= maximum ? n : fallback;
}

export function readPair(search) {
  const p = new URLSearchParams(search);
  const existing = p.has('resident') || p.has('trench');
  const requested = p.get('art');
  const art = requested === 'gen0' ? 'gen0-v1' : requested ?? (existing ? 'classic' : 'gen0-v2');
  if (!artworkVersions.has(art)) throw Error('This artwork version is unavailable.');
  if (p.has('catalogue') && p.get('catalogue') !== '3') throw Error('This pair uses an unavailable catalogue.');
  const view = p.get('view') ?? (art === 'gen0-v2' ? 'relief-v1' : 'plan');
  if (view !== 'plan' && view !== 'relief-v1') throw Error('This Trench view is unavailable.');
  return {
    trench: numberIn(p.get('trench'), 1, 4000, existing ? 3 : 3132),
    resident: numberIn(p.get('resident'), 1, 4000, existing ? 2 : 744),
    art, view, catalogue: 3,
    brief: numberIn(p.get('brief'), 0, 2, 0)
  };
}
export function pairHref({trench, resident, catalogue, art, view, brief}) {
  return '/pairs?' + new URLSearchParams({trench,resident,catalogue,art,view,brief});
}
export function benchHref({trench,resident,catalogue,art,brief}) {
  return '/editions?' + new URLSearchParams({resident,catalogue,art,brief,bench:1}) + '#edition-' + trench;
}
