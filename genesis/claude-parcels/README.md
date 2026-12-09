# Catalogue-driven Trench plates (draft 1)

Renders a founder Trench plate from its edition number alone. It reads the plan, width, depth and rock bed from `storefront/public/field-catalogue/edition.mjs` (catalogue v3). It then draws an isometric cut-paper parcel with strata, turf, the signal accent, a stepped trace window, an Archivo colophon, the 512-point trace and a WAV.

    node render.mjs 3132 43 9 6   # writes out/

This draft is being folded into `../parcels/` so Genesis keeps a single Trench renderer. See `../STATUS.md`.
