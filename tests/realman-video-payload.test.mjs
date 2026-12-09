import assert from 'node:assert/strict';
import test from 'node:test';

import { buildRealmanPackagingPayload } from '../src/realmanVideo.js';

test('builds a real-person packaging payload without digital-human-only fields', () => {
  const payload = buildRealmanPackagingPayload({
    sourceVideo: { videoUrl: 'https://cdn.example.com/source.mp4', duration: 4.2, prompt: 'do not submit this as a script' },
    title: 'Neon city package',
    topic: 'Office humor',
    language: 'en-US',
    template: { id: 'style-8' },
    music: { audioUrl: 'https://cdn.example.com/music.mp3' },
    cover: { url: 'https://cdn.example.com/video-cover.jpg' },
    materials: [
      { type: 'image', url: 'https://cdn.example.com/cover.jpg' },
      { type: 'video', fileUrl: 'https://cdn.example.com/cutaway.mp4' },
    ],
  });

  assert.equal(payload.videoUrl, 'https://cdn.example.com/source.mp4');
  assert.equal(payload.tags, 'Office humor');
  assert.equal(payload.tag, 'Office humor');
  assert.equal(payload.videoTemplateId, 'style-8');
  assert.equal(payload.durationSeconds, 5);
  assert.equal(payload.coverUrl, 'https://cdn.example.com/video-cover.jpg');
  assert.equal(payload.cover, 'https://cdn.example.com/video-cover.jpg');
  assert.deepEqual(payload.processRules, {
    resourcePreprocessMethod: 'sliceMerge',
    watermarkShow: true,
    firstFrameCover: {
      coverSwitch: true,
      imageUrl: 'https://cdn.example.com/video-cover.jpg',
    },
  });
  assert.deepEqual(payload.shanjianData.processRules, payload.processRules);
  assert.deepEqual(payload.materials, [
    { type: 'image', fileUrl: 'https://cdn.example.com/cover.jpg' },
    { type: 'video', fileUrl: 'https://cdn.example.com/cutaway.mp4' },
  ]);
  assert.equal(payload.shanjianData.packRules.backgroundMusic.volume, 0.3);
  for (const key of ['script', 'content', 'subtitle', 'subtitles', 'introduceCard', 'speakerId', 'virtualmanId']) {
    assert.equal(Object.hasOwn(payload, key), false);
    assert.equal(Object.hasOwn(payload.shanjianData, key), false);
  }
});

test('leaves background music unset so the backend can pick one automatically', () => {
  const payload = buildRealmanPackagingPayload({
    sourceVideo: { video_url: 'https://cdn.example.com/source.mp4', duration_seconds: 5 },
    title: 'Auto music',
    template: { style_id: 'style-9' },
  });

  assert.equal(payload.styleId, 'style-9');
  assert.equal(payload.packRules.materialSwitch, false);
  assert.equal(Object.hasOwn(payload.packRules, 'backgroundMusic'), false);
  assert.equal(payload.coverUrl, '');
  assert.deepEqual(payload.processRules, { resourcePreprocessMethod: 'sliceMerge', watermarkShow: true });
});

test('submits an uploaded source video through the existing packaging fields', () => {
  const payload = buildRealmanPackagingPayload({
    sourceVideo: { url: 'https://cdn.example.com/uploaded-source.mov', duration: 12.4 },
    title: 'Uploaded source',
    topic: 'Interview',
    template: { id: 'style-upload' },
  });

  assert.equal(payload.videoUrl, 'https://cdn.example.com/uploaded-source.mov');
  assert.equal(payload.sourceVideoUrl, 'https://cdn.example.com/uploaded-source.mov');
  assert.equal(payload.shanjianData.videoUrl, 'https://cdn.example.com/uploaded-source.mov');
  assert.equal(payload.durationSeconds, 13);
});

test('keeps the cover template and cover image in separate submission fields', () => {
  const payload = buildRealmanPackagingPayload({
    sourceVideo: { videoUrl: 'https://cdn.example.com/source.mp4', duration: 5 },
    title: 'Template cover',
    topic: 'Workplace',
    template: { id: 'style-10' },
    cover: { url: 'https://cdn.example.com/video-cover.jpg' },
    coverTemplate: { id: 'cover-template-3', title: 'Clean cover', cover: 'https://cdn.example.com/template-preview.jpg' },
  });

  assert.equal(payload.coverUrl, 'https://cdn.example.com/video-cover.jpg');
  assert.equal(payload.cover, 'https://cdn.example.com/video-cover.jpg');
  assert.equal(payload.coverTemplateId, 'cover-template-3');
  assert.equal(payload.coverplate, 'cover-template-3');
  assert.equal(payload.coverTemplateName, 'Clean cover');
  assert.equal(payload.coverTemplatePreviewUrl, 'https://cdn.example.com/template-preview.jpg');
  assert.deepEqual(payload.processRules, {
    resourcePreprocessMethod: 'sliceMerge',
    watermarkShow: true,
    firstFrameCover: {
      coverSwitch: true,
      templateId: 'cover-template-3',
      imageUrl: 'https://cdn.example.com/video-cover.jpg',
    },
  });
  assert.deepEqual(payload.shanjianData.processRules, payload.processRules);
});

test('explicitly disables background music and cover for real-person packaging', () => {
  const payload = buildRealmanPackagingPayload({
    sourceVideo: { videoUrl: 'https://cdn.example.com/source.mp4', duration: 5 },
    title: 'No optional media',
    topic: 'Workplace',
    template: { id: 'style-11' },
    music: { audioUrl: 'https://cdn.example.com/old-music.mp3' },
    cover: { url: 'https://cdn.example.com/old-cover.jpg' },
    coverTemplate: { id: 'old-cover-template' },
    useBackgroundMusic: false,
    useCover: false,
  });

  assert.equal(payload.useBackgroundMusic, false);
  assert.equal(payload.useCover, false);
  assert.equal(payload.coverUrl, '');
  assert.equal(payload.coverTemplateId, '');
  assert.deepEqual(payload.packRules.backgroundMusic, {
    audioSwitch: false,
    audioUrl: '',
    url: '',
    volume: 0.3,
  });
  assert.deepEqual(payload.processRules, { resourcePreprocessMethod: 'sliceMerge', watermarkShow: true, firstFrameCover: { coverSwitch: false } });
  assert.equal(payload.shanjianData.useBackgroundMusic, false);
  assert.equal(payload.shanjianData.useCover, false);
});

test('sends edited subtitles without changing the remaining packaging payload', () => {
  const options = { title: 'Interview', template: { id: 'interview' }, useCover: false };
  const subtitle = [{ startMs: 10, endMs: 200, text: '你' }];
  const { subtitle: topLevel, shanjianData: { subtitle: submitted, ...nested }, ...outer } = buildRealmanPackagingPayload({ ...options, subtitle });
  assert.deepEqual(submitted, subtitle);
  assert.deepEqual(topLevel, submitted);
  assert.equal(nested.processRules.resourcePreprocessMethod, 'sliceMerge');
  assert.deepEqual({ ...outer, shanjianData: nested }, buildRealmanPackagingPayload(options));
});

test('preserves an explicit disabled watermark with optional topic and materials empty', () => {
  const payload = buildRealmanPackagingPayload({ watermarkShow: false });
  assert.equal(payload.watermarkShow, false);
  assert.equal(payload.shanjianData.processRules.watermarkShow, false);
  assert.equal(payload.tags, '');
  assert.deepEqual(payload.materials, []);
  assert.equal(payload.packRules.materialSwitch, false);
});
