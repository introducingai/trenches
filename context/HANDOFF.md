# HANDOFF

The brief the orchestrator sends a worker, and the report the worker sends back. Copy both blocks as written.

## Brief (orchestrator → worker)

```
TASK T-___  ·  type: ___  ·  size: S/M/L
You are a worker on The Trenches. The attached pack is the shared record: treat
NOW, LOCKED and DECISIONS as true, and anything you remember from elsewhere as
unverified. Do not reopen anything in LOCKED.

GOAL: one sentence, the outcome.
INPUTS: files / branches / links, exactly.
CONSTRAINTS: the LOCKED lines that apply, plus budgets.
DONE WHEN: checks that prove it, e.g. "qa/compat.py passes", "SVG ≤ 24 KB, report bytes".
OUT OF SCOPE: what not to touch.
RETURN: the report format below, nothing else.
```

## Report (worker → orchestrator)

```
REPORT T-___  ·  model: provider/model/effort
DONE: yes / partly / no
CHANGED: files, branch, PR link
EVIDENCE: commands run + their real output (numbers, pass/fail)
NOT DONE / RISKS: plain list
QUESTIONS FOR MR G: only decisions only he can make
PROPOSED CANON:
  NOW: lines to change, or "none"
  DECISIONS: only if Mr G decided something in this task, quoted
  GLOSSARY / MAP: new terms or locations
```

The orchestrator applies PROPOSED CANON after checking it, then logs the task in the ledger.
