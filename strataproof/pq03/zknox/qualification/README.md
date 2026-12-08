# Which signature scheme did PQ-01 and PQ-03 use?

The unsigned PQ-01 research press candidate and the ZKNox PQ-03 control use the **pure external ML-DSA-65** path in ZKNox's `ZKNOX_dilithium65` contract. The same upstream repository contains a separate Ethereum-specific contract named `ZKNOX_ethdilithium`. That contract uses a counter-based Keccak PRNG. Neither its source nor its PRNG is among the compiler inputs for the deployed verifier. Both files are present at the same pinned commit, `4c370bb5ff90d98e1ce8fb96f867126f0fbb9046`. [ML-DSA-65 source](https://github.com/ZKNoxHQ/ETHDILITHIUM/blob/4c370bb5ff90d98e1ce8fb96f867126f0fbb9046/src/ZKNOX_dilithium65.sol#L83-L117) · [Ethereum-specific variant](https://github.com/ZKNoxHQ/ETHDILITHIUM/blob/4c370bb5ff90d98e1ce8fb96f867126f0fbb9046/src/ZKNOX_ethdilithium.sol#L124-L158) · [FIPS 204](https://doi.org/10.6028/NIST.FIPS.204)

| Evidence | Result |
| --- | --- |
| Upstream bytes | All six compiled ZKNox source files, the helper hex file and the three imported submodule files match their pinned Git blobs byte for byte. The ML-DSA-65 verifier source SHA-256 is `f0eaa73e654fb412fad1be240e39fc274b1373c071b959f20e0ac85877080169`. Every path, commit, blob and SHA-256 is in the [source report](source-and-vectors.json). |
| NIST ML-DSA sigVer | The complete pure external ML-DSA-65 group 3 from NIST sample set 42 matched the published Strata corpus, including every raw key, message, context, signature and expected verdict. Across all 15 cases the EVM and independent verifiers accepted 32, 43 and 44 and rejected the other twelve. |
| Six Captionist authorizations | All six accepted on their original 32-byte messages with empty context. The original OpenSSL checker also rejected 18 changed-message and changed-context controls across the nine valid public cases. The Python implementation additionally matched all 28 upstream verdicts and its separate 32-byte-message fixture. Fifteen of those 28 are the same NIST cases. |
| Testnet deployment | The mined creation inputs and full RPC runtime bytes matched the rebuilt helper, upstream verifier, adapter and press after filling every compiler-declared immutable. Public getters also confirmed the press → adapter → verifier → helper addresses. The [chain report](chain.json) records the four contracts and the canonical block. |
| Actual press signature | Mined opening `0x5524f0bd02933ac4b36a2c04e6a94602c384a1b168739c5dc0d813cfba465f7a` carries a 1,952-byte public key and a 3,309-byte signature. OpenSSL, dilithium-py and the deployed adapter accepted the reconstructed 32-byte message under empty context. All three rejected the same signature under context byte `01`. [Mined opening](https://explorer.testnet.chain.robinhood.com/tx/0x5524f0bd02933ac4b36a2c04e6a94602c384a1b168739c5dc0d813cfba465f7a) |

## What receives the signature

For NIST cases, the adapter forwards the unmodified message, signature and supplied context. The upstream verifier constructs `00 || byte-length(ctx) || ctx || message`. Its digest overload accepts an exact 32-byte message and constructs `00 || 00 || message`. The adapter derives the raw-key handle with SHA-256, expands the matrix with SHAKE128, and computes `tr = SHAKE256(raw public key,64)`. Inside the verifier, the FIPS challenge sampling uses SHAKE, `mu = SHAKE256(tr || framed message,64)` and the 48-byte challenge is `SHAKE256(mu || encoded w1,48)`. The helper implements the Keccak-f[1600] permutation used by SHAKE. At the very end, upstream compares Keccak-256 fingerprints of the two 48-byte challenges. This equality shortcut assumes collision resistance and differs from a literal 48-byte comparison. [Strata adapter](../PriorArt65.sol) · [Upstream challenge computation and equality](https://github.com/ZKNoxHQ/ETHDILITHIUM/blob/4c370bb5ff90d98e1ce8fb96f867126f0fbb9046/src/ZKNOX_dilithium65.sol#L152-L175)

For PQ-01, the press hashes its typed action with Ethereum Keccak-256, binding the release, chain, press, edition, controller, cap and batch header. Those 32 bytes are the ordinary ML-DSA message with empty context. A 32-byte application message does not select FIPS 204's separately domain-separated HashML-DSA interface. The historical press checker independently decodes the mined calldata, reconstructs the digest and matches the emitted opening event. [Press source](../../../pq01/adoption/contract/PreparedFinitePress.sol) · [Full historical checker](../../../pq01/adoption/conformance/verify.mjs)

The results establish interoperability for the supplied fixtures, the mined opening and these deployed bytecodes. They do not certify the implementation under FIPS 140, prove acceptance equivalence for every possible input, or extend a host chain's signature security. The steward’s adoption signature is pending. The signature on the mined opening authorized that batch. On this replay both the official RPC and PublicNode lacked state at the original PQ-03 benchmark block. The supplemental conformance run used Robinhood Testnet block 162,418,476 via PublicNode with the actual deployed contracts. A separate run against the official endpoint also matched the four creation and runtime byte strings and independently checked the mined opening. It makes no new historical gas claim.

## Reproduce

From the repository root use Node 24 with OpenSSL 3.5+, Python 3.10+, Git and Foundry Anvil with Osaka support. The Python dependency hashes are pinned in the existing research requirements. The source checker takes its bytes from Git objects at the prescribed commit, even if another branch is checked out.

```sh
git clone https://github.com/ZKNoxHQ/ETHDILITHIUM.git /tmp/zknox-upstream
git -C /tmp/zknox-upstream checkout --detach 4c370bb5ff90d98e1ce8fb96f867126f0fbb9046
git -C /tmp/zknox-upstream submodule update --init lib/InterfaceVerifier lib/sstore2
python3 -m venv /tmp/pq-variant-venv
/tmp/pq-variant-venv/bin/pip install --require-hashes -r strataproof/pq01/reference/requirements.txt
npm ci --prefix strataproof/pq03/zknox --ignore-scripts
npm ci --prefix strataproof/pq01/press --ignore-scripts
npm run check:build --prefix strataproof/pq03/zknox
node strataproof/pq01/adoption/contract/compile.cjs --check
npm run check:local --prefix strataproof/pq03/zknox
node strataproof/pq03/corpus/check.mjs
node strataproof/pq01/adoption/conformance/local.mjs
q=strataproof/pq03/zknox/qualification
node "$q/chain.mjs"
node "$q/chain.mjs" --witness > /tmp/opening-public.json
/tmp/pq-variant-venv/bin/python "$q/source-and-vectors.py" /tmp/zknox-upstream --opening < /tmp/opening-public.json
```

The chain script uses only public read and simulation methods. To reproduce the recorded block on an archive RPC, add `--block <blockNumber from chain.json>` and set `RH_TESTNET_RPC`. To verify against retained NIST inputs offline, pass `--nist-blobs <directory>` containing the two raw blobs named by their Git IDs from the source report. Their Git object IDs are checked before use. [NIST prompt](https://api.github.com/repos/usnistgov/ACVP-Server/git/blobs/1422a45a43c956461c7a7284ac0d97407c757846) · [NIST answers](https://api.github.com/repos/usnistgov/ACVP-Server/git/blobs/9feb76ef191f386e4dc9b255219e5db2cf389159)
