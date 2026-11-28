"""Render the audit tables from the two held-out JSON results."""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
load = lambda v: json.loads((HERE / f"scene-agency-v{v}-holdout.json").read_text())
v3,v4 = load(3),load(4)
pct=lambda n:f"{100*n:.2f}%"
num=lambda n:f"{n:,.2f}".rstrip('0').rstrip('.')
rate=lambda c:pct(c['perAppearance'])
def cell(panel,k):return panel['cells'][k]
def ranking(c):return f"{num(c['credit'])} / {c['appearances']:,} ({rate(c)})"
def comparison(p,k):
    delta=p['agency'][k]['delta'];lo,hi=delta['clustered95']
    return f"{100*delta['perAppearance']:+.2f} [{100*lo:+.2f}, {100*hi:+.2f}]"
lines=[]
def add(*args):lines.extend(args)
add('# Dealt-scene and editing-choice audit','',
    'Each panel contains 3,072 fresh four-resident rooms. Each of the 24 material combinations appears in 512 rooms per panel. The predictor learned on a separate 1,536-room training panel. The balanced panel crosses the six briefs with every role/family assignment. The live panel fixes the Billposter at #3 and samples the other three seats as the service does. Every result below uses resident ballots and splits joint wins among the tied prints.','')
add('| Held-out panel | Press | Scene rates inside 15–35% | Scene-only predictor | Pooled families inside 22–28% | Tied rooms |',
    '| --- | --- | ---: | ---: | ---: | ---: |')
for pn in ['balanced','live']:
    a,b=v3['panels'][pn],v4['panels'][pn]
    assert a['inputSha256']==b['inputSha256']
    assert a['openingDraftsSha256']==b['openingDraftsSha256']
    for v,p in [(3,a),(4,b)]:
        pred=p['prediction']['fractional']
        add(f"| {pn.title()} | v{v} | {24-len(p['misses']['scenes'])}/24 | {rate(pred)} | {4-len(p['misses']['families'])}/4 | {p['jointWins']:,} |")
add('','The pre-decision predictor selects the dealt scene with the highest training win rate for the observed brief. A uniform prediction earns 25% split-win credit. A separate hit-any-joint measure and its matched chance reference appear in the raw reports. Opening-draft and input hashes match across press versions in both panels.','')
add('## All dealt scenes','','The left column identifies the unchanged setup on the original playbill. Values are fractional wins per appearance.','',
    '| Brief and opening line | v3 balanced | v4 balanced | v3 live | v4 live |','| --- | ---: | ---: | ---: | ---: |')
for k,scene in v4['sceneNames'].items():
    names=[rate(cell(v['panels'][pn],k)) for pn in ['balanced','live'] for v in [v3,v4]]
    add('| '+k+' · '+scene['setup']+' | '+' | '.join(names)+' |')
add('','## Family and fixed-host exposures','','Values show fractional wins, appearances and win rate. In the live panel #3 is always the returned-enclosure Billposter. The raw results include all 16 role/family cells and their room-clustered intervals.','',
    '| Cell | v3 balanced | v4 balanced | v3 live | v4 live |','| --- | ---: | ---: | ---: | ---: |')
for k in ['traverse','court','return','comb','captionist/comb','captionist/return','host3']:
    names=[ranking(cell(v['panels'][pn],k)) for pn in ['balanced','live'] for v in [v3,v4]]
    add('| '+k+' | '+' | '.join(names)+' |')
add('','## What the selected edit changes','','One contestant changes its final print in a four-person room. Its draft, opponents and the other finals stay fixed. Each panel supplies 12,288 such contestant trials. For “Other offered edit”, average that contestant’s legal alternatives with equal weight. Own credit is one for a sole win and the appropriate fraction for a joint win. The paired difference is actual minus counterfactual, in percentage points, with a room-clustered 95% interval.','',
    '| Panel | Substitute | Actual own credit | Substitute credit | Paired difference | Different winners | Any peer changed ranking |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: |')
for pn in ['balanced','live']:
    p=v4['panels'][pn]
    for method,label in [('otherLegal','Other offered edit'),('noEdit','Original draft')]:
        k=method+'/all';g=p['agency'][k]
        add(f"| {pn.title()} | {label} | {rate(g['actual'])} | {rate(g['alternative'])} | {comparison(p,k)} | {rate(g['changedWinners'])} | {rate(g['changedPeerBallot'])} |")
add('','Both panels contain 24,576 actual-versus-alternative comparisons and 12,288 actual-versus-draft comparisons each. The table gives equal weight to each contestant. The source data also give the fractions of substitutions that helped, hurt or tied each resident, the fraction of the three peer ballots that changed, and all four maker-level breakdowns. A change of winner is evidence that the choice mattered to the simulated jury. A negative paired difference means the substitute earned more credit on average.','',
    '## Information available after editing','','These predictors use information visible after the resident has chosen. “Selected method” combines the dealt scene with the role-specific intervention. “Final wording” uses the ordered printed caption strings within the brief. A four-appearance prior smooths each training cell toward its original scene rate.','',
    '| Panel | Scene alone | Selected method | Final wording | Unseen selected methods | Unseen wording |','| --- | ---: | ---: | ---: | ---: | ---: |')
for pn in ['balanced','live']:
    p=v4['panels'][pn]['prediction']
    add('| '+pn.title()+' | '+' | '.join(rate(p[k]) for k in ['fractional','selectedFeature/fractional','wording/fractional','selectedFeature/unseenFeatureShare','wording/unseenFeatureShare'])+' |')
add('','## Prespecified point-estimate misses','')
for pn in ['balanced','live']:
    p=v4['panels'][pn];m=p['misses']
    scenes=', '.join(k+' '+rate(cell(p,k)) for k in m['scenes']) or 'none'
    fam=', '.join(k+' '+rate(cell(p,k)) for k in m['families']) or 'none'
    pred='above 35%' if m['predictor'] else 'within 35%'
    add(f"- **{pn.title()}**. Scenes outside the band — {scenes}. Families outside the band — {fam}. Scene predictor {rate(p['prediction']['fractional'])}, {pred}.")
add('','The thresholds concern this synthetic jury and these two sampling designs. Individual scene intervals have no multiple-comparisons adjustment. Human judgments of joke quality, maker agency and geographic recognition require a separate reader study.','',
    '[Protocol](scene-agency-protocol.md) · [Audit program](scene-agency-audit.mjs) · [v3 training](scene-agency-v3-train.json) · [v3 holdout](scene-agency-v3-holdout.json) · [v4 training](scene-agency-v4-train.json) · [v4 holdout](scene-agency-v4-holdout.json)')
(HERE/'scene-agency-results.md').write_text('\n'.join(lines)+'\n')
