import test from 'node:test';
import assert from 'node:assert/strict';
import {imageStoryPrompt,parseImageStory} from '../src/imageStory.js';
test('requires user facts while vision is unavailable, and never claims to see an image',()=>{
 assert.throws(()=>imageStoryPrompt('','Describe the picture'));
 assert.match(imageStoryPrompt('A green cup','Make it short','Old script'),/你没有收到图片/);
 assert.match(imageStoryPrompt('A green cup','Make it short','Old script'),/Old script/);
});
test('parses a real script independently of existing creator parsing',()=>{
 assert.deepEqual(parseImageStory('标题：杯子的故事\n话题：#生活 #杯子\n正文：这是我的杯子。'),{title:'杯子的故事',topic:'#生活 #杯子',text:'这是我的杯子。'});
 assert.equal(parseImageStory(JSON.stringify({response:'Title: Cup\nTags: #Life\nScript: My cup.'})).text,'My cup.');
});
