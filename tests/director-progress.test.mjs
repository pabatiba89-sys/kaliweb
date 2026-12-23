import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';

const code=buildSync({entryPoints:['src/DirectorProduction.jsx'],bundle:true,platform:'node',
  write:false,format:'cjs',external:['react'],define:{'import.meta.env':'{}'}}).outputFiles[0].text;
const require=createRequire(import.meta.url);
function mount(inspect,job={taskId:'123',mode:'oral'}){
  const updates=[],cleanups=[];
  const mod={};
  const hooks={...require('react'),useRef:current=>({current}),useState:v=>[v,()=>{}],
    useEffect:fn=>cleanups.push(fn())};
  new Function('module','require','setTimeout','setInterval',code)(mod,k=>k==='react'?hooks:require(k),
    ()=>assert.fail('scheduled task check'),()=>assert.fail('scheduled polling'));
  const tree=mod.exports.Job({job,tools:{inspect},update:v=>updates.push(v)});
  const button=tree.props.children[1].props.children?.[1];
  return {click:button?.props.onClick,updates,close:()=>cleanups.forEach(fn=>fn?.())};
}
test('pending cards never schedule checks and only refresh the clicked task once',async()=>{
  const calls=[];
  const inspect=async job=>{calls.push(job.taskId);return {status:{key:'processing'}};};
  const a=mount(inspect),b=mount(inspect,{taskId:'456',mode:'mix'});
  assert.deepEqual(calls,[]);
  await Promise.all([a.click(),a.click()]);
  assert.deepEqual(calls,['123']);
  await b.click();
  assert.deepEqual(calls,['123','456']);
});
test('query error waits for next click and completion updates the job',async()=>{
  let calls=0;
  const a=mount(async()=>{if(++calls===1)throw Error('offline');return {videoUrl:'done.mp4'};});
  await a.click();
  assert.equal(calls,1);
  await a.click();
  assert.equal(a.updates[0].url,'done.mp4');
});
test('failed tasks stop and unmounted cards ignore late responses',async()=>{
  const a=mount(async()=>({status:{key:'failed'},failureReason:'error'}));
  await a.click();
  assert.equal(a.updates[0].failed,'error');
  const b=mount(async()=>({videoUrl:'done.mp4'}));
  const read=b.click();
  b.close();
  await read;
  assert.deepEqual(b.updates,[]);
});
