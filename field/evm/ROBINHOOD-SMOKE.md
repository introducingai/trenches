# One-pair Robinhood testnet smoke

Run from `field/evm` after `npm ci`. These commands assume the script is in that directory.

```sh
node robinhood-smoke.mjs --check
node robinhood-smoke.mjs --probe
```

The first command compiles both contracts and hashes the settled Vandal PNG in the Field archive. The second also reads the RPC chain ID, genesis hash and current block. Both work without a wallet. The default endpoint is Robinhood’s public testnet RPC. Set `TRENCHES_TESTNET_RPC_URL` for an alternative testnet endpoint. The runner requires chain ID 46630.

## Run with a dedicated test wallet

A complete run sends seven testnet transactions: deploy one press with capacity one, register two real plates, mint the pair, invite the resident, accept its posting and hang one signed wall mark. The operator pays network gas in test ETH. Use an encrypted Ethereum JSON keystore for a dedicated funded test wallet. Start with a new directory for this test and reuse it if a run is interrupted.

```bash
export TRENCHES_TESTNET_KEYSTORE=/secure/path/to/encrypted-test-wallet.json
read -rs -p "Test wallet password: " smoke_password
printf '\n'
printf '%s' "$smoke_password" | node robinhood-smoke.mjs --broadcast "$HOME/trenches-testnet-evidence"
unset smoke_password
```

The test ties the archived print’s SHA-256 to an owner-signed, hand-drawn eight-by-eight diamond. It verifies the two ERC-721 owners, both origin links, the resident’s ERC-5192 lock and transfer rejection, both ERC-4906 refreshes, the EIP-712 digest and receipt commitment, and the image and interactive HTML data URIs read from the contracts. The result includes contract addresses, transaction hashes and block hashes. The study contract has an open mint; a third party could claim the sole pair after the second registration. In that case the probe stops. The recipient and network evidence identify what happened.

`evidence.json`, `trench-1.json` and `resident-1.json` are the shareable outputs. Keep `journal.json` private. The journal records transaction bytes before transmission and allows a timeout to be resolved with the same transaction hash. If an unclean shutdown leaves `running.lock`, verify that the recorded process has stopped before removing that file and rerunning. A mined revert, expired signature or consumed nonce needs inspection. The runner retains all evidence and never replaces a failed transaction with a different one.

OpenSea discontinued its testnet environment. A Robinhood testnet explorer receipt and an HTML preview demonstrate contract behavior. Live OpenSea indexing, image processing and item-page interaction require their own marketplace observations on a supported production network.

[Robinhood network configuration](https://docs.robinhood.com/chain/add-network-to-wallet/) · [OpenSea testnet sunset](https://support.opensea.io/en/articles/11833955-farewell-testnets)
