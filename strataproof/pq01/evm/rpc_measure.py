"""Measure PQ-01 on Robinhood testnet using read-only calls and state overrides.

python rpc_measure.py calls.json result.json
Option --estimates also obtains transaction gas estimates, including the RPC's Nitro data fee model.
"""
import argparse
import concurrent.futures
import datetime as dt
import hashlib
import json
import os
import sys
import time
import urllib.error
import urllib.request

PUBLIC_RPC = "https://robinhood-sepolia-rpc.publicnode.com"

def rpc(url, method, params):
    payload = json.dumps({"jsonrpc": "2.0", "method": method, "id": 1, "params": params}).encode()
    request = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=45) as response:
                message = json.load(response)
            break
        except urllib.error.HTTPError as exc:
            if exc.code not in {429, 502, 503, 504} or attempt == 2:
                raise ValueError(f"{method} HTTP {exc.code}: {exc.read()[:260]!r}") from exc
        except (TimeoutError, urllib.error.URLError):
            if attempt == 2:
                raise
        time.sleep(2 ** attempt)
    if "error" in message:
        raise ValueError(f"{method}: {message['error']}")
    return message["result"]

def byte_hash(hex_data):
    return hashlib.sha256(bytes.fromhex(hex_data.removeprefix("0x"))).hexdigest()

def head(url):
    block = rpc(url, "eth_getBlockByNumber", ["latest", False])
    return {"number": int(block["number"], 16), "hash": block["hash"]}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("calls")
    parser.add_argument("output")
    parser.add_argument("--estimates", action="store_true")
    args = parser.parse_args()
    with open(args.calls) as f:
        config = json.load(f)
    url = os.environ.get("RH_TESTNET_RPC", PUBLIC_RPC)
    if int(rpc(url, "eth_chainId", []), 16) != 46630:
        raise ValueError("unexpected chain")
    pinned_runtime = "9455212a2d05daf31d2179f0440724bd6be77c5d717cab6c8a1d6c54c766c3a4"
    if byte_hash(rpc(url, "eth_getCode", [config["verifier"], "latest"])) != pinned_runtime:
        raise ValueError("verifier runtime differs from the pinned benchmark")
    first = head(url)
    def measure(call):
        transaction = {"to": config["adapter"], "data": call["data"]}
        overrides = {config["adapter"]: {"code": config["code"], "stateDiff": call["stateDiff"]}}
        params = [transaction, "latest", overrides]
        data = rpc(url, "eth_call", params)
        if len(data) != 194:
            raise ValueError("adapter result has the wrong length")
        row = {k:call[k] for k in ("name","ordinal","method","signer","pathLength")}
        row.update({"executionGas": int(data[2:66],16), "l2Block": int(data[66:130],16),
                    "previousL2BlockHash": "0x"+data[130:], "calldataBytes": (len(call["data"])-2)//2,
                    "calldataSha256": byte_hash(call["data"])})
        if args.estimates:
            row["estimatedTransactionGas"] = int(rpc(url, "eth_estimateGas", params),16)
        return row
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:
        rows = []
        for row in executor.map(measure, config["calls"]):
            rows.append(row)
            if len(rows) % 10 == 0:
                print(f"Measured {len(rows)}/{len(config['calls'])} calls", file=sys.stderr, flush=True)
    totals = {}
    for name in ("per-action", "merkle"):
        group = [r for r in rows if r["name"] == name]
        assert [r["ordinal"] for r in group] == list(range(config["actions"]))
        totals[name] = {"actions":len(group),"mldsaChecks":sum(r["method"] != "use" for r in group)}
        for metric in ("executionGas","estimatedTransactionGas","calldataBytes"):
            if metric in group[0]:
                totals[name][metric] = sum(r[metric] for r in group)
    output = {"format":"strata.pq01-evm-robinhood/1","evidence":"read-only eth_call with a temporary adapter and pre-state overrides",
        "chainId":46630,"blockTag":"latest","headBefore":first,"headAfter":head(url),
        "completedUTC":dt.datetime.now(dt.timezone.utc).isoformat(), "fixtureSha256":config["fixtureSha256"],
        "seed":config["seed"],"verifier":config["verifier"],"verifierCodeKeccak256":config["verifierHash"],
        "adapterCodeKeccak256":config["adapterHash"],"compiler":config["solc"],
        "executionGasDefinition":"Gas consumed from entry to just after signature, membership, binding and accounting. Excludes intrinsic gas, calldata posting, RPC bookkeeping and the report.",
        "estimateDefinition":"eth_estimateGas for each simulated transaction at latest, including its RPC-estimated fees and adapter report. No block inclusion.",
        "totals":totals,"rows":rows}
    with open(args.output,"w") as f:
        json.dump(output,f,indent=2)
        f.write("\n")
    print(json.dumps(totals))

if __name__ == "__main__":
    main()
