# Brief for any agent working on Genesis (Gemini, Antigravity, Claude, GPT)

Read `STATUS.md` and `Genesis-Production-Standard.md` first. The art decisions are locked:
- cut paper, no photoreal token images, palette v2 (`palette.json`)
- the Trench visual target is the inhabited listening landscape (15 Dec, `context/listening-coast.md`); catalogue v3's archaeological geometry and legacy output are preserved, with one fixed camera at two scales; `parcels/render.py` stays the only Trench renderer
- the Resident token image is the full-bleed bust on the shared rig (`residents/rig/`); the catalogue plate with the trace window is the card in the reader and storefront
- Residents follow the Trait System v1 (Claude Doc "Resident Trait System v1")
- four founder pairs freeze before launch

Do not reopen them in code or prose.

Rules
1. One task per branch, branched from `genesis/production-kit`. Open the pull request back into it.
2. `.github/workflows/genesis-kit.yml` must pass. Run its steps locally before pushing.
3. Never edit a file under `public/` by hand. Change the source or recipe and rebuild.
4. Keep budgets: Trench recipe at most 512 bytes; any composed Resident SVG at most 24 KB; the Resident parts library is reported in every pull request that changes it. Report the real numbers.
5. AI images (Nano Banana or any other) are saved under `archive/targets/` with the prompt beside them. An AI image may become a Resident part only through `residents/rig/trace.py`: snapped to the palette, traced to flat paths, aligned to the rig and passing `qa/compat.py`. Raw AI rasters never ship as token art. (Rule changed by Mr G, 10 Dec 2026.)
6. Do not mint, sign, deploy or touch keys. These stay unsigned Genesis proposals.
7. If a task seems to need an art decision, stop and write the question in the pull request.

Open tasks are listed in `STATUS.md`. `parcels/render.py` is the only Trench renderer. `palette.json` is locked: `qa/palette.py` fails on any other colour or on translucency.
