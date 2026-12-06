// Original relief cuts for the first Trenches print kit. Each block is a 64-unit square.
// The exposed face of the paper is ivory. All dark marks use the impression's chosen ink.
const paper='#fff2d4';
const draw=(d,fill='none',width=2)=>'<path d="'+d+'" fill="'+fill+'" stroke="currentColor" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"/>';
const solid=d=>'<path d="'+d+'" fill="currentColor"/>';
const spot=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="currentColor"/>';
export const papers=['#f4e8cd','#e8e9d6','#e7d7be','#e5e4dc'];
export const inks=['#282820','#942f24','#19534e','#574334','#36496c'];
export const cuts=[
  {name:'Exchange clerk',svg:
    draw('M12 17L53 13 55 44 14 48Z',paper,2.6)+draw('M16 37l8-9 7 4 8-12 9 2M19 19l9-1m-9 4l5-1', 'none',1.3)+
    solid('M23 25l9-3-1 4-6 3zm15-6l8-2 1 3-9 3z')+spot(28,27,2)+spot(42,23,2)+
    draw('M32 33l3-2 2 2m-11 5q8 5 17-3')+draw('M12 26l-8 9 6 3m44-15 7 5-4 4M24 48l-1 8-8 2m27-12 4 8 7-1', 'none',3)+
    draw('M14 60l9-2m25-1 7-1','none',1)},
  {name:'Reserved chair',svg:
    draw('M18 7l24 3-1 26-24-3Z',paper,2.5)+draw('M20 12l18 2m-18 3 17 2m-17 3 17 2','none',1.2)+
    draw('M15 33l25 3 12 7-25 4Z',paper,2)+draw('M16 34l-2 17m13-5-1 13m24-16-1 12m-9-19-1 15','none',3)+
    draw('M31 14l10-3 4 10-10 3Z',paper,1.5)+spot(38,15,1.3)},
  {name:'Soup with a coin',svg:
    draw('M6 31q24-10 51-3-2 21-23 23Q14 53 6 31Z',paper,2.6)+draw('M6 31q23 8 51-3M20 52q13 4 25-1M14 36l5 8m1-7 3 5','none',1.7)+
    draw('M26 28q-9-5-2-12 3-4 0-8M35 25q-4-4 0-8M44 28q7-11 12-14','none',2)+
    draw('M36 29q-1-8 6-10 7-1 6 6l-2 4',paper,1.6)+draw('M40 26l4-3','none',1.3)},
  {name:'After-hours receiver',svg:
    draw('M8 23l49-4 1 29-49 5Z',paper,2.5)+draw('M15 23L43 5m-32 22 43-5M36 30l17-1m-17 5 17-1m-17 6 17-1', 'none',1.6)+
    draw('M12 40a9 9 0 1 0 18 0 9 9 0 1 0-18 0Z')+spot(21,40,3)+draw('M43 12q7 0 12 5m-10-10q10 0 16 7','none',1.3)},
  {name:'Long receipt',svg:
    draw('M18 6l29 1-1 48-5-3-4 4-5-4-5 4-4-4-6 3Z',paper,2.3)+
    draw('M22 12l18 1m-18 4h10m-10 5 17 1m-17 5h8m5 0h5m-18 4 11 1m4 0h3m-18 5 17 1m-17 4h5m3 0h9','none',1.7)},
  {name:'Pasted correction',svg:
    draw('M4 14l54-5 3 33-6-1-4 6-7-3-5 5-7-3-6 4-5-2-7 5-7-3Z',paper,2.3)+
    solid('M11 22l37-4 1 5-37 4zm1 11 28-3 1 4-28 3z')+draw('M51 36l7-3-1 5','none',1.5)},
  {name:'Broken film gate',svg:
    draw('M4 9l24-3 2 49-23 3Z M35 13l24-2 1 44-23 2Z',paper,2.1)+
    draw('M10 19l12-2 2 24-12 2zm31 4 12-1 1 21-12 1z','none',1.8)+
    solid('M9 12h4v3H9zm8-1h4v3h-4zM11 48h4v3h-4zm8-1h4v3h-4zm20-30h4v3h-4zm8-1h4v3h-4zM41 48h4v3h-4zm8 0h4v3h-4z')+
    draw('M25 33l14-5m-13 9 14-5','none',1.3)},
  {name:'Grease-pencil horns',svg:
    solid('M3 8l18 11-7-16 18 14L47 2l-4 16L61 7 48 29l-9-6-8 6-9-5-7 7z')+
    draw('M11 41q11 11 22-2 8 10 20-3m-30 8-1 9m18-11-1 7','none',3.9)},
  {name:'Printer speech slug',svg:
    draw('M5 13l53-4 1 28-26 3-13 12 2-11-15 1Z',paper,2.3)+
    draw('M13 22l35-3m-34 9 23-2','none',3.8)},
  {name:'Night bed',svg:
    draw('M6 16l4 36m0-14 44-4 3 14M11 35l7-12 28-3 8 14Z',paper,2.4)+
    draw('M14 31q-1-7 5-8t8 5l-2 3Z',paper,1.6)+draw('M28 24l17-2 6 8-25 2Z',paper,1.6)+
    draw('M39 12l5-1-3-5 6-1m3 8 5-1-3-4 6-1','none',1.2)},
  {name:'Raised banner',svg:
    draw('M14 7l1 48M16 11q10-7 20-2 9 6 18 0l-1 24q-11 7-20 0-8-5-17 3Z',paper,2.8)+
    draw('M21 17q9-4 16-1t12 1M20 24q9-4 16 0', 'none',1.5)},
  {name:'Shift whistle',svg:
    draw('M11 25l34-4 8 7-18 5q1 13-13 15-13-1-11-14Z',paper,2.6)+
    draw('M17 35a5 5 0 1 0 10 0 5 5 0 1 0-10 0Zm28-20 8-8m-2 13 9-2', 'none',1.7)},
  {name:'Paper return',svg:draw('M54 8 13 9 10 56l37-1M14 12l31-1M13 52l25 1M10 23l5-1m-6 12 6-1m-6 12 5-1','none',.8)},
  {name:'Two registration frames',svg:draw('M4 8h23v37H4zm31 10h24v37H35zM3 49l12 1m31-36h13','none',.85)},
  {name:'Repeated slots',svg:draw('M4 50l6-38m5 40 6-39m5 39 6-38m5 40 6-38m5 39 6-35','none',.8)},
  {name:'Traversed fold',svg:draw('M2 47l11-9 7 4 6-15 9 4 5-12 10 3 11-14m-57 46 7-4m29-15 6-7','none',.85)}
];
// All marks, including the registration ticks, belong to this kit. No external fonts or images.
export const startSvg='<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 240 240">';
export const ticks='<defs><clipPath id="pl"><rect width="32" height="64"/></clipPath><clipPath id="pr"><rect x="32" width="32" height="64"/></clipPath></defs><path d="M5 12V5h7m216 0h7v7m0 216v7h-7m-216 0H5v-7" fill="none" stroke="#81765e" stroke-width=".8"/>';
