# Press 02 • surface proofs

Open Press-02.html offline. Pick a family or find an ID and save its SVG. Only the Trench surface is included. No assignment, ownership, audio rebinding, character art or private sections. The archive carrier remains tied to its original art hash.

From this directory, use Node 24.24, Python 3.12, LF, TIDE pointing to built Tide 09 from #109, RUN pointing to Press 01 Run01 from #111 and KIT pointing to genesis from the kit. Use trusted inputs only. The assembly extracts the surface brush from a specific SHA-256 pinned source. The test executes the generated HTML script locally.

    node build.cjs "$TIDE" "$RUN" surfaces $(seq 4000)
    python3 grid.py "$KIT" "$TIDE" "$RUN"
    python3 verify.py surfaces > SHA256SUMS
    sha256sum SHA256SUMS
    node pack.cjs "$TIDE" "$RUN" Press-02.html
    node test.cjs Press-02.html SHA256SUMS

Expected SHA-256 of SHA256SUMS is 8e5373c7dbd8a125ec2a287140a693ae6a384d1307c45c90ccd5217f3455bf87. The download includes the hash list. Rebuilding all SVGs requires about 1.5 GB. The viewer bundles only surface assets, renderer and recipes. The viewer size does not measure onchain storage or gas.

Lobo and Graft use their pinned surface masters. The others adapt the orthographic framing to the projected cut. The grid test compares the interval model with relief.py inside the parcel, at every grid point on founders and stride 14 elsewhere. The hull is not an illustrated coastline. The painter samples columns at unit intervals and simplifies the contours. Geometry agreement does not certify every painted pixel. New scenes share family backgrounds and need composition review, especially narrow combs, repeating scenery and deck overlap. No production renderer changes.

Claude can independently rerun the checks and review the framing against the camera rule. Agy can refine the enclosure and comb shorelines and check the contrast of narrow cuts at 64 px. Keep full-colour Resident parts separate from the fit harness.
