import {renderedEditions} from './market-data.mjs';

let worker, busy=false, disabled=false;
const visible=new Set(), watched=new Map(), cache=new Map();
const observer=typeof IntersectionObserver==='function' && new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries) {
    if(isIntersecting && !watched.get(target)?.url)visible.add(target);else visible.delete(target);
  }
  pump();
});
function pump(){
  if(busy || disabled)return;
  for(const image of visible){
    const task=watched.get(image);
    if(!task || !image.isConnected){forget(image);continue;}
    visible.delete(image);
    if(task.url)continue;
    const apply=blob=>{
      if(image.isConnected && watched.get(image)===task){
        const url=URL.createObjectURL(blob);
        task.url=url;image.src=url;task.onReady?.(url);
      }
    };
    if(cache.has(task.key)){apply(cache.get(task.key));continue;}
    try {
      worker??=new Worker(new URL('./relief-worker.mjs',import.meta.url),{type:'module'});
      busy=true;
      worker.onerror=()=>{disabled=true;busy=false;worker.terminate();};
      worker.onmessage=async ({data})=>{
        try {
          if(!data.error){
            const c=document.createElement('canvas');c.width=data.width;c.height=data.height;
            c.getContext('2d').putImageData(new ImageData(data.pixels,data.width,data.height),0,0);
            const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
            if(blob){
              if(cache.size>=24)cache.delete(cache.keys().next().value);
              cache.set(task.key,blob);apply(blob);
            }
          }
        } finally {busy=false;pump();}
      };
      worker.postMessage(task.spec);
    } catch {disabled=true;busy=false;}
    return;
  }
}
function forget(image){
  const task=watched.get(image);
  if(task?.url)URL.revokeObjectURL(task.url);
  if(observer)observer.unobserve(image);watched.delete(image);visible.delete(image);
}
export function clearPreviews(){for(const image of watched.keys())forget(image);}
export function watchPreview(image,id,detail=false,onReady){
  if(renderedEditions.includes(id) || !observer || disabled)return;
  const spec={id,width:detail?680:340,height:detail?500:250};
  watched.set(image,{spec,key:id+'/'+spec.width,onReady});observer.observe(image);
}
