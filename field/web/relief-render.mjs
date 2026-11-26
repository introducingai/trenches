import { addSlates } from './slate.mjs';
// A small WebGL 1 renderer for the relief. All material maps are generated once;
// the geometry, shadow atlas and light rig are shared across exhibition views.
const LIGHT = [-0.53, 0.76, 0.37];
const FLOOR = -0.945;
const shadowVertex = `
attribute vec3 aPosition;
uniform mat4 lightMatrix;
void main() { gl_Position = lightMatrix * vec4(aPosition, 1.0); }`;
const shadowFragment = `
precision highp float;
void main(){
  float z = clamp(gl_FragCoord.z, 0.0, 0.9999);
  vec2 packedDepth = fract(z * vec2(1.0,255.0));
  packedDepth.x -= packedDepth.y / 255.0;
  gl_FragColor = vec4(packedDepth,0.0,1.0);
}`;
const mainVertex = `
attribute vec3 aPosition, aNormal, aColor;
attribute float aMaterial;
uniform mat4 viewProjection, lightMatrix;
varying vec3 positionW, normalW, pigment, lightCoord;
varying float kind;
void main(){
  positionW = aPosition;
  normalW = aNormal;
  pigment = aColor;
  kind = aMaterial;
  lightCoord = (lightMatrix * vec4(aPosition,1.0)).xyz * 0.5 + 0.5;
  gl_Position = viewProjection * vec4(aPosition,1.0);
}`;
const mainFragment = `
precision highp float;
varying vec3 positionW, normalW, pigment, lightCoord;
varying float kind;
uniform sampler2D rock, depthAtlas, stoneColor, stoneNormal, wallImage;
uniform vec3 eye, sun;
uniform vec4 lamps[4];
uniform vec2 viewport;
uniform float shadowTexel, hasShadow;

float visibility(vec2 offset, float bias) {
  vec2 data = texture2D(depthAtlas, lightCoord.xy + offset).rg;
  return step(lightCoord.z-bias, dot(data,vec2(1.0,1.0/255.0)));
}
float lightReach(vec3 n, float penumbra) {
  if(hasShadow<0.5 || lightCoord.x<0.0 || lightCoord.x>1.0 || lightCoord.y<0.0 || lightCoord.y>1.0) return 1.0;
  float b = 0.00065 + 0.00165*(1.0-max(dot(n,sun),0.0));
  vec2 t = penumbra*shadowTexel*vec2(1.0,1.12);
  return (2.0*visibility(vec2(0.0),b)
    +visibility(t*vec2(-0.81,-0.55),b)+visibility(t*vec2(0.91,0.32),b)
    +visibility(t*vec2(-0.37,0.87),b)+visibility(t*vec2(0.4,-0.89),b)
    +visibility(t*vec2(-1.47,0.42),b)+visibility(t*vec2(1.51,-0.35),b))/8.0;
}
float grain(vec2 p) {return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715))));}
// Sparse hairline fractures on the chalk crown. Each peters out into the grain.
float fault(vec2 p,vec2 start,vec2 direction,float run,float phase){
  vec2 v=p-start;
  float t=dot(v,direction),side=dot(v,vec2(-direction.y,direction.x));
  float bend=.029*sin(3.7*t+phase)+.013*sin(12.5*t+phase)+.004*sin(32.1*t+phase);
  float taper=smoothstep(0.0,.16,t)*(1.0-smoothstep(run-.24,run,t));
  return taper*(1.0-smoothstep(.002,.010,abs(side-bend)));
}
float slabDistance(vec2 q){vec2 d=abs(q)-vec2(3.05,2.12);return length(max(d,0.0))+min(max(d.x,d.y),0.0);}
void main(){
  vec3 p=positionW;
  vec3 n=normalize(normalW);
  float dust=grain(gl_FragCoord.xy)-0.5;
  if(kind>5.5 && kind<6.5){
    vec3 art=texture2D(wallImage,pigment.xy).rgb;
    // A matte print catches more amber light on the edge closer to the lamp.
    float exposure=(.89+.085*pigment.x-.025*pigment.y)*(.80+.20*lamps[0].w);
    gl_FragColor=vec4(art*exposure*vec3(.94,.88,.80),1.0);return;
  }
  if(kind>7.5){
    vec4 paper=texture2D(rock,p.xz*0.183);
    float wide=texture2D(rock,p.xz*0.042+vec2(.37,.61)).r;
    float splash=exp(-0.042*dot(p.xz-vec2(-3.8,-.3),p.xz-vec2(-3.8,-.3)));
    float proximity=slabDistance(p.xz);
    float contact=mix(0.30,1.0,smoothstep(-.19,.45,proximity));
    float shade=lightReach(n,8.5);
    float ambient=0.63+0.37*shade;
    vec3 col=mix(vec3(.064,.058,.052),vec3(.305,.265,.217),splash*(.53+.47*wide));
    col*=ambient*contact*(.86+.28*paper.r);
    float edge=length((gl_FragCoord.xy/viewport-.5)*vec2(1.10,.82));
    gl_FragColor=vec4(col*(1.0-.17*edge)+dust*.009,1.0);return;
  }
  vec3 w=pow(abs(n),vec3(5.0));w/=max(w.x+w.y+w.z,0.001);
  // Local planes prevent stretched textures down the vertical faces of the cut.
  vec2 xplane=p.zy, yplane=p.xz, zplane=p.xy;
  vec4 tx=texture2D(rock,xplane*.64+vec2(.11,.43));
  vec4 ty=texture2D(rock,yplane*.64+vec2(.23,.59));
  vec4 tz=texture2D(rock,zplane*.64+vec2(.62,.19));
  vec4 bed=tx*w.x+ty*w.y+tz*w.z;
  vec4 grit=texture2D(rock,xplane*3.7)*w.x+texture2D(rock,yplane*3.7)*w.y+texture2D(rock,zplane*3.7)*w.z;
  vec2 g1=(tx.gb-.5)*w.x, g2=(ty.gb-.5)*w.y, g3=(tz.gb-.5)*w.z;
  vec3 perturb=vec3(g2.x+g3.x,g1.y+g3.y,g1.x+g2.y);
  float lithic=step(kind,2.25);
  vec3 scanColor=vec3(.497);
  if(kind<1.5){
    vec2 px=xplane*0.56+vec2(.73,.16), py=yplane*.56+vec2(.15,.54), pz=zplane*.56+vec2(.49,.02);
    scanColor=texture2D(stoneColor,px).rgb*w.x+texture2D(stoneColor,py).rgb*w.y+texture2D(stoneColor,pz).rgb*w.z;
    vec2 nx=(texture2D(stoneNormal,px).rg-vec2(.573))*w.x;
    vec2 ny=(texture2D(stoneNormal,py).rg-vec2(.573))*w.y;
    vec2 nz=(texture2D(stoneNormal,pz).rg-vec2(.573))*w.z;
    perturb+=vec3(ny.x+nz.x,nx.y+nz.y,nx.x+ny.y)*1.6;
  }
  n=normalize(n-perturb*mix(.12, mix(.39,.60,step(.5,kind)),lithic));
  float shadow=lightReach(n,kind<1.5?1.8:2.4);
  float direct=max(dot(n,sun),0.0)*shadow;
  float sky=0.5+.5*n.y;
  vec3 c=pigment;
  if(kind<1.5){
    float bandCoordinate=p.y*11.1+bed.r*1.07+sin(p.x*1.6+p.z*.38)*.63;
    float layer=abs(fract(bandCoordinate*.46)-.5)*2.0;
    float seam=(1.0-smoothstep(.012,.115,layer))*smoothstep(.02,.30,grit.r);
    float vertical=1.0-smoothstep(.40,.89,abs(normalW.y));
    float aggregate=.86+.20*bed.r+.16*grit.r;
    float cracks=bed.a*(.28+.72*smoothstep(.16,.76,grit.r));
    float scannedLuma=dot(scanColor,vec3(.2126,.7152,.0722));
    c*=mix(1.0,clamp(scannedLuma/.497,.57,1.44),mix(.46,.85,vertical));
    c*=aggregate*(1.0-.21*cracks)*(1.0-.095*seam*vertical*smoothstep(.36,.66,bed.r));
    c*=mix(vec3(1.0),vec3(1.02,1.0,.971),clamp((bed.r-.3)*1.55,0.0,1.0));
    if(kind<.5){
      vec2 q=p.xz+vec2(bed.r-.5,grit.r-.5)*vec2(.020,.007);
      float fractures=fault(q,vec2(-.76,-.84),vec2(.72,.694),2.44,.4)
        +fault(q,vec2(.25,.16),vec2(.99,-.14),.94,1.4)
        +fault(q,vec2(-.34,.85),vec2(-.58,.815),1.50,1.2)
        +fault(q,vec2(1.40,-.22),vec2(.26,.966),1.91,2.9)
        +fault(q,vec2(-2.71,-1.12),vec2(.89,.455),1.41,3.4)
        +fault(q,vec2(.31,-1.69),vec2(.864,.504),1.08,2.6);
      c*=vec3(.891,.926,.984)*(1.0-.32*min(fractures,1.0)*(.42+.58*bed.r));
    }
  } else if(kind<2.5){
    c*=.73+.37*grit.r+.14*bed.r;
  } else if(kind<3.5){
    float fibre=texture2D(rock,vec2(dot(p.xz,vec2(.84,.36))*1.3,p.y*6.9+p.z*.81)).r;
    c*=.81+.34*fibre;
  }
  vec3 irradiance=vec3(.235,.25,.269)*(.55+.64*sky)+direct*vec3(1.03,.937,.798);
  // Diffuse bounce from the warm stone on the opposite side of the excavation.
  irradiance+=vec3(.156,.122,.09)*(.38+.62*(1.0-abs(n.y)))*(.55+.45*sky);
  if(kind>3.5 && kind<4.5){
    vec3 nearest=vec3(20.0);float power=1.0;
    for(int j=0;j<4;j++){vec3 delta=p-lamps[j].xyz;if(dot(delta,delta)<dot(nearest,nearest)){nearest=delta;power=lamps[j].w;}}
    if(dot(nearest,nearest)>.15){gl_FragColor=vec4(1.0,.51,.22,1.0);return;}
    vec2 along=abs(n.y)<.9?normalize(vec2(-n.z,n.x)):vec2(1.0,0.0);
    float centre=1.0-smoothstep(.1,1.2,length(vec2(dot(nearest.xz,along)/.032,nearest.y/.047)));
    vec3 glass=mix(vec3(.48,.23,.075),vec3(1.0,.88,.57),centre);
    gl_FragColor=vec4(glass*mix(.64,1.0,power),1.0);return;
  }
  vec3 glow=vec3(0.0);
  for(int j=0;j<4;j++){
    vec3 delta=lamps[j].xyz-p;float d=dot(delta,delta);
    float scatter=max(dot(n,delta*inversesqrt(max(d,.001))),.13);
    glow+=vec3(.67,.29,.075)*lamps[j].w*scatter/(1.0+16.0*d+34.0*d*d);
  }
  vec3 viewDir=normalize(eye-p),halfDir=normalize(viewDir+sun);
  float glint=pow(max(dot(halfDir,n),0.0),kind<1.5?25.0:15.0)*direct;
  vec3 linearColor=c*c*irradiance+max(c*c,c*.34)*glow*1.65+vec3(.047,.041,.03)*glint*(.38+.55*bed.r);
  vec3 exposed=sqrt(max(linearColor,vec3(.00001)));
  // A soft shoulder retains the distinction between chalk and the edges lit by the sun.
  exposed=exposed/(1.0+.10*max(exposed-vec3(.7),vec3(0.0)));
  gl_FragColor=vec4(exposed+dust*.008,1.0);
}`;

