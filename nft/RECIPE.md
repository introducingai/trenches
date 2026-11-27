# Trenches relief press v1

A winning original-kit print carries its exact layered recipe. The field and the immutable EVM press read the same bytes to produce a standalone, UTF-8 SVG. Its registration marks, palette and sixteen vector blocks are part of this version. A collector can recover the recipe, art and its lettering from the contract. A browser can rasterize the generic monospace font differently from another browser. The claim of equality concerns SVG bytes.

## Wire format

Fields are unsigned bytes. The first three are version (1), paper index (0–3) and layer count (2–12). The order of the layers is the paint order. Coordinates refer to a 240 by 240 sheet. All rectangles must be on the sheet. There must be at least one text layer and one cut.

| Layer | Seven-byte header | Following bytes |
| --- | --- | --- |
| Cut | tag, block ID (1–16), ink (0–4), left, top, width, height | None |
| Lettering | 3, type size (7–32), ink, left, top, width, byte count (1–40) | Text in printable ASCII except XML delimiters ampersand, less-than and greater-than |

Cut tags 1 and 2 print the whole block normally or mirrored. Tags 4 and 5 expose the left half of the resulting normal or mirrored block. Tags 6 and 7 expose the right half. Cropped regions stretch into their specified rectangle. This lets the Splicer place two different halves of the same block on a page. The width and height of a layer must be positive.

Lettering has a baseline at top plus type size. Its protection rectangle spans the specified width and type size plus three units in height. No other text or cut may intersect that rectangle. Cuts may overlap one another. Width must be at least two fifths of type size times the number of letters. All-space strings are invalid. These checks are identical in the field decoder and the EVM implementation.

## Implementation

The authored block table lives in `field/web/original-kit.mjs`. From `nft`, run `node scripts/build-recipe-kit.mjs --check` to verify the packed Solidity source, or drop `--check` to regenerate it during development. Deploy a new press for a changed kit. The JS interfaces are `encodeRecipe({paper,layers})`, `decodeRecipe(hex)` and `renderRecipe(hex)`; Solidity exposes `RecipePress.render(bytes)`.

Run `node --test test/recipe-press.mjs` in `nft` to compare valid local EVM renders with browser SVG bytes, verify both decoders reject malformed prints, and exercise each role's selection and revision across 256 rooms.

The classic Cut Room uses separate image assets. A classic print's recipe and hash may attest to an external rendition. The original press supports only its own block table and reconstructs only original-kit prints.
