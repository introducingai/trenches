"""Regenerate key-reuse.svg from the six public Captionist measurements."""
import json
from pathlib import Path

import matplotlib as mpl
import matplotlib.pyplot as plt

root = Path(__file__).parent
report = json.loads((root / "robinhood-comparison.json").read_text())
series = {entry["id"]: entry["captionistSummary"] for entry in report["entries"]}
uses = range(1, 65)
mpl.rcParams.update({"svg.fonttype": "none", "svg.hashsalt": "strata-pq03-key-reuse",
                     "font.family": "DejaVu Sans"})
ink, muted, lime = "#f2f1e9", "#b9bfb4", "#d5ed99"
fig, ax = plt.subplots(figsize=(7, 4.2), layout="constrained", facecolor="#121510")
ax.set_facecolor("#121510")
styles = [("match-adapter", "ZKNox", lime, "-", 2.5),
          ("optimized", "Studio SHAKE-256", "#a4d5eb", "--", 1.6),
          ("reference", "Studio reference", "#d0a5b9", ":", 1.7)]
for key, label, color, style, width in styles:
    data = series[key]
    gas = [(data["meanVerificationGas"] + data["meanSetupGasPerScoredCase"] / n) / 1e6
           for n in uses]
    ax.plot(uses, gas, label=label, color=color, linestyle=style, linewidth=width)

ax.set_xscale("log", base=2)
ax.set_xlim(1, 64)
ax.set_ylim(0, 23)
ax.set_xticks([1, 2, 3, 4, 8, 16, 32, 64], labels=["1", "2", "3", "4", "8", "16", "32", "64"])
ax.set_yticks([0, 5, 10, 15, 20])
ax.grid(axis="y", color="#434a3e", linewidth=0.7)
ax.set_axisbelow(True)
for spine in ax.spines.values():
    spine.set_visible(False)
ax.tick_params(colors=muted, labelsize=11, length=0, pad=5)
ax.set_xlabel("Verifications with the same key", color=ink, fontsize=12, labelpad=8)
ax.set_ylabel("Million gas per verification", color=ink, fontsize=12, labelpad=8)
ax.legend(loc="upper right", frameon=False, labelcolor=ink, fontsize=11)
zk = series["match-adapter"]
cross_gas = (zk["meanVerificationGas"] + zk["meanSetupGasPerScoredCase"] / 3) / 1e6
ax.scatter([3], [cross_gas], s=35, color=lime, zorder=4)
ax.annotate("3 uses", (3, cross_gas), xytext=(-5, -25), textcoords="offset points",
            ha="right", color=lime, fontsize=11)
fig.savefig(root / "key-reuse.svg", metadata={
    "Title": "ML-DSA-65 verification gas by controller key reuse",
    "Description": "Mean verification gas plus cold key setup divided by key uses. Six public Captionist signatures at Robinhood testnet block 162368005.",
    "Date": None,
})
