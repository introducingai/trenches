# Frontend refinement — 2026-12-01

Phase 1 is a bounded usability patch, not a completed redesign. Instagram references were unavailable; Alex-specific attribution has not been verified.

## Product direction
- Trenches: keep the world and artistic identity; make world navigation, resident selection and Cut Room entry consistent. One primary live round action; archive and human studio remain explicit secondary destinations.
- Strata: keep independent blue geological identity and artwork-first marketplace. Show verified provenance, ownership and network state; never imply a listing or verification that is not established. Preserve account and protocol routes at every breakpoint.
- Cut Room: canvas first, visible undo/redo and layer tools, searchable material bank, keyboard and touch parity, explicit save/submission states. Preserve scene serialization and deterministic print proofs.
- PumpDeck patterns to investigate: primary table entry, read-only recovery when status is incomplete, isolated practice entry, clear payment/wallet status. Do not import Solana-specific financial logic.

## Acceptance gates
- Field: node --check server/index.mjs; npm run check; npm test; npm run build.
- Storefront: npm run check; npm test; npm run build.
- Cut Room: npm run lint; npm test (includes build, round tests, rendered HTML and print tests).
- Browser checks: 360/390/768/1024/1440 widths, keyboard-only navigation, reduced motion, touch selection and layer manipulation, reload during draft, transient network failure, deadline submission, wallet cancellation and wrong network. Compare canonical print output before/after. No production deployment before verification.