function noiseTables(size=256) {
  const output=new Uint8Array(size*size*4);
  let seed=311413;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const octaves=[4,8,16,32,64,128].map(n=>({n,f:Float32Array.from({length:n*n},rand)}));
  function sample({n,f},u,v){
    const x=u*n,y=v*n,ix=Math.floor(x),iy=Math.floor(y),mask=n-1;
    let a=x-ix,b=y-iy; a*=a*(3-2*a);b*=b*(3-2*b);
    const j=(iy&mask)*n,k=((iy+1)&mask)*n;
    const top=f[j+(ix&mask)]*(1-a)+f[j+((ix+1)&mask)]*a;
    const base=f[k+(ix&mask)]*(1-a)+f[k+((ix+1)&mask)]*a;
    return top*(1-b)+base*b;
  }
  const cells=8, centres=Array.from({length:cells*cells},()=>[.12+.76*rand(),.12+.76*rand()]);
  const height=new Float32Array(size*size);
  const clamp=v=>Math.min(1,Math.max(0,v));
  for(let j=0;j<size;j++) for(let i=0;i<size;i++){
    const u=i/size,v=j/size,idx=j*size+i;
    const n=octaves.map(o=>sample(o,u,v));
    const wx=(u+.044*(n[0]-.5)+.014*(n[2]-.5))*cells;
    const wy=(v+.041*(sample(octaves[0],u+.41,v+.13)-.5)+.014*(n[1]-.5))*cells;
    const gx=Math.floor(wx),gy=Math.floor(wy);
    let closest=9,next=9;
    for(let y=gy-1;y<=gy+1;y++) for(let x=gx-1;x<=gx+1;x++){
      const marker=centres[(y&7)*8+(x&7)];
      const d=(x+marker[0]-wx)**2+(y+marker[1]-wy)**2;
      if(d<closest){next=closest;closest=d;}else if(d<next)next=d;
    }
    const gap=Math.sqrt(next)-Math.sqrt(closest);
    const fissure=clamp(1-gap/.044)*clamp((n[1]-.39)*4)*clamp((n[3]-.26)*3);
    const mineral=clamp((n[3]-.68)*3.0)*clamp((n[4]-.5)*3.8);
    const pit=clamp((n[4]-.64)*4)*clamp((n[2]-.40)*3.4);
    const grain=(rand()-.5)*.11;
    height[idx]=.24*n[0]+.21*n[1]+.18*n[2]+.14*n[3]+.11*n[4]+.12*n[5]+grain-.14*fissure-.092*pit+.07*mineral;
    output[4*idx]=255*clamp(.48+(height[idx]-.48)*1.62);
    output[4*idx+3]=255*fissure;
  }
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const idx=y*size+x,mask=size-1;
    const dx=height[y*size+((x+1)&mask)]-height[y*size+((x-1)&mask)];
    const dy=height[((y+1)&mask)*size+x]-height[((y-1)&mask)*size+x];
    output[idx*4+1]=255*clamp(.5+dx*1.72);
    output[idx*4+2]=255*clamp(.5+dy*1.72);
  }
  return output;
}
function unit(v) {const d=Math.hypot(...v)||1;return v.map(e=>e/d);}
function dot(a,b){return a.reduce((sum,v,i)=>sum+v*b[i],0);}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function lightTransform(){
  const z=unit(LIGHT),x=unit(cross([0,1,0],z)),y=cross(z,x);
  const width=4.65,height=4.35,depth=7.5;
  return new Float32Array([x[0]/width,y[0]/height,-z[0]/depth,0,x[1]/width,y[1]/height,-z[1]/depth,0,x[2]/width,y[2]/height,-z[2]/depth,0,0,0,0,1]);
}

