import {normalizeStyle} from './recipe.mjs';

// A resident's mark is visual. No maker, edition or private seat value is written
// into the scene or its lettering. The explanation stays in the studio notebook.
const defaults = Object.freeze({
  billposter: 'line-pull',
  captionist: 'slogan-block',
  splicer: 'spot-ink',
  vandal: 'stencil-spray'
});

const treatments = [
  {rule:/slogan|caption graft|warning label|medical warning|official announcement|compliance notice/i,
    id:'slogan-block',reason:'The halfway instruction asks for legible poster lettering.'},
  {rule:/remove all green|one ink|misregister|two[ -]colou?r/i,
    id:'spot-ink',reason:'The halfway instruction calls for a limited colour palette.'},
  {rule:/make the image look older|linen|fabric|embroider|stitch/i,
    id:'stitch',reason:'The halfway instruction calls for an aged or textile surface.'},
  {rule:/more cursed|deep.?fr(y|ied)|overcompress/i,
    id:'deep-fry',reason:'The halfway instruction calls for image degradation.'},
  {rule:/outline|contour|silhouette/i,
    id:'line-pull',reason:'The halfway instruction asks for the figure’s contour.'},
  {rule:/spray|stencil|graffiti/i,
    id:'stencil-spray',reason:'The halfway instruction calls for a sprayed mark.'}
];

function seedOf(text) {
  let value=2166136261;
  for(const ch of text) value=Math.imul(value^ch.codePointAt(0),16777619);
  return value>>>0;
}

function seedStyle(id, seed, key, params={}) {
  return {id,version:1,seed:seedOf(JSON.stringify([seed,id,key])),params};
}

export function describeTreatments(scene) {
  return {
    sheet:scene.style??null,
    layers:scene.nodes.flatMap((node,index)=>node.style?[{index,style:node.style}]:[])
  };
}

export function dressResident(scene, {role,commission={},rule='',override=null}) {
  if(!Object.hasOwn(defaults,role)) throw new Error('Unknown resident craft.');
  const seat=commission?.seats?.find(s=>s.character===role);
  const seed=seedOf(JSON.stringify([commission?.decisionSeed??null,commission?.fieldRound??1,
    commission?.prompt??'',seat?.editionId??0,role]));
  const response=treatments.find(t=>t.rule.test(rule));
  const id=response?.id??defaults[role];
  // Both candidate layouts may already carry the opening treatment. Re-apply
  // it to the chosen revision, including layers introduced at halfway.
  const dressed={...scene,nodes:scene.nodes.map(n=>({...n}))};
  delete dressed.style;
  for(const n of dressed.nodes) delete n.style;
  if(override) {
    dressed.style=normalizeStyle(override);
  } else {
    const textLayers=dressed.nodes.filter(n=>n.type==='text'&&/[\p{L}\p{N}]/u.test(n.text));
    const images=dressed.nodes.filter(n=>n.type==='asset'&&n.category!=='backgrounds');
    if(id==='slogan-block'||(id==='line-pull'&&role==='billposter')){
      for(const [index,n] of textLayers.entries()){
        n.style=seedStyle('slogan-block',seed,'lettering-'+index,{column:100});
      }
    }
    if(id==='line-pull'||id==='stencil-spray'){
      const focal=images.find(n=>n.category==='memes')??images[0];
      const figures=id==='line-pull'?images:(focal?[focal]:[]);
      for(const [index,n] of figures.entries()) n.style=seedStyle(id,seed,'image-'+index);
      if(!figures.length) dressed.style=seedStyle(id,seed,'sheet');
    } else if(id!=='slogan-block'||!textLayers.length){
      const inks=/one ink/i.test(rule)?1:2;
      const params=id==='spot-ink'?{inks,offset:inks===1?0:3}:{};
      dressed.style=seedStyle(id,seed,'sheet',params);
    }
  }
  const chosen=override?.id??id;
  let reason='Opening treatment selected by the resident’s craft.';
  if (rule) reason=response?.reason??'The halfway rule changes the composition and keeps its craft treatment.';
  if (override) reason='The commission supplies a sheet treatment.';
  return {scene:dressed,choice:{id:chosen,reason,application:describeTreatments(dressed)}};
}
