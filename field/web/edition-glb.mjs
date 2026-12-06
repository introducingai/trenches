// glTF 2.0 binary, using the same vertices and normals that the visitor navigates.
export function sculptureGlb(mesh,e){
  const buffers=[mesh.positions,mesh.normals,mesh.colors], n=mesh.positions.length/3;
  let length=0;
  const bufferViews=buffers.map(b=>{const view={buffer:0,byteOffset:length,byteLength:b.byteLength,target:34962};length+=b.byteLength;return view;});
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<mesh.positions.length;i++){const v=mesh.positions[i],k=i%3;min[k]=Math.min(v,min[k]);max[k]=Math.max(v,max[k]);}
  const doc={asset:{version:'2.0',generator:'The Trenches / edition study 3'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name:'Trench '+e.id}],
    meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},material:0}]}],materials:[{doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.95}}],
    buffers:[{byteLength:length}],bufferViews,accessors:buffers.map((_,i)=>({bufferView:i,componentType:5126,count:n,type:'VEC3',...(i===0?{min,max}:{})})),
    extras:{edition:e.id,...(e.pigment?{pigment:e.pigment}:{}),...(e.catalogueVersion===undefined?{}:{catalogueVersion:e.catalogueVersion}),shapeSeed:e.shapeSeed,resident:e.resident.name,stone:e.stone,studio:e.module,form:e.form,study:e.evidence,sourceSelection:e.sourceSelection}};
  const json=new TextEncoder().encode(JSON.stringify(doc)),padded=(json.length+3)&~3;
  const bytes=new Uint8Array(28+padded+length),view=new DataView(bytes.buffer);
  function word(at,value){view.setUint32(at,value,true);}
  word(0,0x46546c67);word(4,2);word(8,bytes.length);word(12,padded);word(16,0x4e4f534a);
  bytes.fill(32,20,20+padded);bytes.set(json,20);word(20+padded,length);word(24+padded,0x004e4942);
  let off=28+padded;
  for(const b of buffers){bytes.set(new Uint8Array(b.buffer,b.byteOffset,b.byteLength),off);off+=b.byteLength;}
  return bytes;
}
