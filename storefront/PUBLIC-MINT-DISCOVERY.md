# Registering a mined Trenches public mint

The Field indexes ERC-721 Transfers from each registered contract. A reservation alone produces no holding. A successful pair mint emits the Trench Transfer. Its token ID is the lookup key for the locked Resident and the Trench’s Desk. Genesis keeps its existing registration and cursor. The new profile has its own ID, chain-and-contract database row, and scheduled job. No database migration is needed.

| Owner | Activation checkpoint |
| --- | --- |
| Release operator | Mine the reviewed public mint creation on Robinhood testnet, chain 46630. Keep its original unsigned creation request, successful receipt, canonical block, deployed Trench and Resident bytecode, child Resident address, frozen catalogue address and digest. Record the runtime digests as SHA-256 of the actual decoded bytes. The catalogue digest comes from its contract. Wait at least 12 successor blocks. |
| Independent reviewer | Compare the unsigned constructor data to the reviewed build, compiler and exact sale/rights settings. Verify the pins with the command below. Store the approved public profile in `storefront/public/trenches-public-mint.json` in a reviewed release. The file contains JSON `null` before registration. |
| Field operator | Release the reviewed reader. Set `STRATA_PUBLIC_MINT_PROFILE_JSON` to the identical approved public JSON and `STRATA_PUBLIC_MINT_INDEX_ENABLED=true` in the Field runtime. The serving path uses the keyless Robinhood public RPC. The offline verification command alone accepts an optional operator-provided HTTPS archive endpoint in `STRATA_PUBLIC_MINT_RPC_URL`. Activate the same-named GitHub Actions repository variable and dispatch `Refresh registered public mint` from the default branch. Its scheduled runs use their own GitHub identity and bounded scan. They cannot write the Genesis cursor. |
| Storefront operator | Release the same reviewed JSON alongside the portfolio. Check that the confirmed Trench/Resident pair belongs to the buyer at the recorded block and both addresses match the release. A keyless birth is valid. |
| QA | After minting at least two token IDs, wait for the index to advance beyond their receipts. Check the second ID over the existing discovery endpoint and the pair reader below. Transfer a Trench, wait for the next indexed checkpoint and verify old/new wallets, linked Desk, locked Resident and cleared active key. Save the mined receipts and the matching block/hash for each check. |

Use this **template** after substituting the actual public receipt and reviewed bytes:

```json
{
  "id": "trenches-public-mint",
  "chainId": 46630,
  "address": "<public mint contract>",
  "resident": "<resident child contract>",
  "catalogue": "<sealed catalogue contract>",
  "deploymentBlock": "<decimal creation block>",
  "deploymentTx": "<0x-prefixed creation transaction hash>",
  "blockHash": "<canonical creation block hash>",
  "creationDataSha256": "<0x-prefixed SHA-256 of decoded unsigned creation calldata>",
  "codeHash": "<0x-prefixed SHA-256 of the deployed mint runtime bytes>",
  "residentCodeHash": "<0x-prefixed SHA-256 of the deployed resident runtime bytes>",
  "catalogueHash": "<on-chain catalogueHash()>"
}
```

```sh
node field/scripts/verify-public-mint.mjs pins.json reviewed-unsigned-creation.json
```

The verifier reads the mined receipt and canonical block, matches the reviewed creation bytes, both deployed runtimes, parent/child links, sealed catalogue commitment and Strata reader revision. It prints the independently checked public pins and readback block. The refresh job repeats the deployment checks before advancing a cursor. The Field only scans its approved contract's Transfer logs and accepts the job identity specific to this collection. The chain remains the source of ownership.

Read back the rehearsal using public values only:

```sh
base=https://the-trenches-field-rehearsal.z3c4.chatgpt.site/api/ecosystem/ownership
curl -fsS "$base/health"
curl -fsSG "$base" --data-urlencode "collection=trenches-public-mint" --data-urlencode "holder=$BUYER"
curl -fsSG "$base/pair" --data-urlencode "collection=trenches-public-mint" --data-urlencode "tokenId=$TOKEN_ID" --data-urlencode "block=$INDEXED_BLOCK"
```

A holder response contains candidates. The per-token reader pins all calls to the indexed block, verifies the specific token’s owner, paired Resident ID, locked custodian, Desk binding and controller, plus both optional key commitments. The portfolio counts only confirmed pairs. If the cursor advances between calls, repeat discovery and pass its new block. An unavailable or inconsistent RPC or a reorganization leaves a pair unconfirmed. ERC-1898 calls require the canonical index block hash. A bounded cache shares identity checks across reads at that block. The Worker limits public mint traffic to 300 upstream calls per minute per isolate and backs off for a minute on HTTP 429. This is not a distributed account-wide quota. Before activation test rate limits under expected traffic, cache behavior and latency on the actual Field service. The portfolio does not certify image bytes; the mint release’s independent Strata recovery CLI verifies those.

Run `node --test field/server/public-mint-profile.test.mjs` and `npm --prefix storefront test` for the disabled-profile, registration, multi-token custody and storefront fixtures. The committed null manifest produces no additional holder requests.
