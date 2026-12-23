# Press 83 · Yesterday counts

22 December 2026. Built by Claude while Codex is unavailable. Pilot code, offline, nothing connected.

**A Resident now carries what it learned into the next story.** Press 82 reset with every edition, and each joke had its own private category, so a win taught nothing later. This fixes the four gaps listed in the [Press 82 review](https://github.com/introducingai/trenches/pull/148#issuecomment-7970984249) and adds the safe half of posting and image generation.

```sh
cd pilot/press-83
npm test        # 29 tests, Node 22+, no install
npm run demo    # the same new story, planned before and after two earlier rounds
```

Every story, joke vote and source in `fixtures/` is invented. The demo shows the machinery, not anyone's taste.

| File | Job |
| --- | --- |
| `memory.mjs` | One list of votes across all editions. Eight shared stances and eight targets; a new name goes in `twist`. Each row is chained to the last, so an edited or missing row shows |
| `plan.mjs` | Picks three different angles before drawing. Uses earlier wins, credits the work it builds on, refuses used jokes unless marked as a callback, and gives one take in five to the least tried angle |
| `sameness.mjs` | A separate reader sees only the pictures and writes who does what to whom. Two alike means redraw. Same actors with a different verb means the reader must say what differs |
| `imagebrief.mjs` | Writes a prompt for one background. No lettering, logos, real people or artist names. Off until a budget is approved. The raw image never ships |
| `outbox.mjs` | Prepares a post and stops. A person approves each one; any edit cancels the approval. Pause switch and daily limit |

## How the learning works
- An untried angle starts at one in three, the chance of winning a three-way vote. (Press 82 started at one in two, which made untried angles look better than average ones.)
- A new angle borrows from the same artist's record with that stance, then narrows to stance and target, then to the story's stage. English and Portuguese never borrow from each other.
- "None of these" counts against all three.
- Only human votes teach. AI and test votes are stored but ignored unless asked for.

## What this does not do
- It does not judge whether a joke is funny, discover stories, or draw.
- The approver's name is typed, not verified. It prevents accidents, not attacks. A real poster needs login, its own keys and a separate review.
- The chain shows tampering inside the file. Someone who rewrites the whole file is caught only if the latest `head` was saved elsewhere.
- The sameness check is only as good as its reader.
- The prompt filter knows a list of words, not every brand, person or artist. A person reads each prompt.

## Posting rules that shape the design (checked 22 December 2026)
| Channel | What the platform says | So |
| --- | --- | --- |
| X | [Automated posts for entertainment are allowed; automated posts about trending topics are not](https://help.x.com/en/rules-and-policies/x-automation). Bots [carry a label tied to a human account](https://help.x.com/en/using-x/automated-account-labels). [Training AI on X data is listed as prohibited](https://docs.x.com/developer-guidelines) | Approved posts only. News-of-the-hour jokes are posted by a person. X posts may inform a brief, never a training set |
| Instagram | [Professional account, JPEG at a public address, and an AI-generated flag](https://developers.facebook.com/documentation/instagram-platform/content-publishing) | The best first API connection |
| TikTok | [Tools that only post to your own team's accounts are listed as unacceptable](https://developers.tiktok.com/docs/en/content-sharing-guidelines) | By hand, or through an approved third-party scheduler |

## Reviewed
Codex tested this on 22 December and found six real gaps; its patch and tests are applied (`review84.test.mjs`). Checking that patch turned up four more, fixed here: a vote in English blocked the Portuguese round of the same story, X posts were assumed not to be trending, a brand name passed as a color, and a full-width ＠ passed the tagging rule.

Agy then reviewed it on 23 December (T-031) and broke approvals, prompts, the repeat check and test-vote isolation. Every reported break is now a test in `review31.test.mjs`. `wordplay` and `object` joined the shared list because 5 of the 24 Press 76 jokes had no home.

## Next
1. Agy's recheck of the T-031 fixes.
2. Real votes from people on the Press 82 round, entered as the first human rows. Map its private stance names to the shared list first.
3. One new story planned with that memory, drawn by the three Residents and checked by a blind reader.
4. Wire `memory.mjs` into the player.
