// The static JSON import works offline in Node 22+ and browsers with JSON modules.
import atlas from './archivo-atlas.json' with { type: 'json' };

function escaped(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}

export function colophon(title, subtitle, status = 'Unsigned Genesis proposal', credit = 'The Trenches by Mr G') {
  const layout = [
    [title, 'display', 56, 945, '0.04', false],
    [subtitle, 'bold', 56, 974, '0.018', false],
    [status, 'bold', 968, 944, '0.017', true],
    [credit, 'bold', 968, 973, '0.017', true],
  ];
  const definitions = new Map();
  const lines = [];
  for (const [value, face, x, y, scale, endAligned] of layout) {
    const chars = Array.from(value);
    const shapes = atlas.faces[face];
    if (!chars.length || chars.some(ch => !Object.hasOwn(shapes, ch))) {
      throw new Error('Unsupported Archivo label: ' + value);
    }
    const width = chars.reduce((sum, ch) => sum + shapes[ch][0], 0);
    let cursor = endAligned ? -width : 0;
    const glyphs = [];
    for (const ch of chars) {
      const [advance, path] = shapes[ch];
      if (path) {
        const id = 'fc-' + face[0] + '-' + ch.codePointAt(0);
        definitions.set(id, '<path id="' + id + '" d="' + path + '"/>');
        glyphs.push('<use xlink:href="#' + id + '" x="' + cursor + '"/>');
      }
      cursor += advance;
    }
    lines.push('<g transform="translate(' + x + ' ' + y + ') scale(' + scale + ' -' + scale + ')">' + glyphs.join('') + '</g>');
  }
  const label = escaped([title, subtitle, status, credit].join(' / '));
  const paths = [...definitions.keys()].sort().map(key => definitions.get(key)).join('');
  return '<g id="genesis-colophon" role="img" aria-label="' + label + '" fill="#231A23" xmlns:xlink="http://www.w3.org/1999/xlink"><title>' +
    label + '</title><defs>' + paths + '</defs>' + lines.join('') + '</g>';
}
