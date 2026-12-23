// Turns a chosen angle into a prompt for ONE background plate. It writes text. It never calls a model.
import {must, sha} from './memory.mjs'
const COLORS = 'black white grey gray red orange yellow green blue purple pink brown teal navy cream ivory beige gold silver mint coral rust mustard lime cyan magenta violet indigo maroon olive sand charcoal'.split(' ')
const BANNED = [
  [/\b(in the style of|inspired by the work of|by artist|no estilo d[eoa])\b/i, 'names another artist’s style'],
  [/\b(logo|brand mark|wordmark|logotipo)\b/i, 'asks for a logo'],
  [/\b(photo|likeness|portrait|face|foto|rosto|retrato) (of|de|do|da)\b/i, 'asks for a likeness'],
  [/["“”]/, 'contains lettering; set type in the editor']
]
export function imageBrief(a, {scene, palette, people = []}, budget) {
  must(a?.id && scene?.trim() && palette?.length, 'Needs an assigned angle, a scene and a palette')
  must(Array.isArray(palette) && palette.length <= 12 && palette.every(c => typeof c === 'string' && (/^#[0-9a-f]{6}$/i.test(c) || COLORS.includes(c.toLowerCase()))), 'Palette takes hex values or plain color names')
  must(Number.isSafeInteger(budget?.capCents) && typeof budget.approvedBy === 'string' && budget.approvedBy.trim(), 'No approved budget. Spending is off')
  for (const [rx, why] of BANNED) must(!rx.test(scene), `Prompt ${why}`)
  for (const name of people) must(!scene.toLowerCase().includes(name.toLowerCase()), 'Prompt names a real person')
  must(budget && budget.capCents > 0 && budget.approvedBy, 'No approved image budget. Spending is off')
  must(Number.isInteger(budget.maxPerCallCents) && budget.maxPerCallCents > 0 && Number.isInteger(budget.spentCents) && budget.spentCents >= 0, 'Unknown cost. Spending is off')
  must(budget.spentCents + budget.maxPerCallCents <= budget.capCents, 'This call could pass the cap')
  const prompt = [`Background plate only: ${scene.trim()}.`, 'Flat cut-paper shapes, hard edges, no gradients, no gloss.', `Limited palette: ${palette.join(', ')}.`,
    'Leave the lower third calm for type. No text, letters, numbers, logos, watermarks or real people.'].join(' ')
  return {for: a.id, prompt, promptSha256: sha(prompt), outputs: 1, retries: 0, reserveCents: budget.maxPerCallCents,
    use: 'reference-only', next: 'Archive the image with this prompt, then trace or redraw it in the editor. The raw image does not ship.'}
}
