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
