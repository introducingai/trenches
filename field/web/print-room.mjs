// Read the horizontal plan in studio units. A print translates the path or its
// openings into a reading order. These coordinates are never historical claims.
export function printSite(e) {
  if (!e) return {kind:'sheet',label:'Open sheet',split:.5,reverse:false,tilt:0};
  const path=e.path, first=path[0], middle=path[Math.floor(path.length*.5)], last=path.at(-1);
  const limit=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  if(e.family===1 && e.windows.length>=2) {
    let best=[e.windows[0],e.windows[1]],distance=0;
    for(const a of e.windows)for(const b of e.windows){
      const d=Math.hypot(a.x-b.x,a.z-b.z);
      if(d>distance){best=[a,b];distance=d;}
    }
    const [a,b]=best;
    return {kind:'court',label:'Reply across two openings',split:limit(.5+(a.w-b.w)*.12,.32,.68),
      reverse:first.x>last.x,tilt:limit((b.z-a.z)/distance,-1,1)};
  }
  if(e.family===2) return {kind:'return',label:'Read around the return',split:limit(.53+middle.x*.065,.32,.72),reverse:first.x<middle.x,tilt:middle.z*.2};
  if(e.family===3) return {kind:'slots',label:'Repeat across the slots',split:limit(.34+e.slots.length*.038,.40,.70),reverse:first.x>last.x,tilt:(first.z-last.z)*.25};
  return {kind:'line',label:'Follow the traced turns',split:limit(.50+middle.x*.09,.32,.68),reverse:first.z<last.z,tilt:limit((first.z-last.z)*.24,-1,1)};
}
const line=(color,size,points)=>({id:crypto.randomUUID(),color,size,points});
const round=Math.round;
export function stagePrint(scene,site,variation) {
  // Layout A spans the long surface. Layout B leaves more of the second surface
  // uncovered. Transform ink and image layers together so a graft stays joined.
  const fold=round(1080*site.split), alternate=variation==='reply', sx=site.reverse?-1:1;
  const reflect=x=>sx<0?1080-x:x;
  const map=(x,y)=>{
    if(site.kind==='return')return [reflect(90+x*(alternate?.72:.82)),round(155+y*.67+Math.max(0,x-fold)*(alternate?-.60:.56))];
    if(site.kind==='court')return [reflect(95+x*.81+(x<540?-27:27)),round(180+y*.63+(x<540?-1:1)*(85+55*site.tilt)*(alternate?-1:1))];
    if(site.kind==='slots')return [reflect(60+x*.88),round(130+y*.73+Math.sin(x/190)*(alternate?66:38))];
    if(site.kind==='line')return [reflect(64+x*.86),round(105+y*.78+(x-540)*site.tilt*(alternate?-.35:.28))];
    return alternate?[Math.round(1006-x*.86),Math.round(86+y*.83)]:[x,y];
  };
  for(const n of scene.nodes){
    [n.x,n.y]=map(n.x,n.y);
    if(n.type==='asset'){n.width=round(n.width*.84);n.height=round(n.height*.84);}
  }
  for(const s of scene.strokes){const p=[];for(let i=0;i<s.points.length;i+=2)p.push(...map(s.points[i],s.points[i+1]));s.points=p;}
  const ink='#867660';
  if(site.kind==='return'){
    const x=reflect(fold);
    scene.strokes.unshift(line(ink,8,[x,102,x,695,reflect(fold+135),920]));
  }else if(site.kind==='court'){
    const dy=round(site.tilt*53)*(alternate?-1:1);
    for(const [left,top,right,bottom] of [[63,142-dy,fold-36,732-dy],[fold+32,295+dy,1018,912+dy]]){
      scene.strokes.unshift(line(ink,6,[reflect(left),top,reflect(right),top,reflect(right),bottom,reflect(left),bottom,reflect(left),top]));
    }
  }else if(site.kind==='slots'){
    for(let x=143;x<980;x+=round(86+site.split*120))scene.strokes.unshift(line(ink,5,[reflect(x),155,reflect(x),836]));
  }else if(site.kind==='line'){
    scene.strokes.unshift(line(ink,5,[70,715,272,615,410,659,652,490,735,530,1008,334]));
  }
  return scene;
}
