# Public research fixtures

The fleet reads these committed bytes offline. A SHA-256 pin in `jobs.mjs` identifies each file.

| File | Origin | Use |
| --- | --- | --- |
| `acvp-vectors.json` | Public NIST ACVP ML-DSA signature verification sample, external/pure ML-DSA-65 group 3, case IDs 31–45 | Compare all three positive and twelve negative verdicts with the expected answers. New message and context mutations run on the three positive inputs. |
| `press-vector.json` | Strata Press release for Captionist #0852 on Robinhood Chain Testnet, as extracted in challenge 01 | Verify six ML-DSA-65 signatures against the pinned public keys and signed digests. Five belong to settled instructions and one belongs to the validly signed ninth-print request refused on a read-only call. |
| `settlement-baseline.json` | Public settlement receipts for the Captionist #0852 edition, chain 46630 | Measure the historical cost of the two delegations and three issuance transactions. |
| `challenge.json` | Strata Press Rights challenge 01, draft 0.1 | Select the benchmark inputs, expected median and total gas from the historical edition. |

[NIST inputs, pinned blob](https://api.github.com/repos/usnistgov/ACVP-Server/git/blobs/1422a45a43c956461c7a7284ac0d97407c757846) · [NIST answers, pinned blob](https://api.github.com/repos/usnistgov/ACVP-Server/git/blobs/9feb76ef191f386e4dc9b255219e5db2cf389159) · [Final public issuance transaction](https://explorer.testnet.chain.robinhood.com/tx/0xe993e8fd3f22dd6c35b12cf449b76ee4c67ab816b93b33358745f579204b739a)

The conservation experiment enumerates the abstract edition ledger with distinct existing branch slots, affordable transfers of positive integer quantities and one-unit issues. Its seed changes the parameters. The receipt benchmark uses historical transaction gas. Batch models report authorization counts under their declared workload constraints.
