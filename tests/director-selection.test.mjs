import test from 'node:test';
import assert from 'node:assert/strict';
import {command,currentPlan} from '../src/directorAgent.js';
import {buildSettings} from '../src/directorFlows.js';
import {modelSelection,resolveSelection} from '../src/directorSelection.js';

const original='数字人选择啸岳，多个就选第一个； 声音用啸岳， 其他随机';
const batch=command(original).selection;
const load=async (k,{page})=>{
  if(k==='voice'&&page===1)return {items:[{id:4,title:'别人'}],more:true,cursor:'next'};
  return {items:[1,2].map(id=>({id,title:'啸岳'+id,audioUrl:'demo'}))};
};
test('multiple selections follow library order, voice on page 2, randomized defaults',async()=>{
  assert.deepEqual(batch.names,{human:'啸岳',voice:'啸岳'});
  const {next,issues}=await resolveSelection(load,batch,buildSettings('oral'),{},()=>0.99);
  assert.deepEqual(issues,[]);
  assert.deepEqual([next.human.id,next.voice.id,next.videoTemplate.id,next.music.id],[1,1,2,2]);
  assert.equal(next.material,undefined);
});
test('never substitute a random voice or old voice for missing requested name',async()=>{
  const {next,issues}=await resolveSelection((k,q)=>k==='voice'?{items:[]}:load(k,q),batch,buildSettings('oral',{music:'off'}),{voice:{id:3}});
  assert.equal(next.voice,undefined);
  assert.equal(next.music,undefined);
  assert.equal(issues[0].key,'voice');
});
test('compound creation request keeps the topic',()=>{
  assert.equal(command('帮我做白茶带货视频，数字人和声音都用啸岳，其余随机').selection.request,'帮我做白茶带货视频');
  assert.equal(command('选第一个',true).index,1);
  assert.equal(command('数字人选择有什么技巧？'),null);
});
test('model filters constrained to known fields, current text and explicit randomization',()=>{
  const source='让啸岳出镜，旁白也让他来，剩下的随便';
  const tag=x=>'<资产选择>'+JSON.stringify(x)+'</资产选择>';
  const reply=tag({human:'啸岳',voice:'啸岳',random:true});
  assert.equal(modelSelection(reply,source).names.voice,'啸岳');
  for(const obj of [{url:'啸岳'},{voice:'其他人'},{human:'啸岳',submit:true}])assert.equal(modelSelection(tag(obj),source),null);
  assert.equal(modelSelection(reply,'让啸岳出镜'),null);
  assert.equal(currentPlan([{role:'assistant',content:'<制作稿 类型="oral">口播</制作稿>'},{role:'user',content:source},{role:'assistant',content:reply}]).script,'口播');
});
