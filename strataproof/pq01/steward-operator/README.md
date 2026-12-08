# Sign the first PQ-01 testnet adoption on Kyun

You generate and keep the steward key on Kyun. The project names the steward through an established authority channel. The checkpoint ties that designation to one public key and one release. The signature then records your approval of the tested press on Robinhood Chain Testnet, chain 46630. The public mint, edition controller and prize pool each have separate authority.

**Read the appointment proposal before signing.** The first decision belongs to the project authority whose mandate can be authenticated independently. The proposed process specifies succession, compromise handling and how to establish the steward’s term for this single testnet release. An outside operator’s replay is a proposed acceptance gate. It is separate from the existing offline signature checks. [First steward appointment proposal](https://github.com/introducingai/trenches/blob/560cc1eec6166d9a65dc2ab7a54bac10f3165175/strataproof/pq01/steward-operator/APPOINTMENT.md)

## 1. Read the script, then check the machine

Start in the PowerShell window already connected to Kyun. A prompt like `root@danbo-839dd0:~#` means you are in Linux. Paste only the commands below. If the prompt begins with `PS C:\`, first connect using your existing Kyun SSH session. Use one dedicated directory for this work.

```sh
mkdir -p -m 700 "$HOME/strata-steward-review"
cd "$HOME/strata-steward-review"
curl --fail --show-error --silent --location --proto '=https' --proto-redir '=https' \
  --output kyun-steward.sh https://strataproof.z3c4.chatgpt.site/proof/pq-01/steward/kyun-steward.sh
printf '%s  %s\n' ecc4ee4294098eb8771163cb4fdc845c846d17648f8a76e0ed30fc38b3126e92 kyun-steward.sh | sha256sum --check
less kyun-steward.sh
```

Look for `kyun-steward.sh: OK`. Press **q** to exit the reader. Then run:

```sh
sh kyun-steward.sh preflight
```

The helper runs locally. It uses GNU/Linux tools, OpenSSL 3.5+ with ML-DSA-65, Node 24+ with that algorithm available in its own OpenSSL build, and Python 3.9+. The preflight prints their versions and checks algorithm availability without creating a key. If it stops, share only the version output and error so a compatible isolated environment can be selected. [OpenSSL ML-DSA](https://docs.openssl.org/3.5/man7/EVP_SIGNATURE-ML-DSA/)

## 2. Inspect the release before creating a key

```sh
curl --fail --show-error --silent --location --proto '=https' --proto-redir '=https' \
  --output adoption.tar.gz https://strataproof.z3c4.chatgpt.site/downloads/strata-pq01-adoption.tar.gz
sh kyun-steward.sh review adoption.tar.gz
```

The script checks the archive before extracting or running any code. Two offline readers check the release. The script then displays the exact eight-line statement. Inspect the source, permissions, ZKNox credit and evidence. The pinned press used 2,252,966 gas for the opening and eight claims once the controller key was prepared. [Candidate and evidence at the published commit](https://github.com/introducingai/trenches/tree/0f51492b0842c55cca3dc62838f4c55ef9fc42f5/strataproof/pq01/adoption)

| Pinned item | SHA-256 |
| --- | --- |
| Original release archive | `3b92d1cd6070aff458fab7dbc4381349b3a69c7094c87d0ed7acdaab7b270fc0` |
| Candidate manifest | `20577726fbcf0196bf68326435fcf029712bc748d15ebfe4f23419903ec21bc9` |
| Exact statement | `6b54aa9690be77c5893710500c49f9cc86bad22618abc11a5a2a526f953cf7b7` |

## 3. Generate your key and prepare the public checkpoint

```sh
sh kyun-steward.sh keygen
sh kyun-steward.sh checkpoint
```

OpenSSL asks for a strong passphrase, confirmation and a further unlock to export the public key. The terminal hides what you type. Retain the passphrase in your own password manager. The helper stores the encrypted private key at `$HOME/.strata-steward-pq01/steward-key.encrypted.pem` with mode 600. Keep any encrypted backup under your control and protect the passphrase separately. Repeating `keygen` reuses the existing key. An unexpected public-key mismatch stops the command.

The checkpoint command shows a **key fingerprint** and a **checkpoint fingerprint**. Both are safe to share. Copy only the public files `checkpoint.json` and `steward-public.pem` from `$HOME/.strata-steward-pq01/public/`. Leave the private key on Kyun.

**Stop here for designation.** The locally printed checkpoint fingerprint becomes an authority reference when the project authenticates it independently. For example, use a project-controlled GitHub account and a signed commit from an identity already recognized as authorized to speak for Strata. Upload the two public files byte for byte. Include a statement naming the steward, the release, the testnet, and the exact checkpoint SHA-256. Publish the commit permalink through a project channel already known to participants. If Strata has yet to establish who can make this first appointment, publish that decision first. The automation that produced the benchmark is a separate identity.

Suggested designation text:

> Under Strata’s protocol release policy, we designate [steward name or public handle] as steward for `strata/pq-01/testnet-press/adoption/1` on Robinhood Chain Testnet 46630. The checkpoint SHA-256 is [checkpoint fingerprint]. The steward’s public-key SHA-256 is [key fingerprint]. This designation covers the release statement with SHA-256 `6b54aa9690be77c5893710500c49f9cc86bad22618abc11a5a2a526f953cf7b7`.

## 4. Sign only after checking the published designation

Read the authenticated designation through that separate channel. Confirm the steward identity, release, chain and both fingerprints against Kyun's output. Copy the 64-character **checkpoint** fingerprint from the authenticated designation into the prompt below. The digest is public.

```sh
cd "$HOME/strata-steward-review"
printf 'Checkpoint SHA-256 from the authenticated designation: '
IFS= read -r trusted_checkpoint
sh kyun-steward.sh sign "$trusted_checkpoint"
sh kyun-steward.sh verify "$trusted_checkpoint"
```

OpenSSL prompts you to unlock your steward key on Kyun. The script signs the pinned statement using ML-DSA-65 with empty context. Both readers must accept the detached signature before it appears at `$HOME/.strata-steward-pq01/public/adoption.sig`. A repeated sign command verifies the existing file. If the expected checkpoint, local public key, statement or signature differs, the helper stops.

For publication, provide the authenticated designation permalink and only these three public files: `checkpoint.json`, `steward-public.pem`, and `adoption.sig`. The original release remains unsigned in the published history until this evidence is attached and verified. [Original verification instructions](https://github.com/introducingai/trenches/blob/0f51492b0842c55cca3dc62838f4c55ef9fc42f5/strataproof/pq01/adoption/release/README.md)
