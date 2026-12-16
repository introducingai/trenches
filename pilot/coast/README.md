# Listening Coast · founder rehearsal

Offline only. Left to right, original catalogue plate, landscape study and Resident. Lobo above Dr. Graft. Each source is 1024 square. The small sheet below keeps each image at 64 px.

![Small comparison](Founder-proof-64.png)

[Full proof](Founder-proof-1024.png)

## Reproduce

From the repository root with Python 3.11+, use a separate checkout of the Genesis PR #96 revision. The new landscape mode must be available. Leave production and its data volumes untouched.

    git fetch origin genesis/coast-landscape-v1
    git worktree add --detach ../coast-kit d110363f7b39c064fd36f5a6951d62145c4d1b7d
    python3 pilot/coast/build.py ../coast-kit/genesis ../coast-out
    python3 ../coast-kit/genesis/qa/check_coast.py
    python3 -m unittest discover -s pilot/coast
    python3 pilot/coast/sheet.py ../coast-out
    python3 pilot/coast/browser_test.py ../coast-out/Listening-Coast.html

Building the HTML uses Python's standard library. The visual checks require librsvg2-bin, Pillow and Playwright with Chromium. CHROME may override the default browser executable. The sheet reflects the production-kit rig before #90. After that merge, rerun against the integrated kit and compare the portraits separately.

## What the file proves

Open Listening-Coast.html locally. Change founders and switch views. Follow the scripted signal, view a sample print and run the three SVG digest checks. Inspect record.json for the recipe, artwork and fixture hashes. Both legacy plates must equal their inventory hashes. The browser compares the embedded bytes with hashes in the same document. It cannot authenticate their source. The example print is a canvas illustration outside the three SVGs and varies with local fonts.

## Listener boundaries

sample.json provides synthetic observations in adjacent equal windows. Window assignment, editorial review and earliness are supplied by the fixture. Source positions are Bluesky, Farcaster, Wikipedia and GDELT. The example deduplicates source IDs per window, counts matching terms, and ranks positive growth across at least two walls. A quiet result disables the round. Do not substitute network data for a trusted fixture. There is no live moderation, agent execution, judging, witness signature, paid mint or publication. The artwork remains separate from the round.

## Kyun

This review runs from one local file. A future persistent listener needs isolated staging storage, timestamps, bounded ingestion, a moderation queue and an authenticated publication path. Keep that work separate from this fixture. No server changes are required here.
