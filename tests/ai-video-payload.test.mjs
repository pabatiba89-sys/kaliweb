import assert from 'node:assert/strict';
import test from 'node:test';

import {
  AI_VIDEO_DEFAULT_MODEL_KEY,
  buildAIVideoPayload,
  buildAIVideoPromptInstruction,
  buildAIVideoPublishPayload,
  getAIVideoDialogueTitle,
  getAIVideoRemakeDraft,
  getAIVideoSequelDraft,
  getHappyWanInputError,
  normalizeAIVideoTopics,
} from '../src/aiVideo.js';

const baseForm = {
  prompt: 'A neon city walk',
  duration: 5,
  resolution: '480p',
  aspectRatio: '9:16',
  generateAudio: true,
  firstFrameUrl: '',
  lastFrameUrl: '',
  characterIds: '',
  audioIds: '',
  seed: '',
};

test('defaults new AI video drafts to Seedance Mini', () => {
  assert.equal(AI_VIDEO_DEFAULT_MODEL_KEY, 'seedance-2-mini');
  assert.equal(getAIVideoRemakeDraft({}).form.model, AI_VIDEO_DEFAULT_MODEL_KEY);
});

test('maps Seedance reference videos and durations for billing', () => {
  const payload = buildAIVideoPayload({ ...baseForm, model: 'seedance-2-fast', mode: 'reference-to-video' }, {
    images: [{ url: 'https://example.com/reference.jpg' }],
    videos: [{ url: 'https://example.com/reference.mp4', duration: 3 }],
    audios: [{ url: 'https://example.com/reference.mp3' }],
  });

  assert.deepEqual(payload.reference_video_urls, ['https://example.com/reference.mp4']);
  assert.deepEqual(payload.reference_video_durations, [3]);
  assert.deepEqual(payload.reference_image_urls, ['https://example.com/reference.jpg']);
  assert.deepEqual(payload.reference_audio_urls, ['https://example.com/reference.mp3']);
});

test('maps Kling image mode and removes unsupported resolution', () => {
  const payload = buildAIVideoPayload({
    ...baseForm,
    model: 'kling-2.6',
    mode: 'image-to-video',
    firstFrameUrl: 'https://example.com/first.jpg',
  }, {});

  assert.deepEqual(payload.image_urls, ['https://example.com/first.jpg']);
  assert.equal(payload.sound, true);
  assert.equal('resolution' in payload, false);
});

test('maps Gemini video input and omits output duration', () => {
  const payload = buildAIVideoPayload({
    ...baseForm,
    model: 'gemini-omni-1.1-flash',
    mode: 'multimodal',
    resolution: '720p',
    characterIds: 'character-1, character-2',
    audioIds: 'audio-1',
  }, {
    videos: [{ url: 'https://example.com/input.mp4', duration: 4 }],
  });

  assert.deepEqual(payload.video_list, [{ url: 'https://example.com/input.mp4' }]);
  assert.deepEqual(payload.character_ids, ['character-1', 'character-2']);
  assert.deepEqual(payload.audio_ids, ['audio-1']);
  assert.equal('duration' in payload, false);
});

test('keeps the explicit MiniMax H3 mode and frame inputs', () => {
  const payload = buildAIVideoPayload({
    ...baseForm,
    model: 'minimax-h3',
    mode: 'image-to-video',
    resolution: '768p',
    firstFrameUrl: 'https://example.com/first.jpg',
    lastFrameUrl: 'https://example.com/last.jpg',
  }, {});

  assert.equal(payload.mode, 'image-to-video');
  assert.equal(payload.first_frame_url, 'https://example.com/first.jpg');
  assert.equal(payload.last_frame_url, 'https://example.com/last.jpg');
});

test('uses a cloned voice audio URL as Seedance reference audio', () => {
  const payload = buildAIVideoPayload(
    { ...baseForm, model: 'seedance-2-fast', mode: 'reference-to-video' },
    { images: [], videos: [], audios: [{ name: 'Cloned voice', url: 'https://example.com/cloned-voice.mp3' }] },
  );

  assert.deepEqual(payload.reference_audio_urls, ['https://example.com/cloned-voice.mp3']);
});

