"""Optional maintenance build for the released Archivo outlines. Runtime rendering uses JSON only."""
import hashlib
import json
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont


ROOT = Path(__file__).resolve().parent
# Include Latin letters with accents used in Portuguese plus digits and all printable ASCII.
# Both edition labels and credits can be reproduced without platform or language-specific shaping.
ALPHABET = ''.join(map(chr, range(32, 127))) + 'ÀÁÂÃÇÉÊÍÓÔÕÚÜàáâãçéêíóôõúü’–—·'
atlas = {'version': 1, 'unitsPerEm': 1000, 'faces': {}, 'sources': {}}
for face in ['bold', 'display']:
    file = ROOT / f'archivo-{face}.woff2'
    font = TTFont(file)
    assert font['head'].unitsPerEm == atlas['unitsPerEm']
    glyphs = font.getGlyphSet()
    chars = font.getBestCmap()
    atlas['sources'][face] = hashlib.sha256(file.read_bytes()).hexdigest()
    shapes = atlas['faces'][face] = {}
    for ch in ALPHABET:
        glyph = glyphs[chars[ord(ch)]]
        outline = SVGPathPen(glyphs)
        glyph.draw(outline)
        shapes[ch] = [glyph.width, outline.getCommands()]

(ROOT / 'archivo-atlas.json').write_bytes((json.dumps(atlas, ensure_ascii=False,
      separators=(',', ':'), sort_keys=True) + '\n').encode('utf-8'))
