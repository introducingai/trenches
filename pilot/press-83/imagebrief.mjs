// Turns a chosen angle into a prompt for ONE background plate. It writes text. It never calls a model.
import {clean, must, person, sha} from './memory.mjs'
// Palette v2 ink names become exact hex, so the image model never reads "ink" or "signal" as a thing to draw.
const INKS = {bone: '#F3E7D2', sand: '#CCB8A0', ink: '#231A23', plum: '#3B2C3F', navy: '#2B425F', mint: '#70C78D', mustard: '#CC893B', terracotta: '#BE4E29', rust: '#933621', signal: '#F24723'}
const COLORS = 'black white grey gray red orange yellow green blue purple pink brown teal navy cream ivory beige gold silver mint coral rust mustard lime cyan magenta violet indigo maroon olive sand charcoal'.split(' ')
const BANNED = [
  [/\b(in the style of|drawn like|painted like|desenhad[oa] como|inspired by the work of|by artist|no estilo d[eoa])\b/i, 'names another artist’s style'],
  [/\b(logos?|brand marks?|wordmark|logotipos?|emblems?|emblemas?|swoosh|trademark)\b/i, 'asks for a logo'],
  [/\b(photo|likeness|portrait|caricature|face|foto|rosto|retrato|caricatura) (of|de|do|da)\b/i, 'asks for a likeness'],
  [/["“”«»]|(^|\s)['‘][^'’]+['’]/, 'contains lettering; set type in the editor']
]
export function imageBrief(a, {scene, palette, people = []}, budget) {
  must(a?.id && scene?.trim() && palette?.length, 'Needs an assigned angle, a scene and a palette')
  must(Array.isArray(palette) && palette.length <= 12 && palette.every(c => typeof c === 'string' && (/^#[0-9a-f]{6}$/i.test(c) || COLORS.includes(c.toLowerCase()) || Object.hasOwn(INKS, c.toLowerCase()))), 'Palette takes hex values or plain color names')
  must(Number.isSafeInteger(budget?.capCents) && typeof budget.approvedBy === 'string' && budget.approvedBy.trim(), 'No approved budget. Spending is off')
  must(person(budget.approvedBy), 'A person approves spending, never a Resident')
  scene = clean(scene)
  for (const [rx, why] of BANNED) must(!rx.test(scene), `Prompt ${why}`)
  const words = t => clean(t).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^\p{L}]+/u).filter(w => w.length > 2)
  for (const name of people) must(!words(name).some(w => words(scene).includes(w)), 'Prompt names a real person')
  must(budget && budget.capCents > 0 && budget.approvedBy, 'No approved image budget. Spending is off')
  must(Number.isSafeInteger(budget.maxPerCallCents) && budget.maxPerCallCents > 0 && Number.isSafeInteger(budget.spentCents) && budget.spentCents >= 0, 'Unknown cost. Spending is off')
  must(budget.spentCents + budget.maxPerCallCents <= budget.capCents, 'This call could pass the cap')
  const prompt = [`Background plate only: ${scene}.`, 'Flat cut-paper shapes, hard edges, no gradients, no gloss.', `Limited palette: ${palette.map(c => INKS[c.toLowerCase()] ?? c).join(', ')}.`,
    'Leave the lower third calm for type. No text, letters, numbers, logos, watermarks or real people.'].join(' ')
  return {for: a.id, prompt, promptSha256: sha(prompt), outputs: 1, retries: 0, reserveCents: budget.maxPerCallCents,
    use: 'reference-only', next: 'A person reads this prompt before it is sent: the filter only knows the words listed here. Then archive the image with this prompt, then trace or redraw it in the editor. The raw image does not ship.'}
}
