// Each colour channel samples the same live backdrop through a slightly different
// curve. Neutral grey in the displacement texture leaves the page in place.
const svgNS = 'http://www.w3.org/2000/svg';
function svg(name, attributes = {}) {
  const element = document.createElementNS(svgNS, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

function surfaceMap(bottom) {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 80;
  const context = canvas.getContext('2d');
  const pixels = context.createImageData(canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y++) {
    const depth = bottom ? 1 - y / 79 : y / 79;
    for (let x = 0; x < canvas.width; x++) {
      const angle = x / 383 * Math.PI * 2;
      const thickness = .72 + .08 * Math.sin(angle * 2) + .05 * Math.cos(angle * 3);
      const t = Math.min(1, depth / thickness);
      const curve = Math.sin(Math.PI * t) * (1 - t);
      const i = (y * canvas.width + x) * 4;
      pixels.data[i] = 128 + 40 * curve * Math.sin(angle * 2 + t);
      pixels.data[i+1] = 128 + (bottom ? 1 : -1) * 185 * curve;
      pixels.data[i+2] = 128;
      pixels.data[i+3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);
  return canvas.toDataURL();
}

const filters = svg('svg', {width:0, height:0, 'aria-hidden':'true'});
filters.style.position = 'absolute';
const defs = svg('defs');
filters.append(defs);
document.body.append(filters);
const rims = ['top','bottom'].map(edge => {
  const id = 'strata-liquid-' + edge;
  const filter = svg('filter', {id, x:'0%', y:'0%', width:'100%', height:'100%', 'color-interpolation-filters':'sRGB'});
  filter.append(svg('feImage', {href:surfaceMap(edge === 'bottom'), x:'0%', y:'0%', width:'100%', height:'100%', preserveAspectRatio:'none', result:'curve'}));
  const channels = ['red','green','blue'];
  for (const [i, channel] of channels.entries()) {
    filter.append(svg('feDisplacementMap', {in:'SourceGraphic', in2:'curve', scale:52-i*5, xChannelSelector:'R', yChannelSelector:'G', result:'bend'}));
    const matrix = Array(20).fill(0);
    matrix[i*6] = 1;
    matrix[18] = 1;
    filter.append(svg('feColorMatrix', {in:'bend', type:'matrix', values:matrix.join(' '), result:channel}));
  }
  filter.append(svg('feComposite', {in:'red',in2:'green',operator:'arithmetic',k2:1,k3:1,result:'rg'}));
  filter.append(svg('feComposite', {in:'rg',in2:'blue',operator:'arithmetic',k2:1,k3:1}));
  defs.append(filter);
  const rim = document.createElement('div');
  rim.className = 'liquid-rim liquid-' + edge;
  rim.setAttribute('aria-hidden','true');
  document.body.append(rim);
  return rim;
});
const page = document.scrollingElement || document.documentElement;
let pending = false;
function measure() {
  pending = false;
  const distances = [page.scrollTop, page.scrollHeight-page.clientHeight-page.scrollTop];
  rims.forEach((rim,i) => {rim.style.opacity = String(Math.min(1,Math.max(0,distances[i]/40)));});
}
function schedule() {
  if (!pending) {pending = true; requestAnimationFrame(measure);}
}
addEventListener('scroll',schedule,{passive:true});
addEventListener('resize',schedule);
addEventListener('pageshow',schedule);
new ResizeObserver(schedule).observe(document.body);
measure();
