# Five-reader blind study

Open `/print-study` on the field site. Invite five people who have never seen these six prints to participate independently, once each, before they inspect the source or the editions. The page needs no wallet or account. A returning browser resumes its assigned order. An abandoned session does not take one of the five places. The database counts completed browser sessions. Recruitment is how the facilitator establishes that five different people participated.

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
