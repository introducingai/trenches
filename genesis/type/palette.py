"""The locked Genesis inks (palette v2), read from palette.json at the kit root. Nothing else defines a colour."""
import json
from pathlib import Path

_INKS = json.loads((Path(__file__).resolve().parents[1]/'palette.json').read_text(encoding='utf-8'))
BONE, SAND, INK, PLUM, NAVY, MINT, MUSTARD, TERRACOTTA, RUST, SIGNAL = (_INKS[k] for k in (
    'bone', 'sand', 'ink', 'plum', 'navy', 'mint', 'mustard', 'terracotta', 'rust', 'signal'))
# Palette v1 names, kept so existing recipes keep their roles: ochre became mustard, verdigris became mint.
OCHRE, VERDIGRIS = MUSTARD, MINT
