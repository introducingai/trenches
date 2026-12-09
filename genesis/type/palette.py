"""The locked Genesis inks, read from palette.json at the kit root. Nothing else defines a colour."""
import json
from pathlib import Path

_INKS = json.loads((Path(__file__).resolve().parents[1]/'palette.json').read_text(encoding='utf-8'))
BONE, INK, SIGNAL, OCHRE, VERDIGRIS = (_INKS[k] for k in ('bone', 'ink', 'signal', 'ochre', 'verdigris'))
