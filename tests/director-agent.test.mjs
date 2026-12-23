import test from 'node:test';
import assert from 'node:assert/strict';
import {command,currentPlan,detectFlow,inspectAssets,direction} from '../src/directorAgent.js';
import {buildSettings} from '../src/directorFlows.js';

test('five routes and free commands stay distinct from creation requests',()=>{
  for(const [q,k] of [['帮我做一条白茶带货视频','oral'],['不要数字人，用素材混剪','mix'],['写一首歌','music'],['生成一张图片','image'],['做AI视频','ai'],['什么是数字人','']])assert.equal(detectFlow(q),k);
  assert.deepEqual(command('换个女声'),{kinds:['voice'],keyword:'女'});
  assert.deepEqual(command('用我自己的数字人'),{kinds:['human']});
  assert.equal(command('直接做吧').make,true);
  assert.equal(command('就用刚才那个').undo,true);
  assert.equal(command('帮我做一条数字人视频'),null);
});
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
  assert.deepEqual(seen.sort(),['human','material','videoTemplate']);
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
