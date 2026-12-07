# PQ-02 · Ownership escape hatch

**Priority candidate standard · collection-integrated research profile 0.1**

A collection can publish an activation block at deployment. Before that block, a holder can bind an ML-DSA-65 key to a specific token. Starting at that block, a relayer can deliver the token only with the holder’s signed instruction and the recipient’s signed acceptance. A holder, buyer or marketplace can still read `ownerOf`. This draft applies to collections that deliberately adopt the policy. Existing Strata and Trenches NFTs have separate transfer policies.

The first candidate fixes the trigger in advance, locks unarmed tokens at activation and restricts delivery to pre-enrolled recipients. These choices let implementers test exactly what power survives the cutoff. They have material availability costs. An artist or collection must explicitly choose its enrollment, recovery and rollout policy before deploying such a contract.

## State and authorization

The extension ABI is in `IStrataOwnershipHatch.sol`. Its six functions yield the candidate ERC-165 identifier `0xb6d25aac` under Solidity 0.8.28. Implementations support ERC-165 interface discovery and retain ERC-721 ownership, balance and transfer events. The primary state includes an immutable activation block, a recipient key commitment per enrolled address, and a current key commitment and monotonic unsigned nonce per token. A zero commitment means unarmed. The nonce starts at zero and increments on each successful arm or transfer. Operations that would overflow revert.

| Transition | Required authority and effect |
| --- | --- |
| Enroll a receiving address before activation | The calling address registers itself once and proves possession of the receiving key by signing a domain-bound statement. A receiving contract can call from its own code. The directory entry is immutable in this profile. |
| Arm or replace a token key before activation | Only the current ERC-721 owner can call. The proposed key signs its possession statement for that owner, token and current nonce. Store its commitment and increment the nonce. Token approvals and operators have no enrollment power. The initial spending key can differ from the owner’s receiving key. |
| Ordinary transfer before activation | The holder or a valid ERC-721 delegate transfers normally. Clear the token’s key and single-token approval on every transfer, including a self-transfer. Increment the nonce. The new holder must arm the token before activation. |
| Ordinary transfer from the activation block | All ordinary ownership-changing paths reject even for the holder, approved address or operator. An unarmed token freezes. Late classical registration is unavailable. Standard approval records cannot confer post-trigger transfer authority. |
| PQ delivery from the activation block | Any relayer can submit two signatures. The old key must match the token. The next key must match the receiving address’s pre-trigger directory entry. Verify both statements over the same request under different action tags. Accept a deadline equal to the current block. On success, update the owner, balances, next key, incremented nonce and cleared single-token approval in one transaction. |
| Contract recipient | Every PQ delivery uses ERC-721 safe receiver semantics. After updating state, call a code-bearing recipient’s `onERC721Received(relayer, from, tokenId, receiverData)` and require `0x150b7a02`. Refusal or reversion restores the previous state and emits no lasting event. Reject reentrant ownership writes during the callback. |

Use `Transfer` for each transfer and `OwnershipKeyChanged` after each successful arm, reset or replacement, with the new nonce. A successful directory registration emits `RecipientRegistered`. The profile assumes a fixed-supply collection with no alternate owner write paths, burns, re-mints or admin overrides. Existing contracts with such capabilities need an audit of every state-changing path and of their upgrade authority. Attaching a registry to an arbitrary ERC-721 does not enforce the rule.

Token ownership, impression issuance and release adoption are separate authorizations. PQ-02 defines transfer of the collection token only. A Trench does not convey a bound Resident merely by moving. Earlier delegations and print rights follow their own ledger.

## Signed wire format

The suite is pure ML-DSA-65 with empty FIPS 204 context. Sign the raw canonical transcript, which begins with ASCII `strata.pq02.ownership.v1` followed by one zero byte. Include one action tag, chain ID, the implementing collection address and its activation block. A proxy collection uses its public proxy address. Integers are unsigned 32-byte big-endian, addresses are raw 20-byte EVM addresses, digests are raw 32-byte strings. Field order is fixed. No JSON, textual hex or ABI length prefixes enter the transcript.

