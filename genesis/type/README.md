# Genesis plate colophon

The shared colophon uses the two Archivo faces distributed with the Strata storefront. The edition name uses the condensed black display face. The lineage or family, proposal state and artist credit use the bold face. Both source files identify version 2.001. Attribution and the unmodified font licence are in Archivo-OFL.txt.

The portable canonical inputs are archivo-atlas.json plus either colophon.py or colophon.mjs. The atlas contains integer advances and vector outlines in a 1,000-unit em. Layout uses the recorded advances without system shaping or kerning. Each SVG includes just the glyphs it uses, one definition per face and character, plus positioned references. The source labels remain available to screen readers in the group title and accessible name. The visible type has no font fallback, network request or CSS dependency. Viewers rasterize vector edges at their own resolution.

`colophon(title, subtitle[, status, credit])` returns one UTF-8 SVG group for a 1024-square plate, with fixed baselines and side insets. The defaults are “Unsigned Genesis proposal” and “The Trenches by Mr G”. Attach its returned string after the framed artwork and before the SVG closing tag. Slot labels must use supported characters. Precomposed Portuguese characters, including ó, are in the atlas.

Run `python3 check.py` with Node 22+ to compare the Python and ECMAScript output and validate the glyph references. To independently regenerate the shared atlas, run `python3 make-atlas.py` alongside the supplied WOFF2 files. The extraction was verified with fontTools 4.57.0 and Brotli 1.1.0. Standard builds use the checked-in atlas and do not need fontTools, Brotli, a browser or access to the fonts on disk.

The complete reusable atlas for both faces is 86,488 bytes (SHA-256 `5228f4c3da8c8f17bf49f6c588dc61e0855d78c1f9f988fc1646246471ef883d`). Account for it once with the shared generator. The canonical SVG is measured separately from per-edition source parameters, so the ledger records the cost of the expanded outlines without charging the same atlas to each edition.
