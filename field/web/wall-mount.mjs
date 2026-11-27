// The first print hangs beside Dr. Graft's lamp. The backing, image and hit
// target share the same station-relative dimensions in both renderers.
export const wallMount = Object.freeze({
  stationId: 'graft', along: -.133, height: .457, depth: .374,
  width: .292, boardHeight: .239, thickness: .014, margin: .009
});

export function installWallBoard(writer, station, reach, stationId=wallMount.stationId) {
  const m=wallMount;
  if (station.id!==stationId) return;
  const bottom=station.y+m.height-m.boardHeight/2;
  for (const side of [-1,1]) {
    // Short battens project from the irregular stone to a level picture plane.
    writer.slabBox(station,m.along+side*m.width*.31,reach+m.depth+.045,bottom+.011,
      .022,.09,m.boardHeight-.023,[.27,.20,.15],3);
  }
  writer.slabBox(station,m.along,reach+m.depth,bottom,m.width,m.thickness,m.boardHeight,[.39,.31,.23],3);
  // Two small brass fasteners remain visible when there is no print.
  for (const side of [-1,1]) {
    writer.slabBox(station,m.along+side*(m.width/2-.0045),reach+m.depth-m.thickness/2,
      bottom+m.boardHeight/2-.006,.005,.004,.012,[.69,.55,.32],5);
  }
}

export function mountPrint(mesh, image, stationId=wallMount.stationId) {
  const m=wallMount, s=mesh.stations.find(station=>station.id===stationId);
  if (!s || !(image.width>0 && image.height>0)) return null;
  const scale=Math.min((m.width-2*m.margin)/image.width,(m.boardHeight-2*m.margin)/image.height);
  const width=scale*image.width, height=scale*image.height;
  const d=m.depth-m.thickness/2-.0016;
  const center=[s.wallX+s.tx*m.along+s.nx*d,s.y+m.height,s.wallZ+s.tz*m.along+s.nz*d];
  // Screen-right while looking into the bank. The image keeps its orientation
  // even if the station tangent is reversed or the study changes aspect ratio.
  const right=[-s.nz,0,s.nx], normal=[-s.nx,0,-s.nz];
  const corners=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>[
    center[0]+(u-.5)*width*right[0],center[1]+(.5-v)*height,center[2]+(u-.5)*width*right[2]]);
  const uvs=[[0,0],[1,0],[1,1],[0,1]];
  const vertices=new Float32Array([0,1,2,0,2,3].flatMap(i=>[...corners[i],...normal,...uvs[i],0,6]));
  return {corners,vertices,image,center,normal};
}

export async function readWallImage(url) {
  const asset=new URL(url,window.location.href);
  if (asset.origin!==window.location.origin) throw new Error('The wall image must come from the field archive.');
  const source=new Image();
  const loaded=new Promise((resolve,reject)=>{
    source.onload=resolve;
    source.onerror=()=>reject(new Error('The archived image could not be opened.'));
  });
  source.src=asset.href;
  await loaded;
  const ratio=Math.min(1,768/Math.max(source.naturalWidth,source.naturalHeight));
  if (!(ratio>0) || !source.naturalWidth || !source.naturalHeight) throw new Error('The archived image is empty.');
  const width=Math.max(1,Math.round(source.naturalWidth*ratio)),height=Math.max(1,Math.round(source.naturalHeight*ratio));
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d',{willReadFrequently:true});
  if (!context) throw new Error('The archived image could not be read.');
  // Transparent submission areas show the paper underneath.
  context.fillStyle='#ece6d6';context.fillRect(0,0,width,height);
  context.drawImage(source,0,0,width,height);
  const pixels=new Uint8Array(context.getImageData(0,0,width,height).data.buffer);
  canvas.width=canvas.height=1;
  return {width,height,pixels};
}

// Every tied winner receives an equal cell. For pairs, choose a horizontal or
// vertical arrangement according to the original sheets' displayed area.
export function editionUrls(work) {
  if (!work || work.id==null) return [];
  if (work.imageUrls?.length) return work.imageUrls;
  const winners=work.entries?.filter(entry=>entry.selected);
  return winners?.length ? winners.map(entry=>entry.imageUrl) : work.imageUrl ? [work.imageUrl] : [];
}

export function contactSheetLayout(images, width, height) {
  const gap=Math.max(1,Math.round(width*.014));
  function fit(columns) {
    const rows=Math.ceil(images.length/columns);
    const cellWidth=(width-(columns-1)*gap)/columns,cellHeight=(height-(rows-1)*gap)/rows;
    let area=0;
    const rectangles=images.map((image,i)=>{
      const row=Math.floor(i/columns),inRow=Math.min(columns,images.length-row*columns);
      const scale=Math.min(cellWidth/(image?.width || 1),cellHeight/(image?.height || 1));
      const w=(image?.width || 1)*scale,h=(image?.height || 1)*scale;
      const x=(columns-inRow)*(cellWidth+gap)/2+(i%columns)*(cellWidth+gap)+(cellWidth-w)/2;
      if(image) area+=w*h;
      return {x:Math.round(x),y:Math.round(row*(cellHeight+gap)+(cellHeight-h)/2),width:Math.round(w),height:Math.round(h)};
    });
    return {area,rectangles};
  }
  if (images.length!==2) return fit(images.length>1 ? 2 : 1).rectangles;
  const vertical=fit(1),horizontal=fit(2);
  return horizontal.area>=vertical.area ? horizontal.rectangles : vertical.rectangles;
}

export function contactSheet(images) {
  if (images.length===1) return images[0];
  if (!images.some(Boolean)) return null;
  const width=768,height=Math.round(width*(wallMount.boardHeight-2*wallMount.margin)/(wallMount.width-2*wallMount.margin));
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d',{willReadFrequently:true});
  context.fillStyle='#4e4135';context.fillRect(0,0,width,height);
  const cells=contactSheetLayout(images,width,height);
  images.forEach((image,i)=>{
    if (!image) return;
    const tile=document.createElement('canvas');tile.width=image.width;tile.height=image.height;
    const tileContext=tile.getContext('2d'),data=tileContext.createImageData(image.width,image.height);
    data.data.set(image.pixels);tileContext.putImageData(data,0,0);
    const cell=cells[i];
    context.drawImage(tile,cell.x,cell.y,cell.width,cell.height);
    tile.width=tile.height=1;
  });
  const pixels=new Uint8Array(context.getImageData(0,0,width,height).data.buffer);
  canvas.width=canvas.height=1;
  return {width,height,pixels};
}

export function hitsPrint(print,camera,x,y,width,height) {
  if (!print) return false;
  const m=camera.viewProjection;
  if (print.normal.reduce((v,n,i)=>v+n*(camera.eye[i]-print.center[i]),0)<=0) return false;
  const polygon=[];
  for (const [px,py,pz] of print.corners) {
    const w=m[3]*px+m[7]*py+m[11]*pz+m[15],z=m[2]*px+m[6]*py+m[10]*pz+m[14];
    if (w<=0||z< -w||z>w) return false;
    polygon.push([((m[0]*px+m[4]*py+m[8]*pz+m[12])/w+1)*width/2,(1-(m[1]*px+m[5]*py+m[9]*pz+m[13])/w)*height/2]);
  }
  const sides=polygon.map(([a,b],i)=>{
    const [c,d]=polygon[(i+1)%polygon.length];
    return (c-a)*(y-b)-(d-b)*(x-a);
  });
  return sides.every(value=>value>=0)||sides.every(value=>value<=0);
}
