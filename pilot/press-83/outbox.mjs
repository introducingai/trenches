// Prepares posts and stops. There is no network code here and no way to publish from this file.
// The approver's name is not authenticated. This stops accidents, not attackers: a real poster must check identity and hold the keys.
import {ARTISTS, must, sha} from './memory.mjs'
export const LEVEL = 1 // 0 export only, 1 a person approves each post. Higher levels do not exist yet.
export const CHANNELS = {
  x: {route: 'api-after-approval', caption: 280, type: 'image/png'},
  instagram: {route: 'api-after-approval', caption: 2200, type: 'image/jpeg'},
  tiktok: {route: 'manual', caption: 2200, type: 'video/mp4'}
}
const body = d => { const {approval, ...rest} = d; return rest }

export function draft({channel, account, locale, artist, caption, alt, media, source, satire, aiMade, trending}) {
  const rule = CHANNELS[channel]
  must(Object.hasOwn(CHANNELS,channel) && rule, 'Unknown channel')
  must(account?.trim() && ARTISTS.includes(artist) && ['en', 'pt'].includes(locale), 'Name the account, artist and language')
  must(caption?.trim() && [...caption].length <= rule.caption, `Caption is empty or over ${rule.caption} characters`)
  must(alt?.trim(), 'Describe the image for people who cannot see it')
  must(media?.type === rule.type && /^[0-9a-f]{64}$/.test(media.sha256), `Media must be ${rule.type} with its hash`)
  must(source && new URL(source).protocol === 'https:', 'Link the source')
  must(satire === true && aiMade === true, 'Mark satire and AI-made work')
  must(!/@/.test(caption.normalize('NFKC')), 'No tagging people. Residents do not start conversations with strangers')
  must(channel !== 'x' || typeof trending === 'boolean', 'Say whether this is about a trending topic')
  must(!(channel === 'x' && trending), 'X does not allow automated posts about trending topics. A person must post this one')
  return {schema: 'trenches/outbox/1', channel, account, locale, artist, caption, alt, media, source, labels: {satire, aiMade}, route: rule.route, approval: null}
}
export function approve(d, {by, accountLabelled = false, now}) {
  by = typeof by === 'string' ? by.normalize('NFKC').trim() : ''
  must(by && ![...ARTISTS, d.artist].some(x => x.toLowerCase() === by.toLowerCase()) && !/^(agent|bot|resident)/i.test(by), 'A person approves, never a Resident')
  must(d.channel !== 'x' || accountLabelled === true, 'The X account must carry the automated label first')
  must(Number.isInteger(now), 'Approval needs a time')
  return {...d, approval: {by, at: now, expires: now + 86_400_000, of: sha(body(d))}}
}
// Any edit after approval voids it. Paused or over the daily limit means nothing leaves.
export function release(d, {now, paused, sentToday, dailyLimit = 2}) {
  must(paused === false, 'The outbox is paused')
  must(d.approval, 'Not approved')
  must(d.approval.of === sha(body(d)), 'Changed after approval. Approve again')
  must(now >= d.approval.at && now < d.approval.expires, 'Approval expired')
  must(Number.isSafeInteger(dailyLimit) && dailyLimit >= 0 && Number.isSafeInteger(sentToday) && sentToday >= 0 && sentToday < dailyLimit, 'Daily limit reached')
  return {level: LEVEL, route: d.route, packet: body(d), sent: false,
    instruction: d.route === 'manual' ? 'Post by hand in the app.' : 'Hand to a separately reviewed poster. None is connected.'}
}
