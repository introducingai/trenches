# Genesis testnet rehearsal: HyperEVM Testnet (998)

A full rehearsal of the paid mint with three founder pairs: Trenches #3132, #0043 and #0009, and Residents Console (744), Graft (1) and Vozinha (3). Nothing here has mainnet value. The helper only prepares unsigned transactions. You sign each one with your own testnet wallet.

## 0. One-time setup (about 10 minutes)

1. Install Foundry (`curl -L https://foundry.paradigm.xyz | bash`, then `foundryup`) and `jq`.
2. Make a dedicated testnet wallet: `cast wallet new`, then `cast wallet import trenches-testnet --private-key …`. Fund it with test HYPE from the HyperEVM testnet faucet.
3. **Enable HyperEVM big blocks for the studio deployer wallet (signed by you locally — no agent ever signs or touches keys).**
   - Small blocks carry 2–3M gas (~1 s); big blocks carry 30M gas (~1 min) and are required for studio deploys (`desk`, `revisions`, `catalogue`, `next-art`, `press`).
   - **Prerequisite — the deployer address must exist on HyperCore first.** Funding HYPE on HyperEVM alone does not activate a HyperCore account. Claim testnet USDC on HyperCore for the same deployer address (for example from the Hyperliquid testnet faucet at `https://app.hyperliquid-testnet.xyz/drip`, or by receiving a small HyperCore transfer).
   - **Switch on big blocks** by submitting the signed HyperCore action `evmUserModify {"usingBigBlocks": true}` from your own machine using the official `hyperliquid-python-sdk` (decrypting your local Foundry keystore in memory; for mainnet later, replace `constants.TESTNET_API_URL` with `constants.MAINNET_API_URL`):
     ```sh
     python3 -m venv /tmp/hl-toggle && /tmp/hl-toggle/bin/pip install -q hyperliquid-python-sdk eth-account
     /tmp/hl-toggle/bin/python - <<'PY'
     import subprocess
     from eth_account import Account
     from hyperliquid.exchange import Exchange
     from hyperliquid.utils import constants

     key = subprocess.check_output(["cast", "wallet", "decrypt-keystore", "trenches-testnet"], text=True).strip().split()[-1]
     exchange = Exchange(Account.from_key(key), constants.TESTNET_API_URL)
     print(exchange.use_big_blocks(True))
     PY
     ```
   - **Verify** that HyperEVM sees the flag (`"result": true`):
     ```sh
     curl -s -X POST -H 'content-type: application/json' \
       -d '{"jsonrpc":"2.0","id":1,"method":"eth_usingBigBlocks","params":["0xYOUR_TESTNET_ADDRESS"]}' \
       https://rpc.hyperliquid-testnet.xyz/evm
     ```
     `prepare.mjs` queries `eth_usingBigBlocks` automatically and fails early if the deployer is still on small blocks.
   - **Switch back to small blocks after step 3 (deploying `press`) finishes.** The flag persists on the HyperCore user, so leaving it on makes every later transaction from that wallet wait up to ~1 minute. Run the same snippet with `exchange.use_big_blocks(False)` and re-run the `curl` check above to confirm `"result": false`:
     ```sh
     /tmp/hl-toggle/bin/python - <<'PY'
     import subprocess
     from eth_account import Account
     from hyperliquid.exchange import Exchange
     from hyperliquid.utils import constants

     key = subprocess.check_output(["cast", "wallet", "decrypt-keystore", "trenches-testnet"], text=True).strip().split()[-1]
     exchange = Exchange(Account.from_key(key), constants.TESTNET_API_URL)
     print(exchange.use_big_blocks(False))
     PY
     ```
4. From the repository root: `cd nft && npm ci && cd ..`
5. Copy `config.example.json` to a folder **outside** the repository, for example `~/trenches-rehearsal/config.json`. Keep `"network": "hyperevm-testnet"`, set `payer` and `revisionSteward` to your testnet address (or to the testnet Safe once it exists), set `artManifest` to the absolute path of `nft/launch/rehearsal-genesis/manifest.json`, and `rightsFile` to the absolute path of `rights.txt`.

```sh
export TESTNET_RPC=https://rpc.hyperliquid-testnet.xyz/evm
export CFG=~/trenches-rehearsal/config.json
prep() { node nft/launch/prepare.mjs "$@" "$CFG" > /tmp/unsigned.json && jq 'del(.data)' /tmp/unsigned.json; }
create() { cast send --rpc-url "$TESTNET_RPC" --chain 998 --account trenches-testnet --create "$(jq -r .data /tmp/unsigned.json)"; }
call() { cast send --rpc-url "$TESTNET_RPC" --chain 998 --account trenches-testnet --value "$(jq -r .valueWei /tmp/unsigned.json)" --data "$(jq -r .data /tmp/unsigned.json)" "$(jq -r .to /tmp/unsigned.json)"; }
```