test('restores an AI video detail into an editable remake draft', () => {
  const draft = getAIVideoRemakeDraft({
    model: 'seedance-2-fast',
    mode: 'reference-to-video',
    prompt: 'A cinematic tea-house conversation',
    duration: 8,
    resolution: '480p',
    aspectRatio: '9:16',
    raw: {
      generate_audio: true,
      input: {
        prompt: 'A cinematic tea-house conversation',
        reference_image_urls: ['https://example.com/person.jpg'],
        reference_video_urls: ['https://example.com/motion.mp4'],
        reference_audio_urls: ['https://example.com/music.mp3'],
      },
      pricing_snapshot: { input_video_seconds: '6' },
    },
  });

  assert.equal(draft.form.prompt, 'A cinematic tea-house conversation');
  assert.equal(draft.form.mode, 'reference-to-video');
  assert.equal(draft.references.images[0].url, 'https://example.com/person.jpg');
  assert.equal(draft.references.videos[0].duration, 6);
  assert.equal(draft.references.audios[0].url, 'https://example.com/music.mp3');
});

test('derives Gemini frame mode instead of trusting its generic stored mode', () => {
  const draft = getAIVideoRemakeDraft({
    model: 'gemini-omni-1.1-flash',
    mode: 'multimodal',
    raw: { input: { prompt: 'Animate this frame', first_frame_url: 'https://example.com/first.jpg' } },
  });

  assert.equal(draft.form.mode, 'first-last-frame');
  assert.equal(draft.form.firstFrameUrl, 'https://example.com/first.jpg');
});

test('builds an editable sequel draft from the finished video', () => {
  const draft = getAIVideoSequelDraft({
    model: 'kling-2.6',
    mode: 'image-to-video',
    prompt: '人物走进雨夜车站。',
    duration: 10,
    videoUrl: 'https://example.com/finished.mp4',
    raw: {
      input: {
        prompt: '人物走进雨夜车站。',
        reference_image_urls: ['https://example.com/character.jpg'],
        reference_audio_urls: ['https://example.com/ambience.mp3'],
      },
    },
  }, 'seedance-2-mini');

  assert.equal(draft.form.model, 'seedance-2-mini');
  assert.equal(draft.form.mode, 'reference-to-video');
  assert.match(draft.form.prompt, /续集：从当前视频结尾自然衔接/);
  assert.equal(draft.form.firstFrameUrl, '');
  assert.equal(draft.references.images[0].url, 'https://example.com/character.jpg');
  assert.equal(draft.references.videos[0].url, 'https://example.com/finished.mp4');
  assert.equal(draft.references.videos[0].duration, 10);
  assert.equal(draft.references.audios[0].url, 'https://example.com/ambience.mp3');
});

test('uses an English sequel cue for an English prompt', () => {
  const draft = getAIVideoSequelDraft({
    prompt: 'A cyclist reaches the edge of the forest.',
    videoUrl: 'https://example.com/finished.mp4',
    duration: 5,
  });

  assert.match(draft.form.prompt, /Continue seamlessly from the end/);
});

test('builds a single-output video prompt instruction with current generation settings', () => {
  const instruction = buildAIVideoPromptInstruction('露天茶馆里的温暖对话', {
    model: 'Seedance 2.0 Fast',
    duration: 5,
    resolution: '480p',
    aspectRatio: '9:16',
    generateAudio: true,
  });

  assert.match(instruction, /只输出最终提示词正文/);
  assert.match(instruction, /当前模型：Seedance 2\.0 Fast/);
  assert.match(instruction, /当前生成设置：5s · 480P · 9:16 · audio enabled/);
  assert.match(instruction, /用户想法：露天茶馆里的温暖对话/);
});

test('normalizes manually entered AI video topics', () => {
  assert.deepEqual(normalizeAIVideoTopics('#AI 视频，产品发布\nAI视频; 海外 营销'), ['AI视频', '产品发布', '海外营销']);
});

test('uses the first spoken sentence as the AI video title', () => {
  const prompt = '场景：深夜办公室。Elena 抬眼看 Adrian，说：“你那计划滴水不漏，最后漏得一点不剩。今晚重做。”镜头缓慢推进。';
  assert.equal(getAIVideoDialogueTitle(prompt), '你那计划滴水不漏，最后漏得一点不剩。');
  assert.equal(getAIVideoDialogueTitle('No spoken dialogue here.'), 'AI 真人视频');
});

test('builds the dedicated AI video publish payload', () => {
  assert.deepEqual(buildAIVideoPublishPayload({
    videoId: '123',
    title: '  AI 成片标题  ',
    topics: '#话题1, 话题2',
    accountId: '8',
    publishAt: '2026-09-01T12:00',
    publishNow: false,
  }), {
    ai_video_id: 123,
    title: 'AI 成片标题',
    topics: ['话题1', '话题2'],
    publish_account_id: 8,
    publish_time: '2026-09-01 12:00',
    publish_now: false,
  });
});

