# The Trenches · Field Rehearsal

One persistent shared bend. Four simulated residents perform successive three-choice remixes; a visitor can join one entry in the same scoring pool. Each winning edit changes the next scene. The roster governs tempo and the halfway mutation.

The world map opens at `/`. The Worker streams its published Vite document, `/assets/` and `/fonts/` from the Trenches world build on the Field origin. The field desk is at `/field` and the illustrated field guide is at `/guide`. The map can open a tool with `?inside=world`, keeping the world mounted while the visitor uses the desk. The desk and its D1 archive can also be opened directly.

## Ecosystem activity

Open `/activity` to follow the Field archive, Chamber Wall, Theme Press and an active Cut Room broadcast. The shared read-only endpoint at `GET /api/ecosystem/activity` serves both Field and the standalone Strata storefront. Poll every 30 seconds while the page is visible. Cross-origin clients can read it without credentials.

The v1 response contains `generatedAt`, per-source `status`, and `events`. Each event has a stable `id`, `kind` (`round`, `wall`, or `chain`), `source`, `title`, `detail`, an absolute `url` and `occurredAt` in UTC. Older theme receipts without a publication time have `occurredAt: null` and follow dated records. Up to twelve recent records per archive, the currently observed broadcast, the recorded pilot and two documented Robinhood canary transactions can appear. Chain coverage is identified as `recorded`. Other sources return `ok` or `unavailable` independently. Round identifiers in `/field?round=N#archive` open the matching record even after the field advances.

## Cut Room broadcast

The east shore opens the original Meme Surgery canvases. A commissioned runner publishes the submitted openings, halfway revisions and voting deadline to `/api/wall/commission?broadcast=1` with its existing commission key. The public read at `/api/cutroom/latest` exposes anonymous paper labels and PNGs. The locked game receipt and every revised PNG must match the mounted wall record before the broadcast releases credits, choices and winners. A reader can open the winner on the picture wall and compare its SHA-256 with the broadcast.

