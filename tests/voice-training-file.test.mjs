import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareVoiceFile } from '../src/voiceTrainingFile.js';

test('voice uploads preserve audio files and reject unsupported video containers', async () => {
  const audio = new File(['audio'], 'sample.m4a', {type: 'audio/mp4'});
  assert.equal((await prepareVoiceFile(audio)).file, audio);
  await assert.rejects(prepareVoiceFile(new File(['video'], 'clip.avi', {type:'video/x-msvideo'})), /MP4/);
});

test('MP4 and MOV yield WAV only, with decoded duration. Missing tracks fail closed', async t => {
  const original = {document:globalThis.document, OfflineAudioContext:globalThis.OfflineAudioContext};
  t.after(() => Object.assign(globalThis, original));
  globalThis.document = {createElement: () => ({
    videoWidth: 640, duration: 60, removeAttribute(){}, load(){},
    set src(value){ queueMicrotask(() => this.onloadedmetadata()); },
  })};
  globalThis.OfflineAudioContext = class {
    async decodeAudioData(bytes) {
      if (!bytes.byteLength) throw new Error();
      return {duration:30, numberOfChannels:1, sampleRate:8000, length:240000, getChannelData:()=>new Float32Array(240000)};
    }
  };
  for(const name of ['sample.MP4','sample.mov']) {
    const {file,duration} = await prepareVoiceFile(new File(['video'],name));
    assert.equal(file.name,'sample.wav');
    assert.equal(file.type,'audio/wav');
    assert.equal(await file.slice(0,4).text(),'RIFF');
    assert.equal(duration,30);
  }
  await assert.rejects(prepareVoiceFile(new File([], 'silent.mp4')), /音轨/);
});
