"""Fail if any Genesis plate uses a colour outside palette.json, or any translucency."""
import json, re, sys
from pathlib import Path
root = Path(__file__).resolve().parents[1]
allowed = {v.upper() for k, v in json.loads((root/'palette.json').read_text()).items() if k != 'note'}
bad = []
for svg in sorted((root/'public').glob('*/plate.svg')):
    text = svg.read_text(encoding='utf-8')
    colours = {c.upper() for c in re.findall(r'#[0-9a-fA-F]{6}\b', text)}
    if colours - allowed:
        bad.append(f'{svg.parent.name}: off-palette {sorted(colours - allowed)}')
    if re.search(r'\b(opacity|fill-opacity|stroke-opacity)\s*[=:]', text) or 'rgba(' in text:
        bad.append(f'{svg.parent.name}: translucency')
    signal = text.upper().count('#F24723')
if bad:
    sys.exit('\n'.join(bad))
print(f'{len(list((root/"public").glob("*/plate.svg")))} plates use only the locked palette, with no translucency.')
