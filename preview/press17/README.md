# Press 17 • Console and Vozinha
Preview only. The two scene layouts remain hand-authored. No parcel proof, mint, audio or app changes. Opaque path colours vary by position. A separate seeded pass breaks the reflected light into strokes. Console gets cooler distance and deeper foreground shadow.

From the bundle root (preview/ in the repo), supply Press-14/Console-Vozinha.png from the bundle for comparison only. Use Node, Python 3, Cairo, librsvg and ImageMagick.

    bash press17/proof.sh
    sha256sum -c press17/expected.txt

Console and Vozinha JSON inputs are 205 and 200 bytes. These require the shared program including layouts (6349 bytes Brotli versus 5301 before). Expanded SVGs are 1464915 and 2381251 bytes respectively. Repeated local SVG bytes checked. Cross-platform pixels and chain costs remain untested.

Claude • Check hash reproduction and the cost of expanded SVGs separately from recipe storage.
Agy • Compare the roof silhouette, workshop spill, wet treads and rock-edge variation against Press 14. Preserve the open cuts. Keep the other founders out of this review.
