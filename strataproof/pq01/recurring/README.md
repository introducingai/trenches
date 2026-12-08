# PQ-01 gas per signed authorization

**14.21M gas to open one signed PQ-01 batch, compared with 17.95M for one signed Captionist v2 action.** The PQ-01 opening used **20.8% less gas**. Both figures come from mined transactions on already-deployed contracts. Captionist’s action also settled five prints atomically and recorded their branch history. PQ-01’s opening registered the signed Merkle root. Each impression settled in a later claim transaction. [PQ-01 opening receipt](https://explorer.testnet.chain.robinhood.com/tx/0x5de563474d9b7612e9fd3671aac0fbfeffcd68354bd129d85430746e1bf69357) · [Captionist transaction and log evidence](/proof/pq-01/recurring/captionist-five.json)

**At five impressions, PQ-01 projects 2.91M gas per impression. Captionist recorded 3.59M.** The PQ-01 figure includes one opening and five claims at the measured average claim cost. Captionist’s figure divides its 17,945,918-gas transaction by five. Both calculations exclude deployment.

The follow-up press uses the published ZKNox ML-DSA-65 verifier. It measures the same eight impressions and accounts for controller key preparation separately. [ZKNox press comparison](/proof/pq-01/adoption)

## Gas per impression by batch size

For a fully claimed batch of *n* impressions, the estimate is **14,213,890 ÷ n + 65,018.5 gas per impression**. The opening cost comes from the mined eight-impression batch. Its eight claims consumed 520,148 gas in total, averaging 65,018.5 each.

![PQ-01 projects 2.91M gas per impression at five claims and 0.95M at sixteen. The observed values were 1.84M for PQ-01 at eight claims and 3.59M for Captionist at five.](./gas-curve.png)

| Impressions per signed batch | PQ-01 gas per impression | Evidence |
| ---: | ---: | --- |
| 1 | 14,278,908.5 | Modeled |
| 5 | 2,907,796.5 | Modeled (Captionist measured 3,589,183.6) |
| 8 | 1,841,754.75 | Measured on Robinhood testnet |
| 16 | 953,386.625 | Modeled |

The model holds the opening and average claim costs constant. A differently sized Merkle tree can change the proof length and calldata cost. If some impressions go unclaimed, fewer claims share the opening cost.

## Robinhood testnet receipts

The one-time setup created a sixteen-impression research edition with zero impressions issued. One later transaction verified the ML-DSA-65 signature and opened the batch for impressions #1–#8. Each of the eight claims settled in its own transaction. The press used the same deployed bytecode as the initial two-impression experiment.

[Recorded gas and transaction hashes](./robinhood-comparison.json)

## Reproduce the measurement

The kit contains the constructor, runtime, transaction runner, local rehearsal and read-only receipt checker. The checker reconstructs the root and signed message from public calldata, checks each Merkle proof and impression event, and reads the issued count and spent positions at the final claim block. It also checks the five Captionist events against their committed output IDs. [Download the replay kit](/downloads/strata-pq01-recurring.tar.gz) · [Two-impression deployment and gas attribution](/proof/pq-01/press)

From the extracted kit directory, run the commands below to check the ten published hashes against Robinhood testnet. The checker uses read-only RPC calls and needs no wallet.

```sh
npm ci --prefix pq01/press --ignore-scripts
npm ci --prefix pq01/recurring --ignore-scripts
node pq01/recurring/verify/check.mjs
```
