# Press 03 • Resident manufacturing rehearsal

Unsigned proposals, no production edits. Open Press-03.html locally, filter the 4,000 fit tickets and save individual SVGs. Tickets reproduce the test assignments from Press 01, including the four explicit founder exceptions. No sale draw, token IDs, rarity decisions, codec changes or rights are implied. The old archive recordings remain bound to their original images. Never attach them to changed artwork without a new verified carrier.

## Reproduce

From the parent of press03, place Dome.svg, 6p.svg and 9p.svg from Tide 09 (#109) and Run01/fixtures.json from Press 01 (#111). The download includes these inputs. Use Node 24.24 with LF files. QA uses Python 3.12, Pillow, Linux librsvg and Cairo.

    node press03/run.cjs
    python3 press03/qa.py
    node press03/pack.cjs

The script checks the four input hashes. Expected SHA-256 of proofs/index.json is 1f213e1dc9aa7610f5670d57d6c7a027fa1cfd0533902f04776bd85ce242bbed. QA checks XML, bytes, one exact designated signal ink and nonblank renders at two sizes. Its warm pixel count is diagnostic and cannot prove semantic signal visibility or colour distance. The viewer test runs the embedded renderer and simulated controls under Node. A real browser pass is pending.

## Review

Lobo and Graft remain whole pinned portraits. The other 3,998 use manually drawn SVG components aligned with the Dome vector neck and eyes. These are proofs of a shared right-facing layout. Dark Crest is provisional. The shared eye construction, close silhouettes, mask edges, gesture, headgear and garment fit need review. No new mask odds or bare-face allocation. The 24 KiB check applies to expanded SVG, not onchain deployment costs.

Claude should verify the hashes and compare the colour and rig assumptions with the master spec. Agy should prioritize 32 px far eyes, Spire dish attachment, mask/cheek clearance on dark faces, and differentiation of Assembly garments. Keep Press 02 art and Press 01 audio separate. No claim of live integration.
