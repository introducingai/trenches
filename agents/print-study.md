# Five-reader blind studies

See **[Production recognition study v3](recognition-study.md)** for the current protocol. This document preserves the earlier protocols and stimuli.

## Archived v2 — two Sounding Courts

Open `/print-study/v2`. Enrol five independent readers who have never seen either edition or the maker stimuli. Use one browser per person. The first task compares court plans and prints from the same family. Each person sees a single condition. Readers should finish in one sitting, without consulting the public edition desk, code or other readers. Postpone discussion until collection closes. The anonymous cue will appear publicly after the fifth submission, so ask people to omit names and contact details.

The court plans come from editions 3003 and 1467. Both are Kenan Tepe studies. One plan groups four excavated units into two neighboring pairs. The other separates F10 from three neighboring units. Plan stock is rendered in one neutral tone. The Billposter receives identical seed, brief, rule, inherited motif and other seats. Only the resident’s room changes. Each of the two selected, revised v2 original-kit recipes is frozen once. The hidden version filters the guide layers from that same recipe. Its subjects, paper, type, orientation and revision stay in place. There are two plans and four image files.

Five anonymous places alternate the two treatments. A cohort coin determines which condition gets three readers and which gets two. Thirty-minute reservations keep simultaneous starts balanced. Abandoned places can be reassigned with the same condition. A resumed session gets its original assignment, and a displaced reader cannot enter another condition using that session. The introductory screen does not reveal the condition. Plan and print orders are independently shuffled. A forced choice matches both plans, so count one trial per reader.

After closure, report matches **with guides** out of that group’s two or three readers, and matches **without guides** out of the other group’s two or three. Read and code the explanations using the steps below. Record cue-qualified matches separately in each condition and specify whether the reader cited figure or text placement, spacing between openings, a guide line, or a guess. Report role attributions separately out of 20. The four maker prints are the independent, frozen classic-kit station from v1 and stay identical in both conditions. They do not measure whether a reader can recognize a maker in the original vector kit. These tiny groups support descriptive comparisons only.

Use `node agents/build-court-study.cjs` in the full project checkout to reproduce the assets after installing the agents package dependencies. The site serves the frozen WebPs without the native renderer. The scored v2 status path is `/api/print-study/courts`. The original cohort retains its own scores and signed sessions at `/api/print-study`.

## Earlier cross-family study

Open `/print-study/v1` on the field site. Invite five people who have never seen these six prints to participate independently, once each, before they inspect the source or the editions. The page needs no wallet or account. A returning browser resumes its assigned order. An abandoned session does not take one of the five places. The database counts completed browser sessions. Recruitment is how the facilitator establishes that five different people participated.

## Procedure

1. Withhold edition records, names and author commentary. Let each reader see the two unlabeled plans and the two unlabeled prints, pick the print made in Plan A, and write what suggested the match. Picking one print also assigns the other. “I guessed” is a valid response.
2. Show the second set of four prints. The reader may open brief descriptions of the four residents. They select a maker for each print, with repeat guesses allowed. Give no feedback during either part.
3. Submit once. The fifth completed session closes collection. The same page then shows room matches, maker guesses per resident, and the anonymous explanations. No personal details belong in the cue. Partial answer sets are never scored.

## Reading the results

Record the counts before interpreting individual comments. For room recognition the project target is at least four of five readers both matching the plans and citing a compatible physical cue. Count only an explanation that identifies a spatial feature in both the selected plan and its print, such as a change of direction or the separation of two areas. A correct choice accompanied by “I guessed,” a color alone or an unsupported theme earns no cue credit. Have a second reader check ambiguous explanations. Report raw count and cue-qualified count separately. With only two possible assignments, guessing alone averages 2.5 correct matches among five readers.

For maker recognition report the number correct out of 20 and each resident out of five, along with the most common mistaken attributions. Uniform independent guesses would average five out of 20. Treat these as observations on this particular set of readers, plans and prints. The two stations do not measure comprehension of the captions or how funny a reader found the print.

## Reproducing the stimulus set

From the full project checkout run `node agents/build-print-study.cjs` after installing the native agent renderer dependencies and the Cut Room asset pack. It renders draft A, draft B and the actual chosen revision with `agents/compose.cjs`. It also rasterizes the two plans using `field/web/edition.mjs`. The browser receives only downsized WebP images named by content hash. The answer key lives in `field/server/study-materials.mjs`. The frozen assets serve directly from the field site without the native renderer.

The room station holds the Billposter, decision seed 19, field round 3, brief, initial copy, inherited chair, Trollface fragment, empty history and halfway instruction constant across editions 3 and 3003. The maker station assigns the same brief, initial copy, source room (edition 3), seed, history and inherited inputs to all four roles. Each role still makes its own art and revision decisions. Plan order, room print order, maker print order and maker menu order are independently shuffled per browser session.

Keep the stimulus set fixed while collecting a cohort. For a new study with changed prints, update the cohort name in both the server and browser module so old scores and sessions stay separate. `cd field && node --test server/print-study.test.mjs` tests scoring and the five-response limit using isolated in-memory databases.
