import test from 'node:test';
import assert from 'node:assert/strict';
import { parseVideoShare, remixTranscript, remixVideoDraft } from '../src/videoRemix.js';
test('extracts a single supported share URL without accepting lookalike hosts', () => {
 for (const [text, platform] of [['分享 https://v.douyin.com/abc/。','douyin'],['https://v.kuaishou.com/abc','kuaishou'],['https://vm.tiktok.com/test/','tiktok'],['https://youtu.be/abc?t=2','youtube'],['https://www.youtube.com/shorts/abc','youtube']]) assert.equal(parseVideoShare(text).platform, platform);
 for (const text of ['https://douyin.com.evil.test/x','https://localhost/a','https://evil.test@douyin.com/a','https://douyin.com:8443/a','file:///tmp/video.mp4','https://youtu.be/a https://youtu.be/b','no video']) assert.throws(() => parseVideoShare(text));
});
test('uses actual transcripts or recognized words, never titles or descriptions', () => {
 assert.equal(remixTranscript({ title:'A catchy title', description:'A description' }), '');
 assert.equal(remixTranscript({ text:'spoken words', subtitle:[] }), 'spoken words');
 assert.equal(remixTranscript({ subtitle:[{ text:'你' },null,{ text:'好' }] }), '你好');
 assert.equal(remixTranscript({ text:'<!doctype html><body>error</body>' }), '');
});
test('hands reviewed text to normal avatar creation without provider identities or automatic submission', () => {
 const draft = remixVideoDraft(' 我的观点。正文 ', '新标题');
 assert.equal(draft.productionType,'oral'); assert.equal(draft.script,'我的观点。正文');
 assert.equal(draft.content,draft.script); assert.equal(draft.title,'新标题');
 for (const field of ['virtualmanId','speakerId','autoGenerate','autoSubmit','id']) assert.equal(draft[field],undefined);
 assert.throws(() => remixVideoDraft('')); assert.throws(() => remixVideoDraft('a'.repeat(3601)));
});
