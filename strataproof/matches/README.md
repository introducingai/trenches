# Strata Proof match desk

Build the full research site with `node round2/build.mjs` from the StrataProof project root. The preceding press, film and photo kits retain their original digests. The match desk at `/proof/matches` exposes the working charter, results, replay kit and initial briefs. From the root, run `node --test matches/ops/runtime.test.mjs` for the scheduled campaign.

The static first-match kit contains the frozen solvers, suite, corpus and both readers in `first/`. Its README lists the two independent pins and the exact offline commands. The public-data capture is for a single studio-operated match. External operator reproduction and authorized release adoption are separate stages.

The durable press campaign serves `/api/proof/fleet`. Its rules and seven modeled commissions are publicly frozen. The unattended caller reads status, requests a due commission, then independently replays the recorded result using the pinned original engine. Per-commission receipts live in the bound object store and remain readable at their SHA-256 paths. A missing store or failed write is an error. The live view never falls back to fictitious jobs. See [operator notes](ops/README.md).

Edit `charter.md` to revise the working charter. Regenerate its accompanying HTML fragment from the StrataProof root:

```sh
python3 - <<'PY'
from pathlib import Path
from hashlib import sha256
from subprocess import check_output
p = Path('matches/charter.md')
html = check_output(['pandoc', '--from=gfm', '--to=html5', '--wrap=none', str(p)])
Path('matches/web/charter-body.html').write_bytes(b'<!-- ' + sha256(p.read_bytes()).hexdigest().encode() + b' -->\n' + html)
PY
```
