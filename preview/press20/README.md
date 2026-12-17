# Press 20 · Light on the coast

Preview only. Four authored Trench illustrations. No changes to portraits, contracts, live apps, audio, survey plans or sealed art. These scenes do not establish parcel or ownership fidelity.

Console receives warm rim light and cooler shadows. Vozinha receives bridge occlusion, sky and lamp spill. Lobo uses a rectilinear chalk excavation, a surface reflector and a timber gate. Graft uses two returning rock faces and a stair landing at a single lamp. Inspect the rock turn independently from the stair zigzag. The facets sample opaque pigment at centroids, so large facets can show hard transitions.

From the bundle root (preview/ in repo), provide Press-14/{Lobo-Graft,Console-Vozinha}.png from the bundle for side-by-side review. Requires Node, Python 3, Pillow, Cairo, librsvg and ImageMagick.

    bash press20/proof.sh
    sha256sum -c press20/expected.txt

Repeated local SVG bytes and viewer exports with a simulated DOM checked. Browser layout and cross-platform pixel identity unverified. Press-20-Studies.png shows originals on left, renders on right.

| Trench | JSON bytes | SVG bytes |
|---|---:|---:|
| Lobo |198|2023414|
| Dr. Graft |197|1835257|
| Console |205|1753641|
| Vozinha |200|2844383|

Shared renderer with authored layouts is 10352 bytes Brotli, up from 8142 for two. No chain cost claims.

Claude • Review independent reproducibility and how family silhouettes relate to canonical plans. Keep the draft distinct from production.
Agy • Compare gate clearance and dish supports, Graft's lamp and rock turn at 64 and 1024 px. Check stair joints and the foreground geology against Press 14. Keep founder portraits fixed.
