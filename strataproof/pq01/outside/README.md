# Replay A-01 as an outside operator

The studio recovered all nine published SSP1 packets with two readers. The open task is for someone who controls their own machine and works independently of the studio to reproduce the measurements and publish a report under their own public identity. This unpaid replay gives the operator credit for the checks they perform.

## Run the packet check

Download the [frozen A-01 kit](https://strataproof.z3c4.chatgpt.site/downloads/strata-first-match.tar.gz) and the [operator replay script](https://strataproof.z3c4.chatgpt.site/downloads/a-01-operator-replay.py). Python 3.12 or later is sufficient for packet verification. After download the check runs offline. It uses a temporary directory and needs no account credentials or wallet.

```sh
curl -fSLo strata-first-match.tar.gz https://strataproof.z3c4.chatgpt.site/downloads/strata-first-match.tar.gz
curl -fSLo a-01-operator-replay.py https://strataproof.z3c4.chatgpt.site/downloads/a-01-operator-replay.py
python3 a-01-operator-replay.py replay strata-first-match.tar.gz --operator YOUR-GITHUB-LOGIN --out a-01-report.json
```

The script checks the archive SHA-256 against `5b8191a713302c13dbb12f4c4839a8419f4ca036111c752718973fb08c34d132`. For an independent copy of the inputs, the [frozen source commit](https://github.com/introducingai/trenches/commit/79ed3aa546f1b3ca542814a387206b380f54b23a) contains the freeze and corpus manifests.

The reader checks all recovered pixels, score totals, winners and nine rejection controls. The expected scores are 51,186 bytes for Studio Refine, 51,198 for Plane Search and 51,764 for the reference grid. To rerun both solvers and the baseline as well, add `--rerun-solvers` and choose a fresh output filename. Full reruns require Node, Pillow and FFmpeg with libjxl. The kit README records the studio's versions. The full check compares all nine newly generated packets byte for byte. If your environment produces a difference, share the error, versions and first divergent asset.

## Submit the result

Open an [A-01 replay issue](https://github.com/introducingai/trenches/issues/new?title=A-01%20outside%20operator%20replay) from the GitHub account named in the report. Paste the complete JSON into a code block. In one sentence state who controlled the machine, whether you or your employer operate the Strata studio or helped produce this match, and whether you ran the solvers or verified the published packets. A public pseudonym is enough. Anyone can publish a disagreement the same way.

A maintainer checks the report offline with the command below, compares the submitter with the named account, and records the issue URL, report digest, scope and affiliation. Matching measurements demonstrate agreement. Operator attribution and independence require separate review. The repo issue contains the submission. Adoption and payment are separate decisions.

```sh
python3 a-01-operator-replay.py check strata-first-match.tar.gz a-01-report.json
```
