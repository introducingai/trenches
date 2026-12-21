# The Trenches · Press 74

**Can a work leave the studio, collect an answer and come home?** This directory is a portable pilot. The [product brief](../../context/proposals/press-74.md) separates decisions, user direction and experiments.

## Start with the sound

From this directory, with Python 3.9+ and Node 24, use fresh output directory names.

```sh
python3 -B reader/replay.py reader/First-duet.json --answer 43 9709 --out reply
node roundtrip.mjs reply
node projects.mjs cuts
node rehearse.mjs practice
node culture/evaluate.mjs
python3 -B check.py
```

1. Listen to `reply/take-01.wav` then `take-02.wav`. Dr. Graft's last note begins the second take. A different publisher can pick their own room. See [the reader instructions](reader/README.md) for the full pitch table and how to bind a JPEG. The roundtrip command tests the specific reply above using the original JS and exporter.
2. Look at `cuts/editor-notes.json`. It supplies the framing, source references and intended visual gag. In the existing Press 73 studio choose **Projects → Open file** and load `cuts/Archivist-en.json` or any of the other five projects. All elements can be edited. The original editor draws stock layers. The bespoke art direction still needs a maker. [Culture](culture/README.md) describes the fictional example and editorial control.
3. Run the tests. The basic run needs no network or packages. EVM cases skip if dependencies are missing. Use the complete command below to require them. The demo directory, model CLI and paid scout are separate. Tests use fixtures. No service credentials are needed.

## The private rehearsal and the public control

`node rehearse.mjs practice` produces four fictional source packets and 24 editable projects, with no model call. It also writes two language versions of [a studio-directed response](badge.mjs) under `practice/badge`. In the original badge project all 41 layers are text, ink or geometric marks. The employee’s portrait becomes a crosswalk test. Compare this with the stock first draft to see the actual visual invention still missing from the card engine. Keep this example out of any blind test that uses the same prompt.

With authorized access to the original studio HTML, `node rehearse.mjs private-practice /path/to/Meme-Surgery-73.html` also creates `private-practice/Meme-Surgery-74.html` locally after checking the original digest. Open that copy offline. **X inbox → Edit badge** loads the 41 layers. Private media is excluded from this repository. Keep the rehearsal private and obtain rights before any public use.

## Full reproduction

Use an isolated directory outside this tree for EVM dependencies. Tested here with Node 24.24, solc 0.8.30, ethers 6.15.0, ganache 7.9.2 and, for the acoustic rebuild only, NumPy 2.3.5 with SciPy 1.17.0 in the active Python environment. Install those packages in your own environment first. For example on a POSIX shell with recent Python and Node already installed, use

```sh
tools=$(mktemp -d)
npm install --prefix "$tools" --ignore-scripts solc@0.8.30 ethers@6.15.0 ganache@7.9.2
python3 -m venv "$tools/venv"
"$tools/venv/bin/python" -m pip install numpy==2.3.5 scipy==1.17.0
NODE_PATH="$tools/node_modules" REQUIRE_EVM=1 "$tools/venv/bin/python" -B check.py --geometry
```

The check unpacks four STP1 inputs and an XY trace from `inputs.json` to a temporary directory. With `--geometry` it recompiles the modal table and compares the entire room module to the studio digest. Library versions and numerical backends can affect the solve. Replay uses the frozen registry and integer arithmetic. The solver assumes three metres per unit, an enclosed void, and a simplified acoustic model. It cannot certify real acoustics.

The local run passed 9 Python cases and 39 Node cases including the EVM tests. The geometry rebuild matched. A distinct Python implementation and the original JS agreed on both 1,382,444-byte WAVs. Tests include artist-independent continuations, false media claims and swapped covers. These are same-team tests. External replication and security review are outstanding.

## What is here

- `press73/` contains unchanged, selected code from the private studio. `origin.json` lists exact SHA-256 digests, including identifiers for the earlier private build, the cover export and first WAV. Shared code covers canvas controls, layer validation, eight voices, story selection, CT nominations, a read-only scout, a model adapter, acoustics, cue logic and export. `press73/Examples/Scouts-demo.json` is synthetic. Public tests need no paid feed.
- The four original [writing techniques](culture/cards.json) drive [the canvas adapter](projects.mjs). The source list in the scout is an example. Reviewers supply the approved story and basket. No background ingestion or training is implied. This adapter returns editable compositions with captions. It cannot infer or draw every object in the brief.
- [Replay](reader/replay.py) and [cover records](reader/cover.py) are offline tools. `forks/` contains a [branching Solidity study](forks/README.md). A claim, a successful local replay and a trusted witness are three distinct events. File availability and permission are separate again.
- This subset deliberately omits the host, user files, template images, private feed, remote environment and live account state. The editor modules document the import path. The complete studio remains a separate build. Anyone can still generate layer files, regenerate the music, test the registry and add a reply with the code in this directory.

No application routing, live balances, mint configuration, sale terms, canon, artist rights or published edition changes. Do not use experimental contracts to take funds.
