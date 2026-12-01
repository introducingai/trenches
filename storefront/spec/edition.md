# Read a Trench edition

## Story: Inspect a layer from a shared link

A visitor can open a ground plan for any catalogue edition. Edition 3 also has a signed local replay from Captionist 852 in round 2. Each layer link selects the corresponding artwork, caption and download. A wallet cancellation or account change preserves this selection.

```quint
type Layer = Ground | Plan | Print
type Reader = { edition: int, layer: Layer }
pure def canSelect(r: Reader, target: Layer): bool =
  r.edition >= 1 and r.edition <= 4000 and (target != Print or r.edition == 3)
pure def select(r: Reader, target: Layer): Reader =
  if (canSelect(r, target)) { ...r, layer: target } else r
pure def alwaysPrintHasReceipt(r: Reader): bool = r.layer == Print implies r.edition == 3
```

## Story: Return to the catalogue

Filtering by craft and advancing a page before opening an edition preserves both settings on browser Back. Switching the artwork view does not add an intervening history entry.

## Story: Check availability

Every Genesis plan is labelled pre-mint. The separately issued Robinhood canary has its own market link. A visitor can inspect all artwork with a disconnected wallet.
