import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {productionPlan} from '../src/directorLab.js';
const code=buildSync({stdin:{contents:"export * from './src/DirectorReply.jsx'; export {default as Reply} from './src/DirectorReply.jsx'; export {createElement} from 'react'; export {renderToStaticMarkup} from 'react-dom/server';",resolveDir:process.cwd()},platform:'node',bundle:true,write:false,format:'cjs'}).outputFiles[0].text;
import {createRequire} from 'node:module';
const mod={};
new Function('module','require',code)(mod,createRequire(import.meta.url));
const {Reply,parseReply,toggle,createElement,renderToStaticMarkup}=mod.exports;
test('legacy tea options and asset picker only active in latest question',()=>{
  const text='□ 工艺极简\n□ 陈化潜力\n**茶园实拍素材**';
  const render=active=>renderToStaticMarkup(createElement(Reply,{text,active,note:''}));
  assert.match(render(true),/<strong>茶园实拍素材<\/strong>/);
  assert.match(render(true),/从素材库选空镜/);
  assert.equal(render(true).match(/aria-pressed/g).length,2);
  assert.doesNotMatch(render(false),/<button/);
  assert.equal(productionPlan(text).script,'');
  assert.equal(productionPlan('<制作稿>未完成').script,'');
});
test('single replaces, multiple toggles',()=>{
  const [a,b]=parseReply('【单选】时长：15秒|30秒\n【多选】卖点：工艺|产地');
  assert.deepEqual(toggle(['15秒'],'30秒',a.multi),['30秒']);
  assert.deepEqual(toggle(['工艺'],'产地',b.multi),b.options);
  assert.deepEqual(toggle(b.options,'产地',b.multi),['工艺']);
});
