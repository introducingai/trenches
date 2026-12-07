"""Start a private Anvil 1.7.1 and replay actual transactions in original action order.

python local_replay.py calls.json local-result.json
Optional ANVIL_BIN path and VERIFIER_HEX path. No remote transaction submission.
"""
import argparse
import json
import os
import shutil
import socket
import subprocess
import tempfile
import time
from pathlib import Path
from rpc_measure import PUBLIC_RPC, byte_hash, rpc

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("calls")
    parser.add_argument("output")
    args = parser.parse_args()
    config = json.loads(Path(args.calls).read_text())
    code_path = os.environ.get("VERIFIER_HEX")
    code = Path(code_path).read_text().strip() if code_path else rpc(PUBLIC_RPC,"eth_getCode",[config["verifier"],"latest"])
    if byte_hash(code) != "9455212a2d05daf31d2179f0440724bd6be77c5d717cab6c8a1d6c54c766c3a4":
        raise ValueError("unexpected ML-DSA verifier code")
    binary = os.environ.get("ANVIL_BIN") or shutil.which("anvil")
    if not binary:
        raise RuntimeError("Anvil not installed")
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0))
        port = sock.getsockname()[1]
    url = f"http://127.0.0.1:{port}"
    env = dict(os.environ)
    env["NO_PROXY"] = "127.0.0.1,localhost"
    os.environ["NO_PROXY"] = env["NO_PROXY"]
    with tempfile.TemporaryFile() as log, subprocess.Popen(
        [binary,"--host","127.0.0.1","--port",str(port),"--chain-id","31337","--hardfork","cancun",
         "--gas-limit","60000000","--silent"], env=env, stdout=log, stderr=log) as process:
        try:
            for _ in range(150):
                if process.poll() is not None: raise RuntimeError("private node exited")
                try:
                    with socket.create_connection(("127.0.0.1",port),timeout=.08): break
                except OSError: time.sleep(.04)
            if rpc(url,"eth_chainId",[]) != "0x7a69":
                raise ValueError("local chain mismatch")
            sender = rpc(url,"eth_accounts",[])[0]
            rpc(url,"anvil_setCode",[config["verifier"],code])
            rpc(url,"anvil_setCode",[config["adapter"],config["code"]])
            for k,v in config["manifest"].items():
                rpc(url,"anvil_setStorageAt",[config["adapter"],k,v])
            calls = config["calls"]
            groups = {}
            for name in ["per-action","merkle"]:
                snap = rpc(url,"evm_snapshot",[])
                group = [c for c in calls if c["name"] == name]
                rows = []
                def transact(c):
                    tx = {"from":sender,"to":config["adapter"],"data":c["data"],"gas":"0x29f6300"}
                    h = rpc(url,"eth_sendTransaction",[tx])
                    for _ in range(150):
                        receipt = rpc(url,"eth_getTransactionReceipt",[h])
                        if receipt is not None: break
                        time.sleep(.03)
                    else: raise TimeoutError("private transaction did not mine")
                    return int(receipt["status"],16), int(receipt["gasUsed"],16)
                def rejects(c, expected):
                    tx = {"from":sender,"to":config["adapter"],"data":c["data"]}
                    try: rpc(url,"eth_call",[tx,"latest"])
                    except ValueError as exc:
                        if expected not in str(exc): raise
                        return
                    raise AssertionError(f"accepted negative control: {expected}")
                for case in config["negativeCases"]:
                    rejects(case, case["reason"])
                if name == "merkle":
                    rejects(next(c for c in group if c["method"] == "use"),"unopened")
                controls = [c["label"] for c in config["negativeCases"]]
                for c in group:
                    status,gas = transact(c)
                    if status != 1: raise AssertionError(f"{name} action {c['ordinal']} failed")
                    rows.append({"ordinal":c["ordinal"],"gasUsed":gas})
                    if c["method"] == "use" and "consumed membership replay" not in controls:
                        rejects(c,"already consumed")
                        controls.append("consumed membership replay")
                if name == "per-action":
                    rejects(group[0],"already consumed")
                    controls.append("consumed singleton replay")
                else:
                    rejects(group[0],"root already open")
                    controls.extend(["duplicate root opening","unopened root"])
                for c in group:
                    assert int(rpc(url,"eth_getStorageAt",[config["adapter"],c["consumedSlot"],"latest"]),16)==1
                groups[name]={"actionsConsumed":len(rows),"totalTransactionGasUsed":sum(r["gasUsed"] for r in rows),
                              "rejected":controls,"rows":rows}
                assert rpc(url,"evm_revert",[snap])
            output={"format":"strata.pq01-evm-local/1","evidence":"locally mined transactions with both strategies starting from the same snapshot",
                    "environment":subprocess.check_output([binary,"--version"],text=True).splitlines()[:2],
                    "fork":"cancun","chainId":31337,"fixtureSha256":config["fixtureSha256"],
                    "verifierCodeKeccak256":config["verifierHash"],"adapterCodeKeccak256":config["adapterHash"],"groups":groups}
            Path(args.output).write_text(json.dumps(output,indent=2)+"\n")
            print({k:v["totalTransactionGasUsed"] for k,v in groups.items()})
        finally:
            process.terminate()

if __name__ == "__main__":
    main()