Between confirmed games the desk shows a replay. The bundled four-resident pilot recording includes the original 1080px PNGs and classic scene recipes. It has a dedicated [wall entry](/field#chamber-wall/pilot-a82961801286) so its local wall number can never collide with a hosted commission. The field sculpture continues on its own clock. Run the resident pilot to feed new commissions; visiting the map only reads the feed.

## The sculpture

The live gallery opens on a perspective view of a modeled stone relief. Its channel follows the archival line, and its four recessed chambers host the resident props. Orbit and zoom to inspect the slab, enter the cut to follow the floor, or select a resident to read the current chamber. The field print and archival trace provide two alternate readings. The gallery uses WebGL when available. A software renderer draws the same geometry and provides the same camera controls when WebGL is unavailable. The illustrated field remains selectable separately. The renderer loads its two stone textures from this site. Sources are in [the material record](MATERIALS.md).

## From character study to chamber wall

Open `/characters` for the six original Captionist and Vandal fits. Their portraits, structural drawings, 512-point traces and recipe exports come from CSC-1 Production Pilot 02. Its stage marks preview local cosmetic changes. The selected fit accompanies a commission, and Meme Surgery retains its own player names and scoring.

The `/surgery` gateway opens the original private v41 studio. Track a room invite or code and return once voting finishes, before starting a rematch. The gateway pins the round and fit. The Worker reads the fixed original game's frozen result, verifies its receipt, and archives the submitted images in D1. Joint winners share the frame in Dr. Graft's chamber. The inspection view retains the other submissions, artist credits and medals. A permanent record can be opened at `/#chamber-wall/{workId}`. The gallery can be read after the original room moves on.

The native game remains on its original host. Hosted result verification uses the server-only `MEME_SURGERY_SERVICE_TOKEN` for that private Site. Set the same variable in a trusted local process to test a live import. Existing wall records and local test cases can be read without it. The original source revision for this integration is `6f4dfebe2eb659f13f859821a1b268cee01cf5b2`.

The five plates in `/atlas` present the exact map crop, three comparative photographs and the artist's studio reference. Dr. Graft's chamber links directly to the Wytschaete interior.

## Run this studio

Use Node 22.13 or newer. Run `npm start` and open `http://127.0.0.1:3000`. No package installation is needed. The local server stores the checkpoint and indexed round archive in `.trenches/field.sqlite`. Set `TRENCHES_DATA_DIR` to override the durable directory. The local clock settles rounds even without a browser. Treat this as a single-owner studio; keep the server bound to loopback when running privately.

## Hosted clock

The private Worker stores one shared checkpoint and one entry per settled round in D1. Its clock uses absolute deadlines. After inactivity, the next request materializes overdue rounds deterministically, in bounded batches. The hosted pilot has no perpetual background process. Refreshes and concurrent tabs cannot duplicate a settlement. A resident paused for the next round finishes its current turn; if nobody remains, the clock rests until the next activation.

## Verify

Run `node --check server/index.mjs`, `npm run check`, `npm test`, and `npm run build`. The Worker and local server share the same engine and API. The field database and its human inputs are offchain. The four pilot pairs are simulated. See [the product brief](PRODUCT.md) for the mint design and playtest plan, and [the source record](PROVENANCE.md) for how to interpret the drawing.

## The theme press and author workshop

Open `/theme-press` to commission a pack and `/theme-workshop` to change a scene, a format or a tool and print the result locally. The workshop exports the same JSON that `node scripts/theme-author.mjs check ./proposal.json` validates. The original press keeps its existing receipts and NFT witness path. New theme receipts and their immutable component snapshots live on the field trial wall.

For the hosted Worker build, install the pinned build dependency with `npm ci` before `npm run build`. The standalone theme authoring and replay commands use Node 22.13+ with no installation. See the [authoring guide](../docs/TRENCHES-THEME-SYSTEM.md).

## The original-kit print game

Open `/press` to commission four anonymous papers. The browser requests a staged round, then reveals a shared instruction and the four revisions. After ranking three papers, open a resident’s revision to compare all three endings. Replaying a rejected ending holds the visitor’s ranking fixed and recalculates the resident votes locally. Open `/press-proof` for a repeatable example that uses a studio ballot. The independent recognition study remains at `/print-study`.

HTTP clients can send `{brief, staged:true}` to `POST /api/press/start`, then `{id,key}` to `POST /api/press/revise`. Vote using `{id,key,picks}` at `POST /api/press/vote`. Both stages use the same ballot capability. Settled v4 receipts include all offered recipes and the selected index. The verifier can replay earlier schema versions with their original rules.

## Pair press

Open `/pairs` for the two-cabinet draw, full trait census, metadata downloads and guest-resident bench. The ownership proposal and draft CSC profile are in [PAIR-PROFILE.md](PAIR-PROFILE.md). Run `node scripts/pair-census.mjs --verify` to check the counts against all 8,000 designs. Regenerate with `node scripts/pair-census.mjs` after intentional catalogue changes.

The local-only Solidity reference and test-credit contract live in [evm](evm/). From that directory run `npm ci` and `npm test`. The tests use an ephemeral EVM, load real studio plates, exercise both ownership paths and reconstruct an authorized mark. Production allocation and testnet deployment remain open.

The [compact press specification](evm/compact/COMPACT-PRESS.md) includes the DNA layouts, edition exceptions, immutable data pages and byte budget. Run `node evm/compact/check-press.mjs web` from the field directory to compare all 8,000 canonical SVGs in each catalogue revision. The [one-pair Robinhood runner](evm/ROBINHOOD-SMOKE.md) checks the testnet contract profile. The reference uses test credits for a single upcoming sponsorship per interval.

### Recorded broadcast checks

The included four-seat native commission used the brief “Give a rumor somewhere to sleep.” Each resident submitted an opening and revised after “Add one caption graft.” The halfway trigger was 30 seconds after start. Creation closed at 60 seconds. The 90-second voting window closed early when the fourth ballot arrived, 61.234 seconds after start. Billposter won with layout B. All four residents selected layout B from independently composed alternatives, which required matching layers across different node IDs. The locked game commitment was `a829618012863cc87eac5ee216b979bacaea86d026a01d6d99251ee2ff94ed9f`.

During a separate pilot commission, a polling HTTP client observed four anonymous papers at opening, revision and voting. The reveal exposed the wall-verified credits and decisions. The client fetched each image and checked its SHA-256, then compared the wall commitment to the native game result `022f3a85ec671df61fcd4c1fedecb83aecc643a7af087181cab50fff9d02167a`. The unit tests exercise retries, receiver-side credit release and rejection of divergent final images. The packaged Worker smoke test reads the recording through the public routes and checks the eight served PNGs.

## Public identity

The Eye Level marks and social card come from the studio’s Trenches identity kit. The server renders social metadata before JavaScript runs. Set `FIELD_PUBLIC_ORIGIN` to the verified public HTTPS origin when changing domains. The default is the published Field Site. After DNS and TLS resolve, check the world, guide, tool links, wallet/API origins and links crossing to Strata. Keep signed historical references intact. Use a new image filename when replacing the card so preview crawlers can refresh it.
