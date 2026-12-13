# Strata · Winning Print v2 conformance

An independent Python reader and the reconstructed Solidity press agree on all **112 recipes**. The 73 accepted recipes produce identical SVG bytes. The 39 rejected recipes produce the same four-byte custom error. The public test input preserves the original 110 recipes as one immutable file and adds two reviewer probes in a second file.

| Evidence | Result |
| --- | --- |
| Archived Captionist #0852 | 109 recipe bytes produce 3,450 SVG bytes. The independent command-line output compares byte for byte with both the archived SVG and the reviewer’s supplied regeneration. SHA-256 `f7e0df99fd0605b57ea593a1b63e3c5ee561a28150259c60d892f9264cd03dab`. |
| Original 110 recipes | 72 identical SVGs and 38 matching error selectors. They cover all 64 blocks, cut transforms, inks, papers, ASCII limits, box geometry and layered failures. |
| Extra `0x020900` | A zero layer count takes precedence over unknown paper nine. Both implementations return `InvalidRecipe()` (`0x7b776f4c`). The original also tested this precedence with `0x02ff00`. |
| Extra lettering `{x}{ink}` | Both implementations insert eight literal ASCII characters. The resulting 1,526-byte SVG has SHA-256 `b44cfa0828d42ebbfd706043009584d08ed3509dbc43cfe3b0facd90237c75e9`. |
| Other proposed edge cases | Text touching a cut succeeds, either overlap order fails, and two overlapping cuts succeed. All-text, bottom edge 241 and a trailing byte each return `InvalidRecipe()`. Bad ink plus a bad tag yields `UnknownInkOrCut()` (`0x41d99922`). A separate bad-tag/zero-block diagnostic gives `InvalidRecipe()` in both readers. |

## Reproduce

Use Python 3.12, Node.js and npm. From this directory run the following in a shell. Ganache creates an ephemeral Shanghai EVM in the process and uses no endpoint, wallet or chain credentials.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npm install --ignore-scripts --no-audit --no-fund
.venv/bin/python -I -B tests/check_reader.py
npm test -- "$PWD/.venv/bin/python"
.venv/bin/python -I -B readers/winning_press.py spec/Winning-Print-Press-V2.txt vectors/legacy-v3.json
cmp captionist-0852.regenerated.svg vectors/legacy/captionist-0852.svg
```

The EVM verifier pins the compiler, compiles the three original Solidity source files and checks both deployed runtime hashes. It then compares the whole accepted byte string from `render(bytes)` against the Python result, as well as the length and SHA-256 recorded in the vector. For every rejected input it checks the complete Solidity revert data against the selector computed from the independent reader’s exception. Each call is pinned to the local deployment block. The scope is the historical press and this corpus. Collection-level discovery, council verification, a public-network deployment and marketplace indexing are separate checks.

## Provenance and versions

| File | Origin or role |
| --- | --- |
| `spec/Winning-Print-Press-V2.txt` | Original published profile, 34,329 bytes, including its final LF. Part-6 file SHA-256 `4a3ccc9612f16d143efa5003418f2a522145779ee016e7f12e564e03f5b5488a`. Its table of 64 blocks and literal templates is sufficient to render the press independently. |
| `spec/ERRATA.md` | Clarifies check order and one-pass literal insertion following the reviewer’s questions. |
| `readers/winning_press.py`, `reference/independent-report.md` | Unmodified uploaded reader and original reviewer report. Reader SHA-256 `85c675537991ea03273c582533ab88b7c93108ebb31bd013925382de657936b9`. The original report predates the Solidity comparison documented here. |
| `vectors/original-110.json`, `vectors/probes-2.json` | All original byte inputs and expected outputs, plus the two explicit additions. Original corpus SHA-256 `2c26e76b3ad88e3ce7a22a6762f37bebad28cd7b5dbbd0ec76d2096c81cda71e`. |
| `vectors/legacy-v3.json`, `vectors/legacy/captionist-0852.svg`, `spec/captionist-challenge.json` | Archived local rehearsal and its section, together with the published challenge. |
| `evm/`, `spec/profile-binding.json` | Original Solidity and local chain-31337 reference binding. Renderer Keccak-256 `0x3616337f584121d46cb71983fcbcabfe6e6688dd8327a90cdba8f30c5e3384cb`. Page Keccak-256 `0xc60f2ef696e737e2aa18c3e51a7a449b7fa909593c8ccfcb395b191f7c245578`. The legacy contract committed the press runtime. The 0.3 part-2/5/6 descriptor was reconstructed later. |

The original press and plate sources are from `introducingai/trenches` at `944e3e986503e704a34f4cd719b74fecabb6ed48`. Attribution and license accompany the files. [Original press](https://github.com/introducingai/trenches/blob/944e3e986503e704a34f4cd719b74fecabb6ed48/nft/contracts/RecipePressV2.sol)

`reference/Strata-1-Reader-Spec-0.3.md` contains the proposed revisioned historical reader interface, and `reference/Strata-Whitepaper-0.2.md` describes the medium. The separate `reference/Trenches-Genesis-Terms-0.4.md` contains draft project terms. Its token clauses are superseded: on 10 December 2026 Mr G decided there is no fungible token and moved Genesis to HyperEVM (Terms 0.5 pending). Its 1,000-pair example issues 25M units and budgets 6.25M units and 4.5 ETH for the pool, giving an 18 ETH valuation at the opening ratio. The conditional 5,000-unit claim per eligible Trench starts vesting after day 7, reaches full vesting at day 97, and has a day-180 withdrawal deadline. These illustrative figures assume the sale prices and activation conditions in the terms.