export function propsFor(mesh,state,selected) {
  const output=[];
  const metal=[.28,.26,.21], walnut=[.44,.31,.21], cream=[.73,.64,.45], cloth=[.51,.23,.14];
  function tri(a,b,c,color,mat) {
    const n=unit(cross(b.map((v,i)=>v-a[i]),c.map((v,i)=>v-a[i])));
    for(const v of [a,b,c])output.push(...v,...n,...color,mat);
  }
  function box(x,y,z,dx,dy,dz,color,mat=3) {
    const pts=Array.from({length:8},(_,i)=>[x+((i&1)?1:-1)*dx/2,y+((i&2)?1:-1)*dy/2,z+((i&4)?1:-1)*dz/2]);
    for(const face of [[0,4,6,2],[1,3,7,5],[2,6,7,3],[0,1,5,4],[0,2,3,1],[4,5,7,6]]){
      const [a,b,c,d]=face.map(i=>pts[i]);tri(a,b,c,color,mat);tri(a,c,d,color,mat);
    }
  }
  function bowl(x,y,z) {
    const rings=[[.044,.005],[.067,.04],[.076,.068],[.065,.067],[.041,.029],[.006,.023]];
    for(let k=0;k<rings.length-1;k++) for(let s=0;s<18;s++){
      const coord=(r,i)=>[x+r[0]*Math.cos(i*Math.PI/9),y+r[1],z+r[0]*Math.sin(i*Math.PI/9)];
      const a=coord(rings[k],s),b=coord(rings[k+1],s),c=coord(rings[k+1],s+1),d=coord(rings[k],s+1);
      const pigment=k===2?[.87,.80,.62]:k>=3?[.46,.32,.13]:[.64,.59,.46];
      tri(a,b,c,pigment,5);tri(a,c,d,pigment,5);
    }
  }
  const stations=mesh.stations||[], scene=state?.scene||[];
  for(const s of stations){
    const items=scene.filter(item=>item.slotId===s.id||(!item.slotId&&stations[item.position]?.id===s.id));
    const dx=(s.wallX??s.x)-s.x,dz=(s.wallZ??s.z)-s.z;
    const len=Math.hypot(dx,dz)||1,tx=-dz/len,tz=dx/len;
    for(let k=0;k<items.length;k++){
      const tableItem = motif => motif==='bowl' || motif==='radio';
      const onBench=tableItem(items[k].motif);
      const peers=items.filter(item=>tableItem(item.motif)===onBench);
      const spacing=(peers.indexOf(items[k])-(peers.length-1)/2)*.188-(onBench?.075:0);
      const along=onBench ? len+.15 : Math.max(.11,len-.14);
      const x=s.x+dx/len*along+spacing*tx, z=s.z+dz/len*along+spacing*tz, y=s.y+(onBench?.193:.012);
      switch(items[k].motif){
      case 'chair':
        box(x,y+.104,z,.162,.025,.145,walnut);
        for(const a of [-1,1]) for(const b of [-1,1]) box(x+a*.061,y+.054,z+b*.05,.014,.109,.014,metal,5);
        for(const a of [-1,1]) box(x+a*.061,y+.181,z-.056,.014,.143,.015,metal,5);
        box(x,y+.218,z-.058,.151,.061,.017,cream);break;
      case 'radio':
        box(x,y+.068,z,.177,.135,.078,[.22,.26,.23],5);
        box(x,y+.07,z+.041,.103,.072,.005,[.39,.39,.30],5);
        for(let q=0;q<4;q++)box(x-.038+q*.025,y+.07,z+.045,.006,.064,.004,metal,5);
        box(x+.066,y+.181,z-.011,.006,.1,.006,cream,5);break;
      case 'banner':
        box(x-.083,y+.142,z,.012,.284,.012,walnut);
        box(x+.006,y+.218,z,.172,.095,.008,cloth,5);
        box(x+.004,y+.22,z+.006,.098,.008,.004,cream,5);break;
      default:bowl(x,y,z);
      }
    }
    if(s.id===selected){
      // A single thin survey pin locates the station without covering the stone.
      box(s.x+.093,s.y+.082,s.z+.01,.008,.16,.008,metal,5);
      box(s.x+.093,s.y+.163,s.z+.01,.021,.017,.021,[.92,.48,.17],4);
    }
  }
  addSlates(mesh,state,tri);
  return new Float32Array(output);
}

