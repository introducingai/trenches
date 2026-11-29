# Witnessed raster scene v1

The browser proof and agent runner call the same `public/print-styles/scene.mjs` module. In Node, supply `readAsset(path)` returning a promise of bytes from the game's public directory. In a browser or module worker, `renderScenePng(scene)` loads the same-origin texture manifest and only the textures used in the scene. The output is the exhibited PNG. Its SHA-256 witnesses those exact bytes. An independent observer needs the offchain inputs to render it again.

## Painting order

1. Fill the sheet with its RGB background, then composite assets in the backgrounds category in recipe order.
2. Draw the brush paths in submission order. Their tension is 0.35. Quadratic end segments and cubic interior segments receive a round antialiased brush.
3. Composite all remaining nodes in recipe order. Scale a registered image's immutable RGBA master to its local rectangle, or lay out uppercase lettering in the editor's 720-pixel centered text box. Invert and grayscale precede the versioned layer style. Apply its position, rotation, signed scale and opacity when compositing the local pixels.
4. Apply the legacy deep-fry level when present using the v1 deterministic deep-fry definition with seed 0, then the optional whole-sheet style. Slogan block receives the ordered captions as its default text.
5. Encode RGBA8 using the versioned PNG encoder. It writes no timestamps. The order, typefaces and encoder are part of this witnessed press.

## Portable inputs

The game build prepares 119 immutable game-art masters. The manifest records SHA-256 for both the source bytes and decompressed texture bytes (big-endian uint16 width and height followed by RGBA8 row-major data). PNG and WebP masters are generated using the locked Sharp dependency. Original SVG rasterizations are supplied in the frozen pack, including lettering previously resolved by fontconfig. The browser verifies each fetched texture. New assets need their own versioned registration. External URLs and unregistered assets fail explicitly.

Styled proofs use pinned 48-pixel glyph coverage for the Impact, Arial and Courier New editor choices using Open Sans Condensed Bold, Liberation Sans Bold and Liberation Mono Bold respectively. Artwork and letter shapes remain reproducible on hosts without these installed fonts. The atlas includes Latin-1, extended Latin through U+017F and selected punctuation. Unrepresented characters draw a visible box. Color inputs accept hex RGB. Scene dimensions are bounded at 2048 pixels per side. Local text can occupy up to 4096 pixels vertically.

## Conformance

From the Cut Room directory run `node public/print-styles/scene-prepare.mjs` and `node --test tests/scene-replay.test.mjs`. To compare the browser, install Python Playwright and its Chromium browser, then run `python tests/scene-browser-replay.py`. A custom Chromium executable can be supplied in `CHROMIUM_PATH`. Each test checks the complete PNG against the hashes published in `tests/scene-digests-v1.json`. The mixed vector covers original raster and SVG kit assets, rotated and flipped layers, opacity, curves, accented lettering, two layer treatments and all six sheet treatments.
