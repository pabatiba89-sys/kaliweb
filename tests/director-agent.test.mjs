import test from 'node:test';
import assert from 'node:assert/strict';
import {currentPlan,inspectAssets,direction} from '../src/directorAgent.js';
import {buildSettings} from '../src/directorFlows.js';

test('only the latest complete answer may start production',()=>{
  const rows=[{role:'assistant',content:'<制作稿 类型="mix">白茶</制作稿>'}];
  assert.equal(currentPlan(rows).suggested,'mix');
  assert.equal(currentPlan([...rows,{role:'assistant',content:'确认吗？'}]),undefined);
  assert.equal(currentPlan([{...rows[0],incomplete:true}]),undefined);
});
test('check real asset categories without replacing picks or sending names and URLs',async()=>{
  const seen=[];
  const report=await inspectAssets(async key=>{
    seen.push(key);
    if(key==='videoTemplate')throw Error('offline');
    return {items:key==='material'?[{title:'海边'},{title:'白茶茶园私有',url:'private'}]:[{title:'unique',id:8}],more:false};
  },buildSettings('oral',{music:'off'}),{voice:{id:22}},'白茶带货视频');
  assert.deepEqual(seen.sort(),['human','material','music','videoTemplate']);
  assert.equal(report.hints.material[0].url,'private');
  assert.equal(report.hints.human.id,8);
  assert.match(report.summary,/查询未完成/);
  assert.doesNotMatch(direction('oral',report.summary,'带货'),/私有|private|unique/);
});
test('unmatched footage is never recommended and auth errors stop planning',async()=>{
  const cfg=buildSettings('mix');
  const report=await inspectAssets(async()=>({items:[{title:'海边'}]}),cfg,{},'茶园');
  assert.equal(report.hints.material,undefined);
  await assert.rejects(inspectAssets(async()=>{throw Object.assign(Error('login'),{code:401})},cfg,{},'茶园'),/login/);
});
