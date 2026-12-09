# Strata Market

[Storefront](https://strata-market.z3c4.chatgpt.site) · [Trenches world](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/) · [Market desk](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/market) · [Activity](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/activity)

Strata is the collector-facing companion to the world of The Trenches by MrG. Its design adapts the supplied Strata storefront study. Collectors can search the 4,000 edition designs, compare their ground plans and reliefs, follow the resident and site references, and inspect a signed print from the archived local rehearsal. The 4,000 edition numbers refer to catalogue designs. Robinhood token IDs, public orders and recorded local wall history are shown separately.

The two Robinhood mainnet specimens have their own records. Only the Trench is transferable. The Resident is wallet-bound. Buying, listing and making offers take place on the item's OpenSea page when the venue offers those actions. The storefront never requests a signature, sets a reservation, collects ETH or supplies an unverified order price.

## Running the storefront

The source is in `public/`. All fonts and images are local. `npm run build` copies the static site into `dist/`, which can be served at any origin. No package installation is needed. A link such as `/?edition=3003` opens a specific design. The local render and print notices are in `public/assets/`.

Run `npm run check` and `npm test` in the Trenches repository's `storefront/` directory. The test compares all 4,000 plans with the sibling Field source, checks bound and transferable handoffs, and verifies the two mainnet images and the archived print against their recorded hashes. In independent checkouts use `node scripts/verify-catalogue.mjs /path/to/field/web`.

## Coordinating releases

The Field owns the edition catalogue and the public activity API. The storefront pins four unmodified Field modules in `public/field-catalogue/` so browsing works if the Field is offline. For a geography or pigment change, copy `edition.mjs`, `edition-pigments.mjs`, `source.mjs` and `kenan-study.mjs` from the revised `field/web/`, regenerate any affected featured renders, then rerun the comparison before shipping both sites.

Both sites display the same read-only activity service at `/api/ecosystem/activity` on the Field origin. The market reads that endpoint once a minute while visible. The Field channel refreshes every 30 seconds. Current ownership, lock status and token artwork are read on demand at `/api/ecosystem/canary/trench` or `/api/ecosystem/canary/resident`. It reads all three values at one Robinhood block. Stored images identify their original block and remain available when the RPC is down.

The 3D world's sidebar and Trenchworks edition links live in the [world source](https://github.com/introducingai/archipelago). The Field, storefront and edition generator live in [The Trenches](https://github.com/introducingai/trenches).

## Public identity

Strata retains its signature. The Genesis catalogue uses the artist’s Eye Level collection wordmark, and link previews use the studio’s Strata landscape card. Set `STRATA_PUBLIC_ORIGIN` to the verified HTTPS origin at build time to publish its canonical and social URLs. After a domain change, check cross-site navigation, the Field API and its CORS policy, and wallet links. Keep signed historical references intact. Change the image filename when replacing a card to refresh social caches.