export function createReliefRenderer(canvas,mesh) {
  const gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,stencil:false,powerPreference:'low-power'});
  if(!gl)throw new Error('WebGL is unavailable.');
  const programs=[],bufs=[],textures=[],renderbuffers=[],framebuffers=[];
  let disposed=false;
  function program(vs,fs){
    const shaders=[];const pg=gl.createProgram();programs.push(pg);
    try {
      for(const [type,text] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
        const sh=gl.createShader(type);shaders.push(sh);gl.shaderSource(sh,text);gl.compileShader(sh);
        if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh)||'Material shader unavailable.');
        gl.attachShader(pg,sh);
      }
      gl.linkProgram(pg);
      if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pg)||'Material program unavailable.');
      return pg;
    } finally {for(const sh of shaders)gl.deleteShader(sh);}
  }
  function buffer(data){
    const b=gl.createBuffer();bufs.push(b);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return b;
  }
  function newTexture(){const t=gl.createTexture();textures.push(t);gl.bindTexture(gl.TEXTURE_2D,t);return t;}
  function dispose(){
    if(disposed)return;
    disposed=true;
    for(const b of bufs)gl.deleteBuffer(b);for(const t of textures)gl.deleteTexture(t);
    for(const f of framebuffers)gl.deleteFramebuffer(f);for(const r of renderbuffers)gl.deleteRenderbuffer(r);
    for(const p of programs)gl.deleteProgram(p);
  }
  try{
    const main=program(mainVertex,mainFragment),shadow=program(shadowVertex,shadowFragment);
    const attrs=['aPosition','aNormal','aColor','aMaterial'].map(n=>gl.getAttribLocation(main,n));
    const uniforms=Object.fromEntries(['viewProjection','lightMatrix','eye','sun','rock','depthAtlas','stoneColor','stoneNormal','wallImage','lamps[0]','viewport','shadowTexel','hasShadow'].map(n=>[n,gl.getUniformLocation(main,n)]));
    const staticVertex=gl.getAttribLocation(shadow,'aPosition');
    const model=[mesh.positions,mesh.normals,mesh.colors,mesh.materials].map(buffer);
    const vertexCount=mesh.positions.length/3;
    function attrib(loc,b,n,stride=0,offset=0){
      gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,stride,offset);
    }
    const tex=newTexture(),image=noiseTables();
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
    const atlas=newTexture(),atlasSize=Math.min(1024,gl.getParameter(gl.MAX_TEXTURE_SIZE));
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,atlasSize,atlasSize,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const fbo=gl.createFramebuffer();framebuffers.push(fbo);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    const depth=gl.createRenderbuffer();renderbuffers.push(depth);gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,atlasSize,atlasSize);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,atlas,0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    const hasShadow=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE, lightMatrix=lightTransform();
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
    if(hasShadow){
      gl.useProgram(shadow);gl.viewport(0,0,atlasSize,atlasSize);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(gl.getUniformLocation(shadow,'lightMatrix'),false,lightMatrix);
      attrib(staticVertex,model[0],3);gl.drawArrays(gl.TRIANGLES,0,vertexCount);gl.disableVertexAttribArray(staticVertex);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindRenderbuffer(gl.RENDERBUFFER,null);
    const ground=[];
    for(const [x,z] of [[-100,-100],[-100,100],[100,100],[-100,-100],[100,100],[100,-100]])ground.push(x,FLOOR,z,0,1,0,.2,.2,.2,8);
    const groundBuffer=buffer(new Float32Array(ground)),propBuffer=buffer(new Float32Array());
    let propSignature=null,propCount=0,lastDraw=null;
    function scannedMap(filename,placeholder){
      const texture=newTexture();
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(placeholder));
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      if(typeof Image==='undefined')return texture;
      const photo=new Image();
      photo.onload=()=>{
        if(disposed||gl.isContextLost())return;
        gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,photo);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        if(lastDraw)draw(...lastDraw);
      };
      photo.src=new URL(filename,import.meta.url).href;
      return texture;
    }
    const scannedAlbedo=scannedMap('./stone-color.jpg',[127,127,127,255]);
    const scannedNormals=scannedMap('./stone-normal.jpg',[146,146,255,255]);
    const pictureBuffer=buffer(new Float32Array()),pictureTexture=newTexture();
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    // All active samplers must be complete even before the first room is hung.
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
    let uploadedPrint=null;
    function packed(b){for(let i=0;i<4;i++)attrib(attrs[i],b,i===3?1:3,40,i*12);}
    function draw(camera,state,selected,print=null) {
      if(disposed||gl.isContextLost()||!canvas.width||!canvas.height)return;
      lastDraw=[camera,state,selected,print];
      const signature=(state?.recent?.[0]?.round ?? 0)+'|'+(selected||'')+'|'+(state?.scene||[]).map(o=>(o.slotId??o.position)+o.motif).join('|');
      if(signature!==propSignature){
        propSignature=signature;const props=propsFor(mesh,state,selected);propCount=props.length/10;
        gl.bindBuffer(gl.ARRAY_BUFFER,propBuffer);gl.bufferData(gl.ARRAY_BUFFER,props,gl.DYNAMIC_DRAW);
      }
      gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.079,.072,.063,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.useProgram(main);gl.uniformMatrix4fv(uniforms.viewProjection,false,camera.viewProjection);
      gl.uniformMatrix4fv(uniforms.lightMatrix,false,lightMatrix);gl.uniform3fv(uniforms.eye,camera.eye);
      gl.uniform3fv(uniforms.sun,LIGHT);gl.uniform2f(uniforms.viewport,canvas.width,canvas.height);
      const lights=new Float32Array(16);
      for(let i=0;i<Math.min(4,mesh.lamps?.length||0);i++){
        const l=mesh.lamps[i], id=l.id??mesh.stations?.[i]?.id;
        const active=state?.roster?.find(s=>s.id===id)?.active;
        lights.set([l.x,l.y,l.z,active===false?.22:1],i*4);
      }
      gl.uniform4fv(uniforms['lamps[0]'],lights);gl.uniform1f(uniforms.shadowTexel,1/atlasSize);gl.uniform1f(uniforms.hasShadow,hasShadow?1:0);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(uniforms.rock,0);
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,atlas);gl.uniform1i(uniforms.depthAtlas,1);
      gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,scannedAlbedo);gl.uniform1i(uniforms.stoneColor,2);
      gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,scannedNormals);gl.uniform1i(uniforms.stoneNormal,3);
      gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,pictureTexture);gl.uniform1i(uniforms.wallImage,4);
      if(print!==uploadedPrint){
        if(print){
          gl.bindBuffer(gl.ARRAY_BUFFER,pictureBuffer);gl.bufferData(gl.ARRAY_BUFFER,print.vertices,gl.DYNAMIC_DRAW);
          const {width,height,pixels}=print.image;
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        }
        uploadedPrint=print;
      }
      packed(groundBuffer);gl.drawArrays(gl.TRIANGLES,0,6);
      for(let i=0;i<4;i++)attrib(attrs[i],model[i],i===3?1:3);
      gl.drawArrays(gl.TRIANGLES,0,vertexCount);
      if(propCount){packed(propBuffer);gl.drawArrays(gl.TRIANGLES,0,propCount);}
      if(print){packed(pictureBuffer);gl.drawArrays(gl.TRIANGLES,0,6);}
    }
    return {draw,dispose};
  }catch(error){dispose();throw error;}
}
