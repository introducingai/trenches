import {test} from 'node:test'
import assert from 'node:assert/strict'
import {projects} from './projects.mjs'
import {read} from './culture/brief.mjs'
const fixture=read(new URL('culture/example.json',import.meta.url))
test('three distinct cuts in two languages with local layers and the editor’s anchor',()=>{
 const {drafts}=projects(fixture)
 assert.equal(drafts.length,6)
 assert.equal(new Set(drafts.map(d=>d.name)).size,6)
 assert.equal(new Set(drafts.map(d=>d.project.scene.layers[0].value)).size,3)
 for(const {project:d,name} of drafts){
   assert.equal(d.version,'meme-surgery/70')
   assert.deepEqual(d.files,{})
   assert.equal(d.source,'')
   assert.equal(d.scene.layers.at(-1).value,fixture.story.detail[name.slice(-7,-5)])
   assert.ok(Scene70.check(d.scene,new Set(MemeVoice.cutouts)))
 }
})
test('an outdated story yields zero canvases',()=>{
 assert.deepEqual(projects({...fixture,asOf:'2026-12-30T00:00:00Z'}).drafts,[])
})

import {badge} from './badge.mjs'
test('the studio control is editable, asset-free and bilingual',()=>{
 for(const lang of ['en','pt']){
   const doc=badge(lang)
   assert.equal(doc.scene.layers.length,41)
   assert.equal(doc.scene.layers[1].value,lang==='en'?'VISITOR':'VISITANTE')
   assert.ok(Scene70.check(doc.scene,new Set()))
   assert.ok(doc.scene.layers.every(l=>['text','mark','ink'].includes(l.kind)))
 }
 assert.throws(()=>badge('fr'))
})
