import test from 'node:test';
import assert from 'node:assert/strict';
import {humanDefaults,fillHumanDefaults,humanRequirements} from '../src/directorHuman.js';
import {buildSettings} from '../src/directorFlows.js';
import {buildCreatorOptionalMedia} from '../src/videoCreatorOptions.js';

const resources={
  videoTemplate:[{id:1,aspectRatio:'9:16'}],
  coverTemplate:[{id:2,aspectRatio:'16:9'},{id:3,aspectRatio:'9:16'}],
  music:[{audioUrl:''},{audioUrl:'song1'},{audioUrl:'song2'}],
  material:[{title:'茶园',type:'video',url:'garden',raw:{duration:12}},
    {title:'无关',url:'other',type:'video',duration:9}]
};
const defaults=humanDefaults(resources,'茶园清晨',()=>0.99);
const selected=fillHumanDefaults({human:{id:5},voice:{id:6}},defaults);
const cover={url:'face'};
test('director human flow overrides disabled cover and music, pure mix keeps its options',()=>{
  const config={cover:false,music:'off'};
  assert.equal(buildSettings('oral',config).cover,true);
  assert.equal(buildSettings('oral',config).music,'auto');
  assert.equal(buildSettings('mix',config).music,'off');
  assert.equal(buildSettings('mix',config).cover,false);
});
test('real footage, packaging, matching cover ratio and random playable music survive payload construction',()=>{
  assert.deepEqual(defaults.footage.map(x=>x.url),['garden']);
  assert.equal(defaults.footage[0].duration,12);
  assert.equal(selected.videoTemplate.id,1);
  assert.equal(humanRequirements(selected,cover,defaults.footage),'');
  const media=buildCreatorOptionalMedia({coverUrl:cover.url,coverTemplateId:selected.coverTemplate.id,musicUrl:selected.music.audioUrl});
  assert.equal(media.firstFrameCover.templateId,'3');
  assert.equal(media.firstFrameCover.coverSwitch,true);
  assert.equal(media.backgroundMusic.audioUrl,'song2');
  assert.equal(media.backgroundMusic.audioSwitch,true);
  assert.equal(fillHumanDefaults({music:{audioUrl:'chosen'}},defaults).music.audioUrl,'chosen');
});
test('missing required components block submission',()=>{
  for(const key of ['human','voice','videoTemplate','coverTemplate','music']){
    assert.ok(humanRequirements({...selected,[key]:{}},cover,defaults.footage));
  }
  assert.ok(humanRequirements(selected,null,defaults.footage));
  assert.ok(humanRequirements(selected,cover,[]));
  assert.equal(humanDefaults(resources,'海边').footage.length,0);
});

import {humanCopy,productionPlan} from '../src/directorLab.js';
test('avatar title and topics survive markup outside the narrated draft',()=>{
  const plan=productionPlan('**标题：** 独立思考\n🏷️ 标签话题：\n#认知提升 #独立思考\n<制作稿 类型="oral">先听听不同的声音。</制作稿>');
  assert.deepEqual(humanCopy(plan.script,plan),{title:'独立思考',topic:'#认知提升 #独立思考',script:'先听听不同的声音。'});
});
test('raw scripts with multiline fields exclude publishing metadata from narration',()=>{
  const text='【标题】\n独立思考\n【口播正文】\n先听听不同的声音。\n话题标签：\n#认知 #成长';
  assert.deepEqual(humanCopy(text),{title:'独立思考',topic:'#认知 #成长',script:'先听听不同的声音。'});
  assert.equal(humanCopy('正文：先听听不同的声音。\n#认知 #成长').script,'先听听不同的声音。');
});
test('plain avatar scripts get editable defaults without another model request',()=>{
  const draft=humanCopy('独立思考为什么重要？\n先听听不同的声音。');
  assert.equal(draft.title,'独立思考为什么重要');
  assert.match(draft.topic,/#/);
  assert.equal(draft.script,'独立思考为什么重要？\n先听听不同的声音。');
});
