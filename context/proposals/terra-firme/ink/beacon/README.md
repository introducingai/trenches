# Lobo and The Beacon · studio proof 01

Run from this directory using Node 24.24.0 with LF source files. Run node bench.cjs to regenerate both SVGs, bench.json and beacon.br. No npm dependencies. The Dome master lives one directory above or alongside the script in the portable edition. The embedded STP1 input is genesis/parcels/recipes/6.bin at 398d6fd79fcb9d090a3001baee977c99cc0a5b9e.

This is a new illustration. The scene frames the first run of #0006. Perspective, surface station and lighting are authored for this view. The parcel remains authoritative for the full plan. No pairing or Resident state enters the scene. Keep the existing genome and production renderer unchanged.

## Storage experiment

LOB1 is ASCII LOB1 followed by three uint32 big-endian length-prefixed byte strings in order, render.cjs, Dome.svg, then the raw 145-byte recipe. SHA-256 4d740840ffb5bd2196374eee00d746bd13504d6dfec28dcfe9e445aae4fe4cec. Raw 18408 bytes, gzip 8294, Brotli 7170. Separately compressed SVGs total 81454 bytes with Brotli. The pack assumes a trusted external Node runtime and decompressor. It excludes tests, contract overhead, metadata and display costs. It cannot directly serve tokenURI. The 145 bytes alone are insufficient to reconstruct this artwork.

## Proof Miner · offline challenge

Run node bench.cjs candidate.br on a local regular file. Submit one Brotli stream that decodes to exactly LOB1. Smaller wins. Equal size ties. The verifier never runs submitted code. It bounds output and checks exact contents and consumed length. Tests cover corruption by substitution, truncation and size limits. Pin the runtime and isolate the decoder with time and memory caps before accepting public submissions. A future compute round needs separate reproducible timing, peak memory and output hash checks across multiple parcels. No reward or live integration here.

## Review

Claude — compare against the full #0006 plan, verify source and output hashes independently and price the EVM-native path separately. Check the size of tokenURI and actual marketplace rendering before adopting any budget. Try a second parcel to isolate shared and marginal cost.

Agy — compare the eye planes, pleat edge, neck shadow and film perforations at full size, 64 and 32. Redraw the tile flower with negative space and broken glaze, add restrained paper tooth and reflected lamp light. Keep the turn and both eyes. Preserve the rectilinear cut. Return layers and a comparison before expanding to Graft.
