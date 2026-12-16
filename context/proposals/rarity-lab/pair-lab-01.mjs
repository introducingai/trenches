// Pinned reading of #98's temporary item bins, never a generator or approved list.
// The slot "none" is outside these ordered arrays of equipped items.
export const source = '7eb1fbae39054b5c8f5fd7b1ee7a56efdfb2abeb'
export const digest = '26afd7a25bb822b9c99e8e9f59d211656dc53796033b615640beb3a7b73011ae'
export const kin = {
  "anvil": ["flat", "wide", 560],
  "crest": ["beaked", "swept", 560],
  "fan": ["flat", "tall", 560],
  "dome": ["flat", "tall", 560],
  "heart": ["flat", "wide", 560],
  "cowl": ["flat", "none", 560],
  "spire": ["flat", "tall", 320],
  "hook": ["flat", "swept", 320]
}
export const crafts = {
  vandal: 'contour', captionist: 'contour', billposter: 'assembly', splicer: 'assembly'
}
const flat = ['bandana', 'grill', 'pleated', 'riveted']
export const pools = {
  'mask/flat': [[...flat, 'toothpick'], ['stitched'], ['toothgrill'], []],
  'mask/beaked': [flat, ['stitched'], [], []],
  'headgear/wide': [[], ['mirror'], ['shades'], []],
  'headgear/swept': [[], ['mirror'], ['shades'], []],
  'headgear/tall': [[], ['mirror'], ['shades', 'dish'], []],
  'garment/assembly': [['strapcoat', 'highcoat', 'jersey'], ['windbreaker'], ['white-suit'], ['patched-jacket']],
  'garment/contour': [
    ['cowlrobe', 'wraprobe', 'biasrobe', 'splitrobe', 'stoledrape', 'tabard'],
    ['poncho'], [], ['foldedcape']
  ],
  'overlay/assembly': [['straps', 'chest-strap'], ['bandolier'], [], ['rivet-yoke']],
  'overlay/contour': [['sash', 'cord-wrap'], ['shoulder-drape'], [], ['rope-collar']],
  'markings/all': [['slit'], ['liner'], ['piercing'], ['crown-line']]
}
export const slots = ['mask', 'headgear', 'garment', 'overlay', 'markings']

// Exhaust the reachable filters in #98, including every craft with every kin.
// Cowl's hood forces headgear off. Chimera forces markings off.
export function select(kit, slot, name, craft, equipped, chimera) {
  const [face, crown] = kin[name]
  const lineage = crafts[craft]
  const group = {mask:face, headgear:crown, garment:lineage, overlay:lineage, markings:'all'}[slot]
  const id = slot + '/' + group
  if ((slot === 'headgear' && crown === 'none') || (slot === 'markings' && chimera)) {
    return { key:slot + '/forced-none', forced:true }
  }
  const blocked = slot === 'mask' && craft === 'vandal' && kit[id].some(items => items.includes('toothpick')) ? 'toothpick'
    : slot === 'markings' && equipped ? 'crown-line' : null
  const bins = kit[id].map(items => items.filter(item => item !== blocked))
  return { key:id + (blocked ? '/without-' + blocked : ''), bins }
}

export function cases(kit = pools) {
  const cases = new Map()
  for (const name of Object.keys(kin)) {
    for (const craft of Object.keys(crafts)) {
      for (const equipped of kin[name][1] === 'none' ? [false] : [false, true]) {
        for (const chimera of [false, true]) {
          for (const slot of slots) {
            const entry = select(kit, slot, name, craft, equipped, chimera)
            cases.set(entry.key, {...entry, slot})
          }
        }
      }
    }
  }
  return [...cases.values()]
}
