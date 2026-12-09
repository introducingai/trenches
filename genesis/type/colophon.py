"""Generate the Genesis plate's shared outlined Archivo colophon. No third-party packages."""
import json
from pathlib import Path
from palette import INK

ATLAS = json.loads(Path(__file__).with_name('archivo-atlas.json').read_bytes())['faces']


def escaped(value):
    return (value.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
                 .replace('"', '&quot;').replace("'", '&apos;'))


def colophon(title, subtitle, status='Unsigned Genesis proposal', credit='The Trenches by Mr G'):
    """Return a self-contained SVG group using 1024-square plate coordinates."""
    labels = [title, subtitle, status, credit]
    layout = [
        (title, 'display', 56, 945, '0.04', False),
        (subtitle, 'bold', 56, 974, '0.018', False),
        (status, 'bold', 968, 944, '0.017', True),
        (credit, 'bold', 968, 973, '0.017', True),
    ]
    definitions = {}
    lines = []
    for value, face, x, y, scale, end_aligned in layout:
        if not value or any(ch not in ATLAS[face] for ch in value):
            raise ValueError(f'Unsupported Archivo label: {value!r}')
        width = sum(ATLAS[face][ch][0] for ch in value)
        cursor = -width if end_aligned else 0
        glyphs = []
        for ch in value:
            advance, path = ATLAS[face][ch]
            if path:
                glyph_id = f'fc-{face[0]}-{ord(ch)}'
                definitions[glyph_id] = f'<path id="{glyph_id}" d="{path}"/>'
                glyphs.append(f'<use xlink:href="#{glyph_id}" x="{cursor}"/>')
            cursor += advance
        lines.append(f'<g transform="translate({x} {y}) scale({scale} -{scale})">'
                     + ''.join(glyphs) + '</g>')
    label = escaped(' / '.join(labels))
    paths = ''.join(definitions[key] for key in sorted(definitions))
    return (f'<g id="genesis-colophon" role="img" aria-label="{label}" fill="{INK}" '
            'xmlns:xlink="http://www.w3.org/1999/xlink"><title>' + label + '</title>'
            + '<defs>' + paths + '</defs>' + ''.join(lines) + '</g>')
