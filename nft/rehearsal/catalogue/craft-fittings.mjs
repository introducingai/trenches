// Gen 0 v2 studio equipment. Coordinates use the original 1,254 px portrait rig.
const finishes = `<defs>
  <linearGradient id="brushed" x2=".63" y2="1" gradientUnits="objectBoundingBox">
    <stop stop-color="#f3e4ba"/><stop offset=".16" stop-color="#ad9c80"/><stop offset=".38" stop-color="#e2d4ae"/><stop offset=".54" stop-color="#706d68"/><stop offset=".7" stop-color="#beb5a1"/><stop offset="1" stop-color="#4b4644"/>
  </linearGradient><linearGradient id="inksteel" x2=".3" y2="1"><stop stop-color="#768180"/><stop offset=".23" stop-color="#3e4b4e"/><stop offset=".64" stop-color="#21282b"/><stop offset="1" stop-color="#0d1417"/></linearGradient>
</defs>`;

function reel(cx,cy,r) {
  const holes = Array.from({length:5},(_,i)=>`<ellipse cx="0" cy="-51" rx="20" ry="30" transform="rotate(${i*72+12})"/>`).join('');
  return `<g transform="translate(${cx} ${cy}) rotate(-18) scale(${r/100} ${r/107})">
    <defs><mask id="spool${r}"><circle r="99" fill="white"/>${holes}</mask></defs>
    <circle r="97" fill="#323333" stroke="#16191b" stroke-width="6"/><circle r="81" fill="#261e1c" stroke="#99816d" stroke-width="5"/>
    <circle r="99" fill="url(#brushed)" mask="url(#spool${r})"/><circle r="95" fill="none" stroke="#e4d9c4" opacity=".55" stroke-width="3"/>
    <circle r="15" fill="#333e42" stroke="#e0cda5" stroke-width="4"/><path d="M-7 0h14" stroke="#a8b4b1" stroke-width="4"/>
  </g>`;
}

const film = `<g transform="rotate(8 1070 910)">
  <path d="M993 957q-59-116-109-52t50 160q70 60 103 145l45-40q-31-75-108-142t-52-97q22-20 42 51z" fill="#45281e" stroke="#b18b68" stroke-width="7"/>
  <path d="M974 973q-45-98-71-45t55 118q72 62 103 145" fill="none" stroke="#e1c09a" stroke-width="7" stroke-dasharray="8 12"/>
  <path d="M971 954l54-81 116 25 24 176-122 75-83-44z" fill="url(#inksteel)" stroke="#1d2524" stroke-width="12"/>
  ${reel(1066,844,128)}${reel(1027,1004,72)}
</g>`;

const typeRack = `<g transform="rotate(12 1037 960)">
  <path d="M913 929l37-181 193-32 35 29-7 173-29 70-4 99-65 55-122-32z" fill="url(#inksteel)" stroke="#212728" stroke-width="12" stroke-linejoin="round"/>
  <path d="M949 868l-6-111 39-13 26 14 1 103z M1013 852l-4-132 44-13 27 17 0 121z M1083 837l-5-158 47-12 30 16-7 145z" fill="url(#brushed)" stroke="#343a3b" stroke-width="6" stroke-linejoin="round"/>
  <path d="M919 893l229-50 20 20-11 97-216 57-32-26z" fill="url(#brushed)" stroke="#3b3934" stroke-width="8"/>
  <path d="M937 923l205-45-4 56-197 53z" fill="#20292a"/><path d="M953 946l47-11m16-4 53-13m15-3 38-10" stroke="#e5d7b6" stroke-width="11"/>
  <path d="M937 1012l214-54m-201 77 197-50" fill="none" stroke="#9b998a" stroke-width="6"/>
</g>`;

export const craftFittings = Object.freeze({
  Splicer: {name:'Shoulder winding reels', svg:finishes+film},
  Captionist: {name:'Stepped type chase', svg:finishes+typeRack}
});
