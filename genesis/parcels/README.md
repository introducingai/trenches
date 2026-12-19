# Genesis cut-paper parcels

The canonical work is the UTF-8 byte sequence in `plate.svg`. The wallet thumbnail is a convenience rendering and is excluded from the artwork identity. Neither a browser nor a picture of the plate is an input to the canonical rebuild.

From the kit root with Python 3.10 or later:

```sh
python3 parcels/render.py parcels/recipes/3132.bin outputs/trench
python3 parcels/render.py parcels/recipes/43.bin outputs/comb
```

The compact **STP1** record contains all per-edition geometry. Integers are little-endian. Bytes 0–3 are the ASCII magic. Bytes 4–5 encode the catalogue edition. Bytes 6–10 hold the family index, footprint vertex count, compressed centerline vertex count, slot count and window count. All remaining values are signed 16-bit coordinates in 1/4096 model units, in this order:

1. Outer relief, route radius and excavated depth.
2. Each footprint vertex and each centerline vertex as (x, z).
3. Each slot as (ax, az, bx, bz, radius).
4. Each window as (cx, cz, width, height).

The source numbers are **99 bytes** for #3132 and **123 bytes** for #0043. A shared reader projects the sheets, sets the type and samples the visible boundaries. The 2,048-byte XY table, the complete SVG, the envelope and the WAV are derived outputs with their own verification hashes. The shared renderer and house alphabet are additional costs common to both editions. An onchain release would still need to publish its shared code and parameters under a verified release policy.

`extract.mjs` and `catalogue/` are source provenance for the recipes. Node can regenerate them with `node parcels/extract.mjs`. The extractor simplifies an edition's 168-sample path to its corners before signed quantization. Independent testing at 9,711 raster-grid centers per edition found zero classification differences between the original catalogue geometry and these compact parameters. The five comb slots cite the Bursledon sampling study; the enclosure cites the West End of the Greater Cursus. Their arranged scale, display depth and coloured bands are studio decisions.

The tracer uses a small integer coverage grid of the visible vector sheets, then tours their colour boundaries. Decorative hatching, the frame and typography stay outside the signal. The window reuses the resulting 512 signed little-endian XY pairs so the signal never depends on rendering the final SVG back to an image.
