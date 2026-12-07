import {craftFittings} from './craft-fittings.mjs';
import {residentBirth} from './pair-profile.mjs';
import {layers,recipes} from './resident-anatomy-data.mjs';

export function anatomyPlate(id,version='gen0') {
  if (!['gen0','gen0-v1','gen0-v2'].includes(version)) throw new RangeError('Unknown Gen 0 artwork version');
  const revised=version==='gen0-v2';
  const birth=residentBirth(id);
  const recipe=recipes[id-1];
  const [background,core,garment,hat,tool]=recipe.map(key=>layers[key]);
  const clip=garment.body_clip;
  const images=recipe.map((key,index)=>{
    const layer=layers[key];
    if(!layer.uri)return '';
    const [x,y]=layer.placement??[0,0];
    const size=1254*(layer.scale??1);
    return '<image '+(index===1&&clip?'clip-path="url(#body)" ':'')+'x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" href="'+layer.uri+'"/>';
  });
  const fitting=revised?craftFittings[birth.craft.name]:undefined;
  if(fitting)images.splice(4,0,fitting.svg);
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1254 1254">'+(clip?'<defs><clipPath id="body"><polygon points="'+clip.map(p=>p.join(',')).join(' ')+'"/></clipPath></defs>':'')+images.join('')+'</svg>';
  const attributes=Object.entries({'Role':birth.craft.name,'Working habit':birth.habit,'Anatomy':core.anatomy,'Face':core.name,'Clothing':garment.name,'Headwear':hat.name,'Instrument':tool.name,'Equipped school':tool.school,'Atmosphere':background.name}).map(([trait_type,value])=>({trait_type,value}));
  if(fitting)attributes.push({trait_type:'Craft fitting',value:fitting.name});
  return {name:birth.craft.name+' / '+String(id).padStart(4,'0'),svg,attributes,properties:{profile:revised?'trenches/resident-anatomy-study/2':'trenches/resident-anatomy-study/1',kind:'resident',edition:id,recipe:{family:birth.craft.name,layers:recipe},preferredMethod:birth.preferredMethod}};
}
