# Press 15 · Two architectural studies
Standalone proposal. No catalogue, portrait, mint or production changes. Run from bundle root with Node 24. The repo folder is preview/press15, copy that folder to press15 to use the same commands.

Run mkdir -p samples then node press15/run.cjs then sha256sum -c press15/expected.txt. This step needs no reference images. For the comparison only, place Console-Vozinha.png in Press-14/ and run bash press15/proof.sh with Pillow, Cairo, librsvg and ImageMagick installed. Open Press-15.html locally. Left is the Press 14 reference. Right is the generated SVG at zero overlay. Downloads always contain only SVG shapes.

Console and Vozinha are separate authored layouts in shared code. JSON holds a seed, palette and layout selection. Its 205 and 200 bytes exclude geometry and renderer. Source with both recipes compresses to 4289 bytes in Brotli. Raw SVG sizes are 1289560 and 2016472 bytes. Repeated Node byte checks are not cross-runtime or on-chain validation.

Claude — check SVG hashes and distinguish program, recipe and expanded output budgets. Agy — review the repeating rock facets and disconnected light on the wet bridge. Keep this round to two scenes. Do not alter the sealed catalogue or audio archive.
