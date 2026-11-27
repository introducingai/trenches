// Metres from Wessex Archaeology, report 113940.02 §5.4.2.
// The cutaway illustrates reported proportions. The press and its type are original.
export const aidPost = Object.freeze({width:4, length:3.5, depth:1.5, southBench:0.8});
const ink='#28281f', chalk='#ece6cd', rust='#9c472c', grey='#746f5e';
const round=n=>Math.round(n*10)/10;

function project(x,y,z){
  return [round(244+100*x-49*y),round(82+23*x+37*y-85*z)];
}
const points=corners=>corners.map(p=>project(...p).join(',')).join(' ');
const face=(corners,fill,extra='')=>'<polygon points="'+points(corners)+'" fill="'+fill+'" '+extra+'/>';
const segment=(a,b,color,width=1)=>{
  const [x1,y1]=project(...a),[x2,y2]=project(...b);
  return '<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" fill="none" stroke="'+color+'" stroke-width="'+width+'"/>';
};

// Relief printing transfers a mark only where an inked surface meets the sheet.
export function proof(placement){
  if(!['bench','aisle'].includes(placement))throw RangeError('Unknown paper placement.');
  return {headline:'FREE SEAT',reply:placement==='bench'?'BRING THE ROOM.':'',touchesBench:placement==='bench'};
}

export function cutaway(placement){
  const {touchesBench}=proof(placement),{width:w,length:l,depth:d,southBench:b}=aidPost;
  const stepHeight=.48; // Authored working height. The aid-post report gives the bench width.
  const lip=l-b, step=-d+stepHeight;
  const top=(x,y)=>[x,y,0],floor=(x,y)=>[x,y,-d],bench=(x,y)=>[x,y,step];
  const outline='stroke="'+ink+'" stroke-width="1.5" stroke-linejoin="round"';
  let art=face([top(-.3,-.3),top(w+.22,-.3),top(w+.22,0),top(0,0),top(0,l),top(-.3,l)],chalk,outline);
  art+=face([top(0,0),top(w,0),floor(w,0),floor(0,0)],'#a59f89',outline);
  art+=face([top(0,0),floor(0,0),floor(0,l),top(0,l)],'#827e6e',outline);
  art+=face([floor(0,0),floor(w,0),floor(w,l),floor(0,l)],'#cfc9b1',outline);
  art+=face([bench(0,lip),bench(w,lip),bench(w,l),bench(0,l)],'#f6edd0',outline);
  art+=face([bench(0,l),bench(w,l),floor(w,l),floor(0,l)],'#b2a88b',outline);
  art+=face([bench(w,lip),floor(w,lip),floor(w,l),bench(w,l)],'#8e8770',outline);
  for(let i=0;i<48;i++){
    const x=((i*47)%101)/101*w,y=((i*29)%89)/89*(lip-.28)+.12;
    art+=segment(floor(x,y),floor(Math.min(w,x+.075),y+.017),grey,.8);
  }
  for(let i=0;i<50;i++){
    const x=((i*39)%101)/101*w,y=lip+((i*23)%89)/89*b;
    art+=segment(bench(x,y),bench(Math.min(w,x+.12),y),grey,.9);
  }
  for(let i=0;i<30;i++){
    const x=((i*37)%71)/71*w,z=-((i*23)%83)/83*d;
    art+=segment([x,0,z],[Math.min(w,x+.13),0,z+.015],grey,.85);
  }
  // The drawn type is a plate invented for this print; the chalk seat was uninscribed.
  const x0=1.45, x1=3.85,y0=touchesBench?lip+.04:.40, y1=y0+.67;
  const paper=(x,y)=>[x,y,step+.025];
  if(!touchesBench){
    const shadow=(x,y)=>[x,y,-d+.01];
    art+=face([shadow(x0,y0),shadow(x1,y0),shadow(x1,y1),shadow(x0,y1)],'#a49d84');
  }
  art+=face([paper(x0,y0),paper(x1,y0),paper(x1,y1),paper(x0,y1)],'#f4d377',outline);
  const p=project(x0+.16,y0+.42,step+.035);
  art+='<text transform="matrix(1 .23 -.56 .62 '+p.join(' ')+')" font-family="monospace" font-size="22" font-weight="bold" fill="'+ink+'">FREE SEAT</text>';
  const lhs=project(.63,l,step);
  art+='<circle cx="'+lhs[0]+'" cy="'+lhs[1]+'" fill="'+rust+'" r="4"/><path d="M'+lhs.join(' ')+'l-28 49h-39" fill="none" stroke="'+rust+'" stroke-width="1.4"/><text x="'+(lhs[0]-71)+'" y="'+(lhs[1]+67)+'" text-anchor="middle" fill="'+rust+'" font-family="monospace" font-size="13">CHALK BENCH</text>';
  return art;
}

export function impression(placement){
  const p=proof(placement);
  let plate='<path d="M183 68 L541 63 550 355 190 365Z" fill="#e2ceb0" stroke="'+ink+'" stroke-width="2"/><path d="M175 59 L536 54 539 349 181 358Z" fill="#f0d893" stroke="'+ink+'" stroke-width="2"/>';
  plate+='<g transform="rotate(-1 352 200)"><path d="M206 93H507" stroke="'+ink+'" stroke-width="8"/><text x="205" y="158" fill="'+ink+'" font-size="50" font-weight="bold" font-family="monospace">'+p.headline+'</text><path d="M206 174H507" stroke="'+ink+'" stroke-width="2"/>';
  if(p.touchesBench){
    for(let i=0;i<62;i++){
      const x=209+(i*71)%287,y=209+(i*39)%87;
      plate+='<path d="M'+x+' '+y+'l'+(3+i%12)+' -1" stroke="#8f613f" opacity=".55" stroke-width="'+(1+i%2)+'"/>';
    }
    plate+='<text x="206" y="264" font-family="monospace" font-weight="bold" font-size="29" fill="'+rust+'">'+p.reply+'</text>';
  }
  return plate+'</g>';
}

if(typeof document!=='undefined'){
  let lifted=false;
  const drawing=document.querySelector('#drawing'),form=document.querySelector('#sheet'),action=document.querySelector('#lift');
  const status=document.querySelector('#result'),title=document.querySelector('#art-title'),description=document.querySelector('#art-description');
  function draw(){
    const placement=form.elements.placement.value, onBench=placement==='bench';
    title.textContent=lifted?'Paper impression':'The chalk room';
    drawing.innerHTML=lifted?impression(placement):cutaway(placement);
    description.textContent=lifted?(onBench?'A cream print reads FREE SEAT. BRING THE ROOM.':'A cream print reads FREE SEAT above a blank lower half.'):
      'Oblique cutaway of a rectangular chalk room. A paper sheet '+(onBench?'rests on the southern bench.':'hovers above the deeper aisle.');
    status.textContent=lifted?(onBench?'Both lines took. The ledge left a second line in rust ink.':'Only the headline took. The lower half passed over air.'):(onBench?'The paper rests on the ledge.':'The paper hangs at ledge height over the aisle.');
    action.textContent=lifted?'Return to the room':'Lift the proof';
    action.setAttribute('aria-pressed',String(lifted));
  }
  form.addEventListener('change',()=>{lifted=false;draw();});
  action.addEventListener('click',()=>{lifted=!lifted;draw();});
  draw();
}
