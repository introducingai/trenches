"""Render the PQ-01 model and Captionist observation from the verified receipts."""
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D

here = Path(__file__).resolve().parent
data = json.loads((here / "robinhood-comparison.json").read_text())
opening = data["open"]["gasUsed"]
claims = data["claims"]
claim_average = sum(claim["gasUsed"] for claim in claims) / len(claims)
observed_pq = data["gas"]["openPlusClaimsPerPrint"] / 1e6
observed_captionist = data["baseline"]["gasPerPrint"] / 1e6
sizes = list(range(1, 17))
curve = [(opening / n + claim_average) / 1e6 for n in sizes]

background = "#181a17"
ink = "#f5efdf"
muted = "#c2c5b8"
grid = "#363a34"
lime = "#d4f777"
peach = "#ffb391"

plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 13})
fig, ax = plt.subplots(figsize=(6.15, 5.12), dpi=145)
fig.patch.set_facecolor(background)
ax.set_facecolor(background)
fig.subplots_adjust(left=0.115, right=0.965, top=0.835, bottom=0.155)
fig.text(0.115, 0.93, "Gas per impression", color=ink, weight="bold", size=21)
fig.text(0.115, 0.875, "Millions of gas units", color=muted, size=13)
ax.set(xlim=(0.5, 16.5), ylim=(0, 16.2), xticks=[1, 5, 8, 12, 16],
       yticks=[0, 4, 8, 12, 16], xlabel="Impressions per signed authorization")
ax.xaxis.label.set_color(ink)
ax.xaxis.labelpad = 7
ax.tick_params(axis="both", length=0, pad=5, colors=muted)
for spine in ax.spines.values():
    spine.set_visible(False)
ax.spines["bottom"].set_visible(True)
ax.spines["bottom"].set_color(grid)
ax.grid(axis="y", color=grid, linewidth=0.8)
ax.set_axisbelow(True)
ax.plot(sizes, curve, color=lime, linewidth=1.8, linestyle=(0, (3, 2)),
        marker=".", markersize=3, zorder=2)
ax.scatter([1, 5, 16], [curve[i-1] for i in [1, 5, 16]],
           facecolor=background, edgecolor=lime, linewidths=1.7, s=42, zorder=3)
ax.scatter(8, observed_pq, color=lime, edgecolor=background, linewidths=1.0,
           s=72, zorder=4)
ax.scatter(5, observed_captionist, marker="D", color=peach, edgecolor=background,
           linewidths=0.9, s=54, zorder=4)

def label(n, value, x, y, color, align="left"):
    ax.annotate(f"{value:.2f}M", xy=(n, value), xytext=(x, y), textcoords="data",
                color=color, fontsize=12, ha=align, va="center",
                arrowprops={"arrowstyle": "-", "color": color, "lw": 0.75,
                            "shrinkA": 2, "shrinkB": 5})

label(1, curve[0], 1.65, 14.95, lime)
label(5, observed_captionist, 5.8, 6.2, peach)
label(5, curve[4], 3.65, 1.0, lime, "right")
label(8, observed_pq, 8.7, 3.9, lime)
label(16, curve[15], 15.9, 2.55, lime, "right")

legend_items = [
    Line2D([], [], color=lime, linestyle=(0,(3,2)), linewidth=1.8, label="PQ-01 projection"),
    Line2D([], [], linestyle="none", marker="o", color=lime, markersize=7,
           label="PQ-01 measured"),
    Line2D([], [], linestyle="none", marker="D", color=peach, markersize=6,
           label="Captionist v2 measured"),
]
ax.legend(handles=legend_items, loc="upper right", bbox_to_anchor=(1.01,1.005),
          handlelength=1.45, frameon=False, labelcolor=ink, fontsize=12.3,
          handletextpad=0.45, borderaxespad=0.1, labelspacing=0.45)
fig.savefig(here / "gas-curve.png", facecolor=background,
            metadata={"Title": "PQ-01 projected and observed gas per impression"},
            pil_kwargs={"optimize": True})
