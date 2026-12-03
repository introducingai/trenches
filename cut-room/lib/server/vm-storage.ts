import {DatabaseSync, type SQLInputValue} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {readFile,writeFile,rename,unlink} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import type {RuntimeBindings,D1PreparedStatement} from './runtime-bindings';

export function createVmBindings(root:string):RuntimeBindings {
 mkdirSync(root,{recursive:true,mode:0o700});
 const db=new DatabaseSync(join(root,'cut-room.sqlite'));
 db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000');
 const operations=new WeakMap<D1PreparedStatement,()=>unknown>();
 function prepare(query:string,values:SQLInputValue[]=[]):D1PreparedStatement{
  const statement=db.prepare(query);
  const execute=()=>statement.run(...values);
  const wrapper:D1PreparedStatement={
   bind(...next){return prepare(query,next as SQLInputValue[]);},
   async first<T>(){return (statement.get(...values)??null) as T|null;},
   async all<T>(){return {results:statement.all(...values) as T[]};},
   async run(){return execute();}
  };
  operations.set(wrapper,execute);return wrapper;
 }
 const objects=join(root,'objects');mkdirSync(objects,{recursive:true,mode:0o700});
 const file=(key:string)=>join(objects,createHash('sha256').update(key).digest('hex'));
 return {
  DB:{prepare,async batch(statements){
   db.exec('BEGIN IMMEDIATE');
   try{const results=statements.map(s=>{const run=operations.get(s);if(!run)throw Error('Foreign statement');return run();});db.exec('COMMIT');return results;}
   catch(e){db.exec('ROLLBACK');throw e;}
  }},
  BUCKET:{
   async put(key,value,options){
    const target=file(key),temp=target+'.'+randomUUID();
    const meta=Buffer.from(JSON.stringify({contentType:options?.httpMetadata?.contentType??'application/octet-stream'}));
    const length=Buffer.alloc(4);length.writeUInt32BE(meta.length);
    try{await writeFile(temp,Buffer.concat([length,meta,value]),{mode:0o600,flag:'wx'});await rename(temp,target);}
    finally{await unlink(temp).catch(()=>{});}
   },
   async get(key){
    let raw:Buffer;try{raw=await readFile(file(key));}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return null;throw e;}
    const size=raw.readUInt32BE(0),meta=JSON.parse(raw.subarray(4,4+size).toString()),bytes=raw.subarray(4+size);
    return {body:new ReadableStream<Uint8Array>({start(c){c.enqueue(bytes);c.close();}}),httpEtag:'"'+createHash('sha256').update(bytes).digest('hex')+'"',writeHttpMetadata(headers){headers.set('content-type',meta.contentType);}};
   },
   async delete(key){try{await unlink(file(key));}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}}
  }
 };
}