Before every signature, read the printed `network`, `chainId`, `currency`, `requiresBigBlocks`, `description`, `from`, `to`, `valueWei` and `estimatedGas`. Sign only if `from` is your testnet address. Save every receipt in `~/trenches-rehearsal/receipts/`.

## 1. Deploy the two support contracts (big blocks enabled)

| Step | Run | Then put in the config |
| --- | --- | --- |
| 1a | `prep desk && create` | `"desk": "<contractAddress>"` |
| 1b | `prep revisions && create` | `"revisions": "<contractAddress>"` |

## 2. Load and seal the art (big blocks enabled)

| Step | Run | Then |
| --- | --- | --- |
| 2a | `prep catalogue && create` | `"catalogue": "<contractAddress>"` |
| 2b | `prep next-art && call` and repeat | Each run stores one page (up to 16 KB; needs big blocks) or registers one image (~18 transactions). Stop when the output shows `Manifest complete` and a `catalogueHash`. |
| 2c | Check the hash, then set `"approvedCatalogueHash"` | Independently confirm the hash against the manifest. |
| 2d | `prep seal && call` | Sealing is irreversible (fits small blocks). Do it only after 2c. |

## 3. Deploy the mint (big blocks required — ~9.4M gas)

1. Set `"approvedRightsSha256"` to the output of `sha256sum nft/launch/rehearsal-genesis/rights.txt` with a `0x` prefix. Set `"priceWei"` to the rehearsal HYPE amount in wei (18 decimals, e.g. `"10000000000000000"` for 0.01 HYPE, rehearsal only) and `"treasury"` (your testnet address, or the Safe).
2. Set `"closesAt"` to about 40 minutes from now and `"refundAt"` to one day after that, both as UTC ending in `Z`, for example `2026-12-12T15:00:00Z`.
3. `prep press && create`, then set `"press": "<contractAddress>"`.
4. Pin the runtime: `cast keccak $(cast code <press> --rpc-url $TESTNET_RPC)`. Put it in `"approvedPressRuntimeHash"`.
5. Switch your deployer wallet back to small blocks (`exchange.use_big_blocks(False)` from step 0.3) and verify `eth_usingBigBlocks` returns `false`, so step 4 calls land in 1-second small blocks.

## 4. Buy, draw and mint (all fit HyperEVM small blocks)

| Step | Run | Notes |
| --- | --- | --- |
| 4a | `prep reserve && call` | Reserve at least two seats, from two wallets if you can (change `payer` for the second). Pays `price()` in HYPE. |
| 4b | Wait until after `closesAt` and the target round | `cast call <press> "targetRound()(uint64)"` and `"roundTime()(uint256)"` |
| 4c | Fetch the round: `curl -s https://api.drand.sh/04f1e9062b8a81f848fded9c12306733282b2727ecced50032187751166ec8c3/public/<ROUND> > round.json` | It must contain `round`, `signature` and `randomness`. |
| 4d | `node nft/launch/prepare.mjs reveal "$CFG" round.json > /tmp/unsigned.json && call` | Anyone can reveal. The contract checks the beacon signature using BN254 precompiles 0x06/0x08. |
| 4e | `node nft/launch/prepare.mjs assign "$CFG" 2 > /tmp/unsigned.json && call` | Assigns designs to the paid seats. Keep batch count conservative on small blocks. |
| 4f | `node nft/launch/prepare.mjs mint "$CFG" 1 > /tmp/unsigned.json && call`, then the same for seat 2 | Each mint creates the Trench account and locks the Resident in it. |
| 4g | `prep withdraw && call` | Pays the HYPE proceeds to the treasury. |

## 5. Check what you minted

- `node nft/scripts/recover-public-mint.mjs $TESTNET_RPC <press> 1 <block> out.png` rebuilds token 1 from chain data alone and writes the image.
- Note: any `eth_getLogs` reader on HyperEVM must page in windows of at most 50 blocks (`getLogsPaged` in `nft/launch/networks.mjs`).

## What this rehearsal proves

The art goes on chain, the sale closes before the randomness exists, the draw is fair, the Trench and Resident are minted together, the Trench account works, and HYPE proceeds reach the treasury. Price in HYPE, dates, signers and the final art are still open decisions.
