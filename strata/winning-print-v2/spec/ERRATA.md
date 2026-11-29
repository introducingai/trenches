# Winning Print v2 implementation clarifications

These clarifications record the behavior of `trenches/press/winning-print/2` at the runtime hashes in `profile-binding.json`. Hash the 34,329 original bytes in `Winning-Print-Press-V2.txt` for the part-6 commitment. This separate note carries no historical commitment. A future edition that changes definition bytes must publish its new digest.

## Which error wins

Stop at the first failing check. Recipe bytes are numbered from zero.

1. Check total length in 3–567 inclusive and version byte 0 equals 2. Return `InvalidRecipe()` on failure.
2. Read the layer count from byte 2. Check it is in 1–12 inclusive. Return `InvalidRecipe()` on failure.
3. Resolve the paper index in byte 1. An unknown paper yields `UnknownInkOrCut()`. For the exact input `0x020900`, count zero fails before the press consults paper nine.
4. For each layer in encoded order, check there are seven prefix bytes, then width is positive and `x + width ≤ 240`. Resolve the ink index next. Only then validate the tag, its arguments and the content. A bad ink and tag together produce `UnknownInkOrCut()`. With valid ink, a bad tag and block zero produce `InvalidRecipe()`. With a valid cut tag and nonzero height, block zero yields `UnknownInkOrCut()` and a block above 64 yields `InvalidRecipe()`.
5. Check the layer’s resulting bottom edge, then intersections with earlier layers. Two cuts may overlap. A positive-area intersection that includes lettering fails. Touching edges pass. After all layers, require exact exhaustion of the input and at least one text layer and one cut layer.

`InvalidRecipe()` returns exactly `0x7b776f4c`. `UnknownInkOrCut()` returns exactly `0x41d99922`.

## How to insert literal lettering

Read the original template once. At each placeholder in that template, append the corresponding bytes to the output. Inserted bytes are final and never become input to another substitution. The same rule applies to an inserted cut fragment. Text must first pass the profile’s ASCII and geometry checks.

The two-layer `literal-placeholder-names` vector contains eight lettering bytes `7b 78 7d 7b 69 6e 6b 7d`. Its SVG contains the exact substring `>{x}{ink}</text>`, has 1,526 bytes and has SHA-256 `b44cfa0828d42ebbfd706043009584d08ed3509dbc43cfe3b0facd90237c75e9`.