The key commitment is SHA-256 of ASCII `strata.pq02.key.ml-dsa-65.v1`, one zero byte, and the 1,952 raw public-key bytes. The public key excludes DER headers. Signatures are 3,309 bytes. The 32-byte commitment is a protocol design choice with its own hash-security assumptions.

| Tag | Fields after the common prefix |
| --- | --- |
| 1 · recipient enrollment | receiving address, receiving key commitment |
| 2 · arm | token ID, current owner, current nonce, proposed key commitment |
| 3 · authorize transfer | token ID, from, to, current nonce, final valid block, current key commitment, next key commitment, SHA-256 of receiver data |
| 4 · accept transfer | Same fields and order as tag 3, signed by the receiving key |

The recipient pre-enrolls the address-to-key relationship and signs each delivery. This retains a post-quantum destination binding even if a classical address credential later becomes untrustworthy. A losing, compromised or unregistered key requires an explicit recovery design. The original profile supplies no recovery authority.

## Run the conformance model

Use Node.js with native ML-DSA-65 support, for example Node 24.8 or later with the OpenSSL default provider. Run from this directory.

```sh
node --test model.test.mjs
```

The suite generates disposable ML-DSA-65 keypairs and verifies actual signatures. It pins a digest of a canonical transfer transcript and a key-commitment example for other readers. It covers old and new owners, enrollment, attested recipient continuity, authorization scope, nonce replay, invalid signatures, deadline boundaries, approvals and rollback on receiver refusal. The JavaScript model exercises token state; its harness supplies the receiver callback. A full contract must also implement ERC-721 balance and event accounting, code detection, and atomic EVM callback rollback.

The fixed `transfer-vector.json` contains public keys and four signatures made with OpenSSL. The model replays enrollment through delivery. An independently encoded Python reader reconstructed all four transcripts and verified each signature with `dilithium-py` 1.5.1. It rejected each changed message. Both checks ran in the same studio environment. To reproduce the second check in a disposable virtual environment, install `dilithium-py==1.5.1` and run `python verify-wire.py`. The fixture SHA-256 is `cac0f7449d14966f88dfb11f5eaf75c79c4cb18514662bcd06efd1c049f08a48`.

## Acceptance gates before a testnet pilot

1. Implement the ABI in a disposable fixed-supply collection. Prove the controller cannot bypass the hook through mint, burn, bridge, admin, proxy or delegate routes. Explicitly inventory any authority that can replace code. Distinct forks sharing chain ID, contract address and history may replay signatures. Select the supported finality and fork policy.
2. Obtain an outside replay of the wire vectors and run the full state-transition suite against an ERC-721 integration, including pre-trigger transfers using both safe overloads, approvals predating activation, contract buyers with reentrant callbacks and unavailable receivers. Publish byte-level and state-transition receipts.
3. Benchmark registration, initial arm, re-arm, successful post-trigger transfers and rejected requests. Report transaction gas, calldata bytes, storage slots, setup costs and maximum transaction gas separately. An address entry and token nonce cost space beyond the 32-byte commitment. This profile performs **two ML-DSA verifications per delivery**. If atomic delivery exceeds the chain’s transaction ceiling, separately specify and score a staged acceptance mechanism with bounded scope, expiry and replay controls.
4. Decide how late entrants, unarmed tokens, lost receiving keys, compromised keys, signer rotation and algorithm replacement work. Review holder notice and enrollment coverage before deciding whether a real collection can activate. The declared block presumes honest pre-trigger classical enrollment and adequate time. Chain consensus, sequencer availability, relayer liveness and control over contract upgrades remain distinct trust assumptions.

[ERC-721](https://eips.ethereum.org/EIPS/eip-721) · [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) · [Related anchored key-binding proposal](https://ercs.ethereum.org/ERCS/erc-8373)
