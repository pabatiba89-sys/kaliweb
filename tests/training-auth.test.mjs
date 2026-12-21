import test from 'node:test';
import assert from 'node:assert/strict';
import {trainingAuthText} from '../src/trainingAuth.js';
test('new authorization uses the localized brand',()=>{
 for(const locale of ['zh-CN','zh-TW','zh']) assert.equal(trainingAuthText(locale),'喀理');
 for(const locale of ['en','fr','ja']) assert.equal(trainingAuthText(locale),'kali');
});
test('existing authorization takes precedence over interface language',()=>{
 assert.equal(trainingAuthText('en',{auth_text:'喀理',authText:'other'}),'喀理');
 assert.equal(trainingAuthText('zh-CN',{auth_text:'kali'}),'kali');
 assert.equal(trainingAuthText('zh-TW',{authText:'原授权'}),'原授权');
 assert.equal(trainingAuthText('en',{auth_text:' '}),'kali');
});
