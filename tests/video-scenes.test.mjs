import test from 'node:test';
import assert from 'node:assert/strict';
import { scenes,sceneDraft } from '../src/videoScenePresets.js';
import {buildAIVideoPayload} from '../src/aiVideo.js';
for(const scene of scenes)test(scene.title,()=>{
 const files=Object.fromEntries(scene.slots.map(k=>[k,{url:'https://example.org/'+k,duration:8}]));
 const args=[{key:'seedance-2-mini'},(url,type,extra)=>({url,type,...extra})];
 if(scene.slots.length)assert.throws(()=>sceneDraft(scene,{},...args));
 const draft=sceneDraft(scene,files,...args);
 const body=buildAIVideoPayload(draft.form,draft.references);
 assert.equal(body.prompt,scene.prompt);
 assert.equal(body.first_frame_url,files.frame?.url);
 for(const type of ['image','video','audio'])assert.equal(body['reference_'+type+'_urls']?.[0],files[type+'s']?.url);
});
