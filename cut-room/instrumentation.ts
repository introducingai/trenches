export async function register(){
 if(process.env.NEXT_RUNTIME==='nodejs'&&process.env.CUT_ROOM_VM_STORAGE==='true'){
  const {createVmBindings}=await import('./lib/server/vm-storage');
  const {setRuntimeBindings}=await import('./lib/server/runtime-bindings');
  if(!process.env.CUT_ROOM_DATA_DIR)throw Error('CUT_ROOM_DATA_DIR required');
  setRuntimeBindings(createVmBindings(process.env.CUT_ROOM_DATA_DIR));
 }
}
