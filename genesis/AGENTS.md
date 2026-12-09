# Brief for any agent working on Genesis (Gemini, Antigravity, Claude, GPT)

Read `STATUS.md` and `Genesis-Production-Standard.md` first. The art decisions are locked:
- cut paper, no photoreal token images
- catalogue v3 is the edition identity
- one fixed camera at two scales
- the trace window shows the piece's own carrier trace
- four founder pairs freeze before launch

Do not reopen them in code or prose.

Rules
1. One task per branch, branched from `genesis/production-kit`. Open the pull request back into it.
2. `.github/workflows/genesis-kit.yml` must pass. Run its steps locally before pushing.
3. Never edit a file under `public/` by hand. Change the source or recipe and rebuild.
4. Keep budgets: Trench recipe at most 512 bytes, Resident recipe at most 8,192 bytes. Report the real numbers.
5. AI images (Nano Banana or any other) are art-direction references only. Save them under `archive/targets/` with the prompt beside them. They never ship as token art.
6. Do not mint, sign, deploy or touch keys. These stay unsigned Genesis proposals.
7. If a task seems to need an art decision, stop and write the question in the pull request.

Open tasks, in order
1. Fold `claude-parcels/` (bed strata, turf, accents, backdrop, traits) into `parcels/render.py`, keeping recipes at most 512 bytes. Remove `claude-parcels/` after.
2. Lobo, Assembly / Splicer: write `residents/recipes/lobo.cut` in the format of `graft.cut`. Two fingers hold a taut strip of negative, with one loop back to the bench.
3. Add Lobo and Trenches #0009 and #0006 to `rebuild.py` and the inventory.
4. Acceptance tests from the standard on all eight founder plates, with a contact sheet at 64 px and at display size.