test('uses the selected HappyWan mode and sends only its matching media', () => {
  const form = {
    ...baseForm,
    model: 'happywan/video',
    aspectRatio: 'adaptive',
    generateAudio: false,
    lastFrameUrl: 'https://example.com/last.jpg',
  };
  const references = {
    images: [{ url: 'https://example.com/input.jpg' }],
    videos: [{ url: 'https://example.com/input.mp4', duration: 2.01 }],
    audios: [{ url: 'https://example.com/input.mp3' }],
  };

  const text = buildAIVideoPayload({ ...form, mode: 'text-to-video' }, references);
  assert.equal(text.model, 'happywan');
  assert.equal(text.reference_task_type, 'auto');
  assert.equal(text.audio, false);
  assert.equal('generate_audio' in text, false);
  assert.equal('mode' in text, false);
  assert.equal(text.aspect_ratio, 'adaptive');
  assert.equal('last_frame_url' in text, false);
  assert.equal('reference_video_urls' in text, false);

  const frames = buildAIVideoPayload({ ...form, mode: 'first-last-frame', prompt: '' }, references);
  assert.equal(getHappyWanInputError(frames), '');
  assert.equal(frames.last_frame_url, form.lastFrameUrl);
  assert.equal('reference_image_urls' in frames, false);

  const reference = buildAIVideoPayload({ ...form, model: 'happywan-video', mode: 'reference-to-video' }, references);
  assert.equal(reference.reference_task_type, 'reference');
  assert.deepEqual(reference.reference_video_durations, [2.01]);
  assert.deepEqual(reference.reference_audio_urls, ['https://example.com/input.mp3']);
  assert.equal('last_frame_url' in reference, false);
});

test('uses HappyWan edit constraints and preserves extended output options', () => {
  const form = { ...baseForm, model: 'happywan', mode: 'edit', outputFormat: 'mov', returnLastFrame: true };
  const videos = [{ url: 'https://example.com/input.mp4', duration: 2.01 }];
  const edit = buildAIVideoPayload(form, { videos });
  assert.equal(edit.duration, -1);
  assert.equal(edit.aspect_ratio, 'adaptive');
  assert.equal(edit.reference_task_type, 'edit');
  assert.equal(edit.return_last_frame, true);
  assert.equal(edit.output_format, 'mov');
  assert.equal(getHappyWanInputError(edit), '');
  assert.match(getHappyWanInputError(buildAIVideoPayload(form, { videos: [] })), /一个参考视频/);

  const extend = buildAIVideoPayload({ ...form, mode: 'extend' }, { videos });
  assert.equal(extend.duration, 5);
  assert.equal(extend.aspect_ratio, 'adaptive');
  assert.equal(extend.reference_task_type, 'extend');

  const tooLong = buildAIVideoPayload({ ...form, mode: 'reference-to-video' }, { videos: [videos[0], { url: 'https://example.com/b.mp4', duration: 44 }] });
  assert.match(getHappyWanInputError(tooLong), /总时长/);
});

test('restores HappyWan audio and adaptive ratio from provider input', () => {
  const draft = getAIVideoRemakeDraft({
    model: 'happywan/video',
    raw: { input: { audio: false, aspect_ratio: 'adaptive', resolution: '1080P', duration: 10 } },
  });

  assert.equal(draft.form.generateAudio, false);
  assert.equal(draft.form.aspectRatio, 'adaptive');
  assert.equal(draft.form.resolution, '1080p');
});

test('restores a HappyWan edit with no prompt without copying display text', () => {
  const draft = getAIVideoRemakeDraft({
    model: 'happywan',
    prompt: 'AI 视频任务',
    raw: {
      input_json: {
        duration: -1, audio: false, output_format: 'mov', return_last_frame: true,
        reference_task_type: 'edit', reference_video_urls: ['https://example.com/input.mp4'],
      },
      pricing_snapshot: { input_video_seconds: '2.01' },
    },
  });
  assert.equal(draft.form.mode, 'edit');
  assert.equal(draft.form.prompt, '');
  assert.equal(draft.references.videos[0].duration, 2.01);
  assert.equal(buildAIVideoPayload(draft.form, draft.references).output_format, 'mov');
});
