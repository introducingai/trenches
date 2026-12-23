"use client";
import { useState } from "react";
import { SurgeryCanvas } from "@/components/public/surgery-canvas";
import { useEditorStore } from "@/components/game/editor/editor-store";
import type { CanvasScene, Kit } from "@/lib/game/types";

const kit: Kit = {id:"press05",slug:"press05",name:"Collection proof",description:"Local draft",visualStyle:null,licenseType:null,publicationStatus:null,prompts:[],mutationRules:[],assets:[]};
const noop = () => {};
export default function PreviewEditor(){
  const [draft,setDraft]=useState<CanvasScene|null>(null);
  const [error,setError]=useState("");
  const [revision,bump]=useState(0);
  async function open(file?:File){
    if(!file)return;
    try{
      if(file.size>3000000)throw Error();
      const data=JSON.parse(await file.text());
      if(data.version!==1||data.nodes.length!==3||![0,1,2,3].includes(data.deepFryLevel))throw Error();
      const image=(i:number)=>{
        const value=data.nodes[i].assetUrl;
        if(typeof value!=="string"||!/^data:image\/svg\+xml;base64,[A-Za-z0-9+/]+=*$/.test(value))throw Error();
        return value;
      };
      const scene:CanvasScene={version:1,width:1080,height:1080,background:"#161727",deepFryLevel:data.deepFryLevel,nodes:[
        {id:"Trench",type:"asset",name:"Trench",category:"backgrounds",assetUrl:image(0),width:1080,height:1080,x:540,y:540,rotation:0},
        {id:"Resident",type:"asset",name:"Resident",category:"memes",assetUrl:image(1),width:415,height:415,x:239.5,y:837.5,rotation:0},
        {id:"Caption",type:"text",text:String(data.nodes[2].text).slice(0,42),x:540,y:68,fontFamily:"Impact",fontSize:60,fill:"#fff2d4",rotation:0,strokeEnabled:true}
      ]};
      useEditorStore.getState().hydrate(scene);
      setDraft(scene);bump(n=>n+1);setError("");
    }catch{setError("Choose a Press 05 scene JSON file.");}
  }
  return <main className="mx-auto max-w-5xl p-6">
    <h1>Collection preview</h1>
    <label>Open a saved Press 05 scene <input type="file" accept=".json" onChange={e=>void open(e.target.files?.[0])}/></label>
    <p role="status">{error}</p>
    {draft && <SurgeryCanvas key={revision} brushColor="#F24723" brushSize={8} drawMode={false} focusMode={false} deepFryLevel={draft.deepFryLevel??0} initialScene={draft} kit={kit} onSceneChange={noop} onStrokeCountChange={noop} sceneKey={String(revision)}/>}
  </main>;
}
