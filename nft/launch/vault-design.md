# Optional ML-DSA-65 withdrawal vault

**Proposed for a later release.** A collector would deliberately transfer a Trench into a dedicated vault. While it holds the NFT, a valid ML-DSA-65 authorization would be required to release it to a specific destination. The launch ERC-721 supports ordinary purchasing, owning and selling. Registering a public key in the mint contract records a commitment; custody protection would begin only with a confirmed vault deposit.

## Deposit

1. The wallet that currently owns the Trench approves the vault for that token, then calls `deposit` itself. This works from an EOA or the owning smart wallet. An approved marketplace operator cannot decide the withdrawal key. The vault checks the exact collection, owner and next deposit epoch before moving the NFT. No payment accompanies a deposit.
2. The owner supplies the raw 1,952-byte primary public key and a fresh ML-DSA-65 **deposit** signature binding the wallet, NFT, vault, epoch and recovery choice. An existing nonzero current-key commitment must match SHA-256 of the supplied public key. A holder who wants a different key can explicitly enroll it with the collection before the deposit. A keyless holder can choose a key and prove possession during the deposit. A birth commitment alone confers no authority.
3. The vault opens one pending receipt and pulls the NFT by safe transfer. Its receiver accepts only the pinned collection, this one vault-initiated transfer, the expected sender and token. Only after confirmed ownership does the deposit become active. Failure rolls the operation back. Epochs start at one and persist across withdrawals and redeposits.
4. The transfer clears the collection’s active key as usual. The vault stores its own primary and optional recovery commitments, deposit epoch, depositor and action nonce. Its deposit event publishes these fields for independent checks. The permanent birth record remains verifiable.

## Signed authorization

Use pure FIPS 204 ML-DSA-65, empty context, directly over the bytes returned by Solidity `abi.encode` on the following **ordered, fixed-width** fields. Each signing screen must decode and show the action, network, vault, collection, token, epoch, destination, recovery selection and expiration before prompting. Publish exact byte vectors and two independently reproduced signatures/verifications during qualification.

```text
bytes32 domain             keccak256("Strata.Trenches.WithdrawalVault.v1")
uint8   action             1 deposit, 2 withdraw, 3 recovery enrollment,
                           4 begin recovery, 5 replacement acceptance, 6 cancel recovery
uint256 chainId            actual execution chain
address vault              this immutable deployment
address collection         pinned Trenches contract
uint256 tokenId
uint256 epoch              exact next epoch at deposit, current epoch thereafter
uint256 nonce              zero at deposit, one for the first subsequent action
address depositor          owner recorded for this epoch
address destination        withdrawal recipient; zero for other actions
bytes32 primaryKeyHash     SHA-256 of the current primary public key
bytes32 recoveryKeyHash    SHA-256 of the recovery public key, or zero
bytes32 newKeyHash         SHA-256 of the proposed replacement key for recovery actions
uint64  expiresAt          last accepted Unix timestamp, nonzero
```

The contract reconstructs every field. The chain ID, actual contract address and fixed action code come from execution. Accept only canonical key and signature encodings and exactly 3,309 signature bytes. Require zero for unused fields and `block.timestamp <= expiresAt`. The public-key hash must match the on-chain role. Recovery enrollment and replacement acceptance use distinct action codes so their proofs cannot authorize a withdrawal. Publish the immutable verifier address, runtime/dependency hashes, upstream attribution, license and conformance results for the chosen suite.

## Withdrawal and recovery

Anyone may relay an unexpired withdrawal with the primary key’s signature. The relayer pays gas. The vault verifies the current epoch and nonce, rejects a zero or vault destination, and safely transfers only to the signed address. Consume the nonce and close the record before calling the collection. A failed receiver rolls back the whole withdrawal, leaving the authorization retryable until expiry. A redeposit advances the epoch. The new owner can separately enroll a key for the NFT.

The proposed recovery choices are **none** or **delayed primary-key replacement**. The owner selects one at deposit. Delayed replacement requires a distinct recovery key, its enrollment signature on the same deposit terms, and an immutable proposed seven-day delay. A lost primary key without a recovery key leaves the asset locked. A recovery key cannot withdraw directly.

To begin replacement, the recovery key signs the proposed new key hash and the replacement key proves possession using its distinct action. Both messages bind the same epoch, current nonce, keys and expiry. Consume the nonce and save the replacement, its signed deadline and the earliest finalization time. Require the signed deadline to cover the entire delay. The current primary may cancel the exact pending replacement or withdraw before finalization. Both invalidate the pending request. Anyone may finalize the exact saved request after the delay and before its deadline. Finalization promotes the proved key, clears the request and advances the nonce. An expired request can be cleared and a new request requires fresh signatures. There is at most one pending request. Publish start, cancellation, expiration and finalization events.

## Custody and release gates

Depositing clears the ERC-721 token approval. The depositor's operators retain authority over eligible assets in the depositor's wallet and receive no approval from the vault. The vault would expose no NFT approval, marketplace operator, arbitrary call, ERC-1271 signing, delegatecall, admin transfer, upgrade or emergency sweep. A steward can publish a new version. Moving an existing NFT would require a valid withdrawal. Vaulted Trench Desks follow the vault as ERC-6551 controller, so the collector could not use the Desk to execute calls while vaulted. The paired Resident stays in the Desk. Previously granted external asset allowances or authorizations can have separate effects. Custody protection covers the Trench leaving this vault. Market sales resume after withdrawal.

Only the deposit path establishes a withdrawal record. An unsolicited `safeTransferFrom` is refused. ERC-721 `transferFrom` can put an unsolicited token at a contract without invoking its receiver. Such a transfer creates no trusted key binding and can strand the token; the collector UI must display the deposit function rather than a bare vault address. The host chain, collection code, verifier, key availability and the owner’s authority before deposit and after withdrawal remain material assumptions. A chain halt can delay withdrawal and an irreversible chain fork sharing the identifiers can duplicate pre-fork authorizations.

| Before any custody deployment | Required evidence |
| --- | --- |
| Consent and enrollment | Owner-only deposit from an EOA and smart wallet, fresh key on keyless purchase, committed-key match, distinct recovery consent, refusal of an operator-only or mismatched deposit. |
| Transfer behavior | Public readback of the cleared NFT active key and preserved birth record, expected Desk/Resident ownership, direct transfer behavior, deposit rollback and safe receiver rejection. |
| Signature binding | Independent positive vector for each action; reject changed chain, vault, collection, token, epoch, nonce, signer role, original owner, destination, recovery choice or expiry; reject malformed inputs, reused signatures and redeposit replay. |
| Sole exit and recovery | Two relayers race and exactly one settles. Reject marketplace approval, delegated execution and administrative exit. Check callback atomicity and recovery cancellation, delay boundaries, expiry, single finalization, and loss of both keys. |
| Operational evidence | Independent contract review, mined testnet deposit and withdrawal receipts, separately reported verifier key setup and action gas, historical-block readback, published recovery instructions and explicit steward release. |

[NIST FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) · [ERC-721 ownership and transfers](https://eips.ethereum.org/EIPS/eip-721) · [ERC-6551 accounts](https://eips.ethereum.org/EIPS/eip-6551)
