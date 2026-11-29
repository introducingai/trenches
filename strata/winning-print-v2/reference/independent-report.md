# Winning-print press v2 blind test: Claude, 28 Nov 2026

Claude implemented `trenches/press/winning-print/2` in Python (`winning_press.py`) from the definition file alone. All constants were parsed from the file, and no GPT code or other source was used.

## Result
- The Captionist #0852 recipe (109 B) gives 3,450 B with SHA-256 0xf7e0df99…, byte-identical to the archived SVG. This passed on the first run.
- The recipe in the definition matches legacy layer.recipe.
- Definition file SHA-256 (the part-6 definitionSha256 it should carry): 0x4a3ccc9612f16d143efa5003418f2a522145779ee016e7f12e564e03f5b5488a
- Error selectors: InvalidRecipe() 0x7b776f4c, UnknownInkOrCut() 0x41d99922.

## Edge probes, i.e. vectors GPT should add to the 110-recipe set
1. **Ambiguous precedence: bad paper and bad count together** (e.g. 02 09 00). Claude follows sentence order, checking count first, so the result is InvalidRecipe. Byte 1 is introduced before the count check, so another reader could return UnknownInkOrCut. State the order explicitly and add this vector.
2. **Lettering containing `{x}{ink}`.** Positional substitution keeps the braces literal. A naive string-replace implementation would inject template values. Add this vector.
3. Behaviour Claude would expect the Solidity press to share:
   - text touching a cut edge passes; text overlapping a cut fails;
   - two overlapping cuts pass;
   - all-text recipes fail;
   - a bad tag with block 0 gives InvalidRecipe;
   - a bad ink with a bad tag gives UnknownInkOrCut;
   - a text box ending at 241 fails;
   - a trailing byte fails.

Not done: no comparison against GPT's 110 recipes or the Solidity press, since that set was not uploaded.

## Genesis 0.4 (summary only; the document was not uploaded)
- All allocations scale with pairs sold: 25M at 1,000 pairs, 6.25M tokens / 4.5 ETH in the pool, 18 ETH at the opening ratio.
- The conditional 5,000-unit claim vests from day 7 to day 97, which addresses claim timing.
