# PQ-03 qualification corpus

Use pure external ML-DSA-65 over the exact message and context bytes in each row. Every byte field in [vectors.json](./vectors.json) is unprefixed lowercase hexadecimal. The fixture’s SHA-256 is `d907198299623c174a578f2da4808f36d4c5471374226e14135434514bb77bb5`.

| Source | Cases | Required verdicts |
| --- | ---: | --- |
| NIST ACVP-Server, ML-DSA sigVer FIPS 204, vector set 42, group 3, cases 31–45 | 15 | Accept 32, 43 and 44. Reject the other twelve. |
| Strata Captionist #0852, Robinhood Chain Testnet, chain 46630 | 6 | Accept all six signatures on their original 32-byte messages with an empty context. |

The native reference matched all 21 verdicts on Node 24.22.3 with OpenSSL 3.5.9. The nine valid signatures also failed when the checker modified the message or the context independently, giving 18 additional negative controls. These checks exercise the local reference implementation. A candidate contract earns qualification by reproducing the verdicts through the match’s on-chain verifier interface. [Reference result](./reference-result.json)

## Reproduce

With Node 24 and OpenSSL 3.5 or later, place `check.mjs` and `vectors.json` in the same directory and run the checker.

```sh
node check.mjs
```

In the source checkout, `node pq03/corpus/rebuild.mjs` reconstructs the corpus from the two existing pin-checked fixtures in `engine/fixtures`. The standalone checker requires no package install, wallet or RPC. The public verdicts are available to every solver before the freeze. The match draws its held-out signatures separately.

## Provenance

The bytes and expected verdicts in the fifteen NIST rows match the ACVP-Server input and answer blobs below. Group 3 specifies the external pure ML-DSA-65 interface. Message lengths span 1–8,192 bytes and context lengths span 0–255 bytes. The verifier must preserve the supplied bytes, including the nonempty contexts. [NIST input blob](https://api.github.com/repos/usnistgov/ACVP-Server/git/blobs/1422a45a43c956461c7a7284ac0d97407c757846) · [NIST expected verdicts](https://api.github.com/repos/usnistgov/ACVP-Server/git/blobs/9feb76ef191f386e4dc9b255219e5db2cf389159)

The Captionist rows exercise the public release’s original signatures and digests. Two transactions delegated rights and three issued prints. The sixth signature authorized a ninth print request when all eight rights had been spent. Its signature verifies, and the edition ledger rejected the request on a read-only call. [Pinned release fixture](https://github.com/introducingai/trenches/blob/4b9fe0413074a74d7f0d6a19f3602c3588cf4f7d/strataproof/engine/fixtures/press-vector.json) · [Ninth-print refusal](https://strataproof.z3c4.chatgpt.site/proof/pq-01/press/historical-cap.json)

| Corpus ID | Captionist authorization | Settlement evidence |
| --- | --- | --- |
| captionist-1 | Delegate three studio rights | [Receipt](https://explorer.testnet.chain.robinhood.com/tx/0x6e604fbf170f512d35958e6b97840021dcac76e297d3e9831e8fbfb8a3a808b1) |
| captionist-2 | Delegate one guest right | [Receipt](https://explorer.testnet.chain.robinhood.com/tx/0x4fc311e899e01621e9866e0ebedfff9de02be6e343619de09905b455bcb458ee) |
| captionist-3 | Issue five ochre prints | [Receipt](https://explorer.testnet.chain.robinhood.com/tx/0x200760939db8ccbd7cb9a375d66a44b7e7896618d3429acbb0705da2cff14069) |
| captionist-4 | Issue two blue prints | [Receipt](https://explorer.testnet.chain.robinhood.com/tx/0x633456b1d5e39d5f93dfc14c2a704cf081b97e5fbbec1899e71a41ceaf6d54d0) |
| captionist-5 | Issue one rose print | [Receipt](https://explorer.testnet.chain.robinhood.com/tx/0xe993e8fd3f22dd6c35b12cf449b76ee4c67ab816b93b33358745f579204b739a) |
| captionist-6 | Request the ninth print | [Read-only refusal](https://strataproof.z3c4.chatgpt.site/proof/pq-01/press/historical-cap.json) |
