// Independent of the compositor's own bounding estimates. Measure the same
// fonts, baseline and alignment used by compose.cjs, including emoji fallback.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
const ctx=createCanvas(1080,1080).getContext('2d');
function bounds(n) {
  if(n.type==='text'){
    ctx.font='bold '+n.fontSize+'px "'+(n.fontFamily==='Arial'?'Liberation Sans':'Liberation Mono')+'", "Noto Color Emoji"';
    ctx.textAlign='center';ctx.textBaseline='middle';
    const m=ctx.measureText(n.text.toUpperCase()),base=n.y-20+n.fontSize/2;
    assert.ok(m.width<720,'Konva would wrap '+n.text);
    return [n.x-m.actualBoundingBoxLeft,base-m.actualBoundingBoxAscent,n.x+m.actualBoundingBoxRight,base+m.actualBoundingBoxDescent];
  }
  const theta=n.rotation*Math.PI/180;
  const w=n.width*Math.abs(n.scaleX??1),h=n.height*Math.abs(n.scaleY??1);
  const dx=.5*(w*Math.abs(Math.cos(theta))+h*Math.abs(Math.sin(theta)));
  const dy=.5*(h*Math.abs(Math.cos(theta))+w*Math.abs(Math.sin(theta)));
  return [n.x-dx,n.y-dy,n.x+dx,n.y+dy];
}
test('all native ink and printed slips stay clear on 256 final post-mutation prints',async()=>{
  const {composeScene,chooseRevision,remember}=await import('../field/web/cut-room-tools.mjs');
  const kits=await import('../cut-room/lib/game/demo.ts');
  const {materials}=await import('../field/web/studio-kit.mjs');
  const briefs=['Tell a rumor at the table.','Post the repair notice.','Mend the error.','Save a seat at the table.'];
  const roles=['vandal','splicer','billposter','captionist'],history={};
  const counters={goblin:0,office:0};
  let captions=0,slips=0,pairs=0,prints=0;
  for(let round=0;round<64;round++){
    const kit=round%2?'office':'goblin',rules=kit==='office'?kits.DEAD_INTERNET_MUTATIONS:kits.CHAIN_GOBLIN_MUTATIONS;
    const rule=rules[counters[kit]++%rules.length];
    for(const [i,role] of roles.entries()){
      const plan={prompt:briefs[round%4],studioKit:kit,fieldRound:round+1,history,
        inherited:{motif:['chair','radio','bowl','banner'][round%4]},
        seats:[{character:role,editionId:1+((round*47+i*1039)%4000),
          parent:{assetUrl:materials.find(m=>m.name==='Trollface Cutout').url}}]};
      const draft=composeScene(role,{},plan),reply=composeScene(role,{},{...plan,candidate:'reply'});
      const {scene}=chooseRevision(role,draft,reply,rule,kit);
      history[role]=[remember(scene),...(history[role]??[])].slice(0,2);
      const boxes=scene.nodes.map(bounds);
      for(const stroke of scene.strokes.filter(s=>s.size>=64)){
        const xs=stroke.points.filter((_,i)=>i%2===0),ys=stroke.points.filter((_,i)=>i%2===1),pad=stroke.size/2;
        boxes.push([Math.min(...xs)-pad,Math.min(...ys)-pad,Math.max(...xs)+pad,Math.max(...ys)+pad]);
      }
      for(const [j,n] of scene.nodes.entries()){
        if(n.type==='text')captions++;
        else if(/\/caption_grafts\/|\/dead-internet-office\/text\//.test(n.assetUrl))slips++;
        else continue;
        const a=boxes[j];assert.ok(a[0]>=0&&a[1]>=0&&a[2]<=1080&&a[3]<=1080);
        for(const [k,b] of boxes.entries()){
          if(j===k)continue;
          pairs++;
          assert.ok(a[2]<=b[0]||b[2]<=a[0]||a[3]<=b[1]||b[3]<=a[1],role+' '+round+' '+(n.text??n.name));
        }
      }
      prints++;
    }
  }
  assert.equal(prints,256);
  console.log(prints+' finished scenes, '+captions+' text layers, '+slips+' printed slips, '+pairs+' pairwise clearances');
});
