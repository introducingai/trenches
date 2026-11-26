import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contactSheetLayout, editionUrls, hitsPrint, mountPrint } from '../web/wall-mount.mjs';

test('the mounted edition retains every tied winner and skips entries outside the tie',()=>{
  const work={id:1,imageUrl:'/first',entries:[
    {selected:true,imageUrl:'/first'},{selected:false,imageUrl:'/third'},{selected:true,imageUrl:'/second'}
  ]};
  assert.deepEqual(editionUrls(work),['/first','/second']);
  assert.deepEqual(editionUrls({...work,imageUrls:['/second','/first']}),['/second','/first']);
  assert.deepEqual(editionUrls(null),[]);
});

test('contact sheets preserve aspect and leave a separate position for each tied image',()=>{
  for(const count of [2,3,4]){
    const images=Array.from({length:count},()=>({width:640,height:480}));
    const cells=contactSheetLayout(images,768,600);
    assert.equal(cells.length,count);
    for(const [i,cell] of cells.entries()){
      assert.ok(Math.abs(cell.width/cell.height-4/3)<.012);
      assert.deepEqual([cell.width,cell.height],[cells[0].width,cells[0].height]);
      assert.ok(cell.x>=0 && cell.y>=0 && cell.x+cell.width<=769 && cell.y+cell.height<=601);
      for(const other of cells.slice(i+1))assert.ok(cell.x+cell.width<=other.x || other.x+other.width<=cell.x ||
        cell.y+cell.height<=other.y || other.y+other.height<=cell.y);
    }
  }
});

test('the picture plane keeps an upright texture and can be selected from the passage side',()=>{
  const mesh={stations:[{id:'graft',wallX:0,wallZ:0,y:-.45,tx:1,tz:0,nx:0,nz:-1}]};
  const image={width:90,height:45};
  const print=mountPrint(mesh,image);
  const [topLeft,topRight,bottomRight]=print.corners;
  assert.ok(topLeft[0]<topRight[0] && topRight[1]>bottomRight[1]);
  assert.ok(Math.abs((topRight[0]-topLeft[0])/(topRight[1]-bottomRight[1])-2)<1e-8);
  const viewProjection=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
  const x=(1+print.center[0])*250,y=(1-print.center[1])*250;
  assert.ok(hitsPrint(print,{viewProjection,eye:[0,0,2]},x,y,500,500));
  assert.equal(hitsPrint(print,{viewProjection,eye:[0,0,-2]},x,y,500,500),false);
  assert.equal(hitsPrint(print,{viewProjection,eye:[0,0,2]},x+140,y,500,500),false);
});
