import test from 'node:test';
import assert from 'node:assert/strict';
import {imageReceipt,refreshImage} from '../src/directorImageProgress.js';
const source='https://example.com/source.png', output='https://example.com/result.png';
const row={id:42,task_id:'job-1',image_url:source,output_url:output};
const load=async()=>({ok:true,data:{records:[{id:43,task_id:'job-2',image_url:source},row]}});
test('record ID and task ID are distinct, original photo never replaces the output',async()=>{
 const job=imageReceipt({id:42,task_id:'job-1',image_url:source},source);
 assert.equal(job.recordId,'42');assert.equal(job.taskId,'job-1');assert.equal(job.url,'');
 for(const j of [job,{taskId:'42'},{taskId:'job-1'}])assert.equal((await refreshImage(load,j)).url,output);
});
test('wrong task is never shown, even on detail fallback',async()=>{
 await assert.rejects(refreshImage(load,{taskId:'missing'}),/未匹配/);
});
test('pending and failed records do not show input photo',async()=>{
 for(const status of ['failed','processing']){
 const result=await refreshImage(async()=>({ok:true,data:[{id:42,status,image_url:source}]}),{recordId:'42'});
 assert.equal(result.url,'');assert.equal(!!result.failed,status==='failed');
 }
});
test('paginated lookup selects exact task and stops',async()=>{
 let calls=0;
 const job=await refreshImage(async(_,opts)=>{
  calls++;return {ok:true,data:opts.params.page===1?Array(50).fill({id:43}):[row]};
 },{taskId:'job-1'});
 assert.equal(calls,2);assert.equal(job.url,output);
});
test('task ID resolves the output even if create returned another internal id',async()=>{
 const next=await refreshImage(load,{recordId:'43',taskId:'job-1'});
 assert.equal(next.recordId,'42');assert.equal(next.url,output);
});
