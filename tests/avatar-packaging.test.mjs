import assert from 'node:assert/strict';
import test from 'node:test';
import { creatorSubmission } from '../src/videoCreatorOptions.js';

const config = { createPath: '/api/video/production/create' };
const payload = {
  title: '测试', script: '这是第一句话。这里是第二句。', materials: [],
  scene: 'digital_human_video', useCover: true, useBackgroundMusic: true,
  shanjianData: {
    styleId: 'template', speakerId: 'voice', virtualmanId: 'avatar',
    content: '这是第一句话。这里是第二句。', materials: [],
    packRules: { headerSwitch: true, backgroundMusic: { audioSwitch:true, audioUrl:'https://example.com/music.mp3' } },
    processRules: { firstFrameCover: { coverSwitch: true, templateId:'cover', imageUrl:'https://example.com/cover.jpg' } },
  },
};
test('empty avatar keeps the template, captions, music and cover without a plain fallback', () => {
  const {paths, body} = creatorSubmission('oral',config,payload);
  assert.deepEqual(paths,['/api/video/custom-virtualman-broadcast/create']);
  const data = body.shanjianData;
  assert.equal(data.styleId,'template');
  assert.equal(data.packRules.subtitleSwitch,true);
  assert.equal(data.packRules.materialSwitch,false);
  assert.equal(data.packRules.backgroundMusic.audioSwitch,true);
  assert.equal(data.processRules.firstFrameCover.coverSwitch,true);
  assert.equal(data.scenes[0].captions.content,payload.script);
  assert.ok(!('materials' in data));
});
test('template draft stays in oral mode', () => {
  const draft = creatorSubmission('oral',config,{...payload,usePackaging:true,is_draft:true});
  assert.ok(!draft.body.shanjianData.scenes);
  assert.equal(draft.body.usePackaging,true);
});
test('explicit opt-out, additional materials and other modes keep their original paths', () => {
  for (const [mode, body] of [['oral',{...payload,usePackaging:false}],['oral',{...payload,materials:[{}]}],['professional',payload],['mix',payload],['materialPackage',payload]]) {
    assert.deepEqual(creatorSubmission(mode,config,body), {paths:[config.createPath], body});
  }
});
