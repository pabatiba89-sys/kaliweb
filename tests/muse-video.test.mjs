import test from 'node:test';
import assert from 'node:assert/strict';
import {MUSE,museError} from '../src/museVideo.js';
import {buildAIVideoPayload,getAIVideoRemakeDraft} from '../src/aiVideo.js';
const refs={images:[{url:'https://cdn.example/a.jpg'}],videos:[{url:'https://cdn.example/b.mp4'}],audios:[{url:'https://cdn.example/c.mp3'}]};
const build=(mode,prompt='镜头向前')=>buildAIVideoPayload({model:MUSE,mode,duration:10,aspectRatio:'9:16',prompt,firstFrameUrl:refs.images[0].url},refs);
for(const mode of ['text-to-video','image-to-video','reference-to-video','extend'])test(mode,()=>{
 const p=build(mode);
 assert.equal(museError(p,refs),'');
 assert.equal(p.aspect_ratio,undefined);
 assert.equal(p.ratio,'9:16');
 assert.equal(!!p.previous_video,mode==='extend');
 assert.equal(!!p.reference_audios,mode==='reference-to-video');
 assert.equal(p.prompt.includes('@Image1'),['image-to-video','reference-to-video'].includes(mode));
 const draft=getAIVideoRemakeDraft({model:MUSE,input:p});
 assert.deepEqual(buildAIVideoPayload(draft.form,draft.references),p);
});
test('reject unmatched tags and excess media',()=>{
 for(const tag of ['@audio1','@Image2','@Video0'])assert.ok(museError(build('reference-to-video',tag),refs));
 assert.ok(museError({...build('reference-to-video'),reference_images:Array(21).fill('https://example.org')},refs));
});
