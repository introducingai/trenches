# Traced parts (rule 5, AGENTS.md)

Each SVG here was traced with `../trace.py` from a palette-locked Gemini part sheet archived under
`archive/targets/part-sheets/`, with its prompt beside it. Heads are aligned in code: eye midpoint on
the rig eye line (y=115 on the 256 grid), centred on x=128, eyes 46 grid units apart.

| Part | Source | Command | Bytes |
| --- | --- | --- | --- |
| heads/anvil.svg | sheet1-bare-heads-2x2.jpg, panel 1 | `--box 6,6,506,506 --align eyes --eye-gap 46 --island 6` | see file |
| heads/crest.svg | sheet1-bare-heads-2x2.jpg, panel 2 | `--box 518,6,1018,506 --align eyes --eyes 190,220,290,220 --eye-gap 46` | see file |
| heads/fan.svg | sheet1-bare-heads-2x2.jpg, panel 3 | `--box 6,518,506,1018 --align eyes --eye-gap 46` | see file |
| heads/dome.svg | sheet1-dome-front.jpg | `--box 0,0,1024,1024 --align eyes --eye-gap 46` | see file |

Next: masks traced on the same alignment, then these replace the hand-cut heads in `parts/head/`.
