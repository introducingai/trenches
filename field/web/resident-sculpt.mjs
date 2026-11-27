// Studio-unit fittings and seated maquettes, expressed in the tangent frame of their chamber.
export function fitStudio(w,s,e){
  const reach=(s.wallX-s.x)*s.nx+(s.wallZ-s.z)*s.nz;
  const foot=s.y;
  const pos=(u,y,d)=>[s.x+s.tx*u+s.nx*d,foot+y,s.z+s.tz*u+s.nz*d];
  const cloth=e.color, ink=[.245,.227,.19], brass=[.58,.42,.24], flesh=[.64,.50,.37], paper=[.86,.78,.62], rust=[.67,.285,.145];
  const box=(u,y,d,width,height,depth,color,material=3)=>w.slabBox(s,u,d,foot+y,width,depth,height,color,material);
  function ringBody(u,d,rings,color){
    for(let j=1;j<rings.length;j++){
      const vertex=(r,i)=>{const a=2*Math.PI*i/12;return pos(u+r[1]*Math.cos(a),r[0],d+r[2]*Math.sin(a));};
      for(let i=0;i<12;i++){
        const face=[vertex(rings[j-1],i),vertex(rings[j],i),vertex(rings[j],i+1),vertex(rings[j-1],i+1)];
        if(s.tx*s.nz-s.tz*s.nx<0)face.reverse();
        w.quad(...face,color,3);
      }
    }
  }
  const d=reach+.05;
  for(const sign of [-1,1]){
    box(sign*.043,.012,d-.027,.061,.036,.094,ink);
    ringBody(sign*.043,d,[[.039,.025,.029],[.13,.03,.031],[.157,.04,.041]],ink);
    ringBody(sign*.091,d-.019,[[.198,.015,.018],[.219,.023,.026],[.272,.028,.032],[.293,.018,.018]],cloth);
  }
  ringBody(0,d,[[.13,.09,.052],[.17,.096,.056],[.23,.071,.049],[.285,.094,.048],[.304,.055,.037]],cloth);
  ringBody(0,d,[[.302,.026,.029],[.317,.036,.033],[.341,.044,.045],[.372,.046,.046],[.393,.031,.033],[.398,.002,.002]],flesh);
  box(0,.343,d-.043,.018,.015,.018,flesh);
  if(s.id==='avo'){
    ringBody(0,d,[[.378,.087,.075],[.386,.086,.074],[.419,.051,.048],[.423,.037,.037],[.425,.001,.001]],paper);
    for(let i=0;i<3+e.bends[1]%4;i++) box(-.025+i*.006,.166+i*.008,d+.055+i*.005,.133,.137,.009,i%2?paper:brass);
    box(.092,.217,d-.03,.013,.119,.014,brass);box(.092,.325,d-.03,.050,.036,.021,paper);
  }else if(s.id==='lobo'){
    for(const sign of [-1,1]){
      const x=sign*.087,y=.278;
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
        const edge=(r,t)=>pos(x+r*Math.cos(t),y+r*Math.sin(t),d-.049);
        w.quad(edge(.042,a),edge(.042,b),edge(.031,b),edge(.031,a),brass,5);
        if(i%3===0)w.tri(edge(.032,a),edge(.032,b),edge(.004,a),brass,5);
      }
    }
    box(.079,.207,d-.03,.093,.019,.045,ink);
  }else if(s.id==='graft'){
    ringBody(.094,d-.03,[[.201,.021,.022],[.228,.027,.027],[.241,.016,.017]],rust);
    box(.097,.23,d-.035,.013,.104,.013,brass);box(.097,.327,d-.035,.043,.036,.02,paper);
  }else{
    box(.07,.207,d-.035,.115,.022,.088,ink);
    for(let j=0;j<3;j++)for(let i=0;i<5;i++)box(.031+i*.017,.23,d-.065+j*.018,.012,.005,.012,paper);
    box(0,.357,d-.043,.089,.013,.015,ink);
  }
  const side=reach+.18;
  for(let i=0;i<e.pieces;i++){
    const u=-.216+i*(.4/Math.max(1,e.pieces-1));
    if(e.module==='Type case')box(u,.199,side,.035,.023+i*.005,.091,brass);
    if(e.module==='Drying rack'){box(u,.194,side,.012,.121,.012,ink);box(u+.012,.235,side,.043,.072,.008,paper);}
    if(e.module==='Film rack'){ringBody(u,side,[[.198,.019,.02],[.207,.025,.024],[.252,.015,.016],[.259,.025,.024]],brass);}
    if(e.module==='Inking table'){box(u,.193,side,.043,.014,.082,ink);box(u,.211,side,.022,.029,.029,i%2?rust:brass);}
  }
}
