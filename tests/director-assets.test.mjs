import test from 'node:test';
import assert from 'node:assert/strict';
import {localAssetIntent as route,chooseAsset,readyMode,applyAssets} from '../src/directorAssets.js';
test('local asset intents and conversational instructions are distinct',()=>{
  for(const [q,k] of [['调取我的数字人资产','human'],['帮我看看声音资产','voice'],['剪辑模板','videoTemplate'],['有哪些混剪模板','mixTemplate'],['我的音乐资产','music'],['调出空镜素材','material']])assert.equal(route(q).kinds[0],k);
  assert.deepEqual(route('调取数字人资产，声音资产，剪辑模板，音乐资产，空镜素材').kinds,['human','voice','videoTemplate','music','material']);
  for(const q of ['用数字人讲白茶','帮我写一条数字人口播稿','选择音乐有什么技巧','给我生成音乐','给我写一段空镜描述'])assert.equal(route(q),null);
  assert.equal(route('选第二个',true).index,2);
  assert.equal(route('下一页',true).more,true);
  assert.equal(route('搜索茶园空镜').keyword,'茶园');
});
test('template types stay separate and material toggles independently',()=>{
  const assets={human:{id:1,cover:'face'},voice:{id:2},videoTemplate:{id:3},mixTemplate:{id:4},music:{id:5,audioUrl:'song'}};
  assert.equal(readyMode(assets),'oral');
  const fresh=()=>({selected:{},optionalMedia:{}});
  const oral=applyAssets(fresh(),assets,'oral'),mix=applyAssets(fresh(),assets,'mix');
  assert.equal(oral.selected.videoTemplate.id,3);
  assert.equal(mix.selected.videoTemplate.id,4);
  assert.equal(mix.selected.human,undefined);
  assert.equal(oral.selected.music.audioUrl,'song');
  let state=assets;
  for(const id of [1,2,1])state=chooseAsset(state,'material',{id});
  assert.deepEqual(state.material,[{id:2}]);
});

import {flows,buildSettings,flowSteps,missingSteps,flowInstruction} from '../src/directorFlows.js';
test('seven configurable paths preserve mandatory steps, skip selected assets and reject invalid categories',()=>{
  assert.equal(Object.keys(flows).length,7);
  const cfg=buildSettings('oral',{order:['voice','voice','invalid','material'],material:true,music:'pick'});
  assert.deepEqual(flowSteps(cfg),['voice','material','human','videoTemplate']);
  assert.deepEqual(missingSteps(cfg,{voice:{id:1},material:[{id:2}]}),['human','videoTemplate']);
  assert.deepEqual(flowSteps(buildSettings('mix',{order:['human'],material:false,music:'off'})),['material','voice','mixTemplate']);
  assert.deepEqual(flowSteps(buildSettings('oral')),['human','voice','videoTemplate']);
});
test('specific flow preferences enter only the model instructions for that flow',()=>{
  assert.match(flowInstruction('ai',buildSettings('ai',{frame:true})),/frame/);
  assert.match(flowInstruction('music',buildSettings('music',{song:'instrumental'})),/纯音乐/);
  assert.match(flowInstruction('image',buildSettings('image',{instruction:'清晨自然光'})),/清晨自然光/);
  assert.equal(flowInstruction('',null),'');
});

test('speaker templates produce AI video drafts with distinct speaker directions',()=>{
 for(const key of ['dialogue','solo']){
   const cfg=buildSettings(key,{direct:true});
   assert.equal(cfg.direct,false);
   const instruction=flowInstruction(key,cfg);
   assert.ok(instruction.includes('类型="ai"'));
   assert.ok(instruction.includes(flows[key].name));
 }
});
