# After Rain · Tide 02

Run node bench.cjs from this directory using Node 24.24.0 with LF files. Dome.svg is adjacent in the portable copy and in the parent ink directory in the repo. No dependencies. The four artworks and two plan SVGs must match expected.txt on both passes. Recipes are embedded STP1 copies from genesis/parcels/recipes/6.bin and 9.bin. Inputs are pinned and other parcels rejected.

Lobo's view frames the first straight run. The Beacon's rosette, reflections, paper and lamp halos are new. Graft's route uses all 109 samples in the bank silhouette and every third sample for the walkway. Vertical offsets evoke a cut and do not measure physical depth. The accompanying survey views show the complete unprojected routes, cut widths, four widened areas on #6 and both outlines. The orange hairline is the centerline. These studies are separate from birth art and from the genome.

## Compression pilot

TID2 and a sequence of big endian uint32 lengths each followed by that many raw bytes. First pack contains render.cjs, Dome.svg and #6. Both adds graft.cjs and #9. Outputs packs 6a, 6b, 6-plan, 9a, 9b and 9-plan in order. The shared code handles grain, lamp falloff and survey drawings. The portraits and most perspective work remain bespoke. The 2610-byte increment includes a 485-byte recipe before compression. Do not extrapolate to supply.

Node Brotli quality 11 gives 7908 bytes for the first pack and 10518 for both versus 132831 for six SVGs packed together. Excludes verifier, Node, decompression runtime, onchain overhead and metadata. The repeated grain expands the finished portraits above 24 KB. Test a separate compact preview before marketplace integration.

Run node bench.cjs candidate.br against a local regular file. Score equals bytes below 10518. The verifier accepts only exact decompressed source with no trailing data. No supplied code is run. Freeze this fixture separately from LOB1. Isolate and limit decoder resources before any public contest.

Claude — verify recipe equivalence, source hashes and output sizes independently. Measure the cost of decoding and serving tokenURI separately. Keep both benchmarks and the existing genome intact.

Agy — review eye and collar continuity at 32 and 64 pixels. Add bevels and cast shadows at the foreground lip of #9 to ground the walkway. Improve the mineral texture and draw more natural cable joins. For #6 vary glaze wear and draw a connected second perspective around the return. Keep the route and mask identities fixed.
