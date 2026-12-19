// Fictional press pigments applied over the archaeological shape and its stone substrate.
export const pigments = Object.freeze([
  {
    id: 'acid-press', name: 'Acid Press', origin: 'Paste room',
    story: 'Flybills went into the paste bath by the armful. Sulfur yellow floated to the top, and each torn magenta sheet left a line in the cut.',
    surface: '#DAFF18', seam: '#FF278F', edge: '#28DBDE', floor: '#5A217B', ink: '#1A1027',
  },
  {
    id: 'ultraviolet', name: 'Ultraviolet', origin: 'Exposure room',
    story: 'Abandoned stencil screens kept exposing after the lamps went out. Violet settled on the raised faces and cyan collected along their cut edges.',
    surface: '#B957FF', seam: '#1FEBED', edge: '#FF4EA5', floor: '#243C84', ink: '#13122F',
  },
  {
    id: 'solar-ink', name: 'Solar Ink', origin: 'Drying roof',
    story: 'Editions dried in stacks beneath a second sun. Orange varnish hardened on the exposed sheets and pink ink stayed wet between them.',
    surface: '#FF931C', seam: '#FF319A', edge: '#F5FF60', floor: '#69317F', ink: '#21102C',
  },
].map(Object.freeze));

export function pigmentForEdition(id) {
  if (!Number.isInteger(id) || id < 1 || id > 4000) throw RangeError('Choose an edition from 1 to 4000.');
  // A permutation of the 4,000 serials keeps the three runs balanced without consuming a shape seed.
  const index = ((id - 1) * 1327 + 1) % 4000;
  return pigments[index % pigments.length];
}
