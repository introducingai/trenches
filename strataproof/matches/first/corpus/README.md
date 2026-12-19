# Match 01 photographic holdout

These three RGB8 images come from documented photographs in scikit-image 0.25.2. The corpus custodian prepared one new seeded selection from each original without evaluating the entrants or disclosing the selections to them before their rules and code froze. The original PNGs are public, so this is a studio holdout on new crops. Future generalization claims need new unpublished selections or works.

The manifest lists each source URL, photographer, rights reference, source SHA-256, crop geometry and expected RGB SHA-256. Identical source bytes were retrieved from both the release-tagged repository and its PyPI wheel. To reproduce, download the three source PNGs listed in the manifest under their original names into one directory and run `python3 rebuild.py /path/to/pngs` with Pillow available. The shipped RGB8 references allow offline scoring without Pillow or the original PNGs.

For each image the sampling map takes RGB bytes at `(x + stride × column, y + stride × row)`. It performs no interpolation. The 32-byte seed was drawn once before testing. SHA-256 of the seed bytes, ASCII slash and image ID selects the two legal starting coordinates using 64-bit unsigned big-endian reads at offsets zero and eight. The two residues are taken modulo the available source extent in each direction.

The SHA-256 of the literal bytes of `manifest.json` is the corpus commitment. It binds all three released pixel hashes, selections and credits. The seal/reveal timings are operational records and depend on the custodian, not a public randomness beacon or an independent timestamping service.
