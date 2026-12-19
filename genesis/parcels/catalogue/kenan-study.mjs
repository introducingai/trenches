// A reading of selected white unit symbols in the UTARP August 2001 plan.
// Coordinates are local illustration coordinates, not geographic or survey positions.
// Reproduction: PDF page 21, extract the 2163 x 3172 image, rotate 90 degrees
// clockwise to north-up, resize to a width of 1350 pixels with its aspect intact.
// Read each symbol center to the nearest pixel; symbols may be several pixels wide.
// Both axes below use the same scale. Divide both deltas by the SAME value to
// fit a slab while preserving observed bearings and relative distances.
export const kenanSource = {
  publication: 'Bradley J. Parker, Andrew Creekmore and Lynn Swartz Dodd, UTARP: A Preliminary Synthesis of the Cultural History of Kenan Tepe (2004)',
  figure: 'Figure 2, printed p. 567, August 2001 plan',
  dimensions: '2001 season summary, printed p. 582',
  figureUrl: 'https://collections.lib.utah.edu/dl_files/06/44/06448a84a351a883b7585afee376959f7806ee67.pdf#page=21',
  dimensionUrl: 'https://collections.lib.utah.edu/dl_files/06/44/06448a84a351a883b7585afee376959f7806ee67.pdf#page=36',
  projectUrl: 'https://opencontext.org/projects/3de4cd9c-259e-4c14-9b03-8b10454ba66e',
  reading: 'Trench centers are estimates read from the printed plan. Unit side lengths come from the field report. Simplified rectangular outlines, connecting routes, floors, wall depths and chambers are studio decisions.',
  reuse: 'The Open Context project record credits Bradley Parker and lists CC BY 4.0. The cited PDF has a separate publisher. This module contains independently recorded measurements and factual descriptions, with links to the originals. No map image or traced contour artwork is included.'
};

// x increases to page right, z increases to page bottom. The reference frame
// (450, 300) + 500 * (x, z) recovers the rounded pixel reading in the recipe above.
// sizeM stores the two reported side lengths. For F4 the report does not specify
// which side runs north/south. Size and orientation displayed in the edition can
// always be identified separately from the documentary center and dimensions.
export const kenanUnits = {
  C1:  {x: .046, z: .302, sizeM: [5, 5]},
  C2:  {x: .058, z: .370, sizeM: [5, 5]},
  C3:  {x: .066, z: .394, sizeM: [10, 10]},
  C4:  {x: .070, z: .312, sizeM: [10, 10]},
  D4:  {x: .350, z: .396, sizeM: [5, 10]},
  D5:  {x: .366, z: .382, sizeM: [5, 10]},
  F1:  {x: .844, z: .128, sizeM: [5, 5]},
  F2:  {x: .880, z: .066, sizeM: [5, 5]},
  F4:  {x: .854, z: .148, sizeM: [4, 5]},
  F7:  {x: .854, z: .056, sizeM: [10, 10]},
  F8:  {x: .880, z: .090, sizeM: [5, 10]},
  F10: {x: .702, z: .068, sizeM: [1, 1]}
};

// Each selection and its order are authored. The positions of the named units
// describe contemporary excavations. The order implies no archaeological passage,
// ancient room or historic connection. A separate lens can select a shorter walk.
export const kenanGroups = [
  {id:'area-c', label:'Area C, main mound', units:['C1','C4','C2','C3']},
  {id:'area-f', label:'Area F, lower settlement', units:['F7','F2','F8','F1','F4']},
  {id:'western-sounding', label:'F10 and the Area F cluster', units:['F10','F7','F2','F8']},
  {id:'mound-transect', label:'Areas C and D, main mound', units:['C1','C3','D4','D5']}
];
