import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

test('opening Director Lab starts fresh even with legacy unscoped images',async()=>{
  const bundle=await build({
    stdin:{resolveDir:process.cwd(),contents:`
      import React from 'react';
      import {renderToStaticMarkup} from 'react-dom/server';
      import DirectorLab from './src/DirectorLab.jsx';
      export default (home=false)=> {
        return renderToStaticMarkup(React.createElement(DirectorLab,{home,scope:'demo',authed:true,language:'zh-CN',tools:{}}));
      };
    `},
    platform:'node',bundle:true,format:'cjs',write:false,packages:'external',
    loader:{'.css':'empty'},define:{'import.meta.env':'{}'}
  });
  const {createRequire}=await import('node:module');
  const mod={exports:{}};
  const jobs=[null,'old-session',42].map((conversation,i)=>({conversation,after:0,key:String(i),media:true,mode:'image',title:'old-image'}));
  let read=false;
  const storage={getItem(key){
    if(key==='director:tasks:demo'){read=true;return JSON.stringify(jobs);}
    return null;
  }};
  const run=new Function('module','exports','require','localStorage','window',bundle.outputFiles[0].text);
  run(mod,mod.exports,createRequire(import.meta.url),storage,{location:{hash:''},speechSynthesis:{},SpeechRecognition:class {}});
  const html=mod.exports.default();
  assert.ok(read);
  assert.equal(html.match(/class="kdl-composer"/g)?.length,1);
  assert.ok(html.indexOf('今天想创作什么') < html.indexOf('kdl-composer'));
  assert.ok(html.indexOf('kdl-composer') < html.indexOf('kdl-cards'));
  assert.equal(html.split('class="kdl-cards"')[1].split('</div>')[0].match(/<button/g)?.length,11);
  assert.match(html,/kdl-welcome/);
  assert.match(html,/今天想创作什么/);
  assert.match(html,/文字对话/);
  assert.match(html,/语音采访/);
  assert.doesNotMatch(html,/old-image|图片记录/);
  const home=mod.exports.default(true);
  assert.match(home,/让 AI 帮我写/);
  assert.match(home,/我有现成文案/);
  assert.match(home,/更多创作方式/);
  assert.doesNotMatch(home,/class="kdl-cards"|class="kdl-direct"/);
  assert.equal(home.match(/class="kdl-composer"/g)?.length,1);
});
