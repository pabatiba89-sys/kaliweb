import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildSync} from 'esbuild';
import {mediaRequest} from '../src/directorMedia.js';
import {latestPhotos} from '../src/directorImages.js';
const images=['https://example.com/1.jpg','https://example.com/2.jpg'];
test('reuse latest user photos across revisions without mixing conversations',()=>{
  assert.deepEqual(latestPhotos([{role:'user',images:['https://example.com/old.jpg']},{role:'user',images},{role:'assistant',images:images.slice(1)},{role:'user',images:[]}]),images);
  assert.deepEqual(latestPhotos([]),[]);
  assert.throws(()=>mediaRequest('image','test',null,'blob:test'));
});
test('music presets keep distinct API contracts',()=>{
  for(const mode of ['lyrics','prompt','instrumental']){
    const [path,body]=mediaRequest('music','sample',mode);
    assert.equal(path,'/api/music/generate');
    assert.equal(body.customMode,mode!=='prompt');
    if(body.customMode){assert.ok(body.style);assert.equal(body.instrumental,mode==='instrumental');}
  }
});
const require=createRequire(import.meta.url);
const code=buildSync({entryPoints:['src/DirectorMedia.jsx'],bundle:true,platform:'node',write:false,external:['react','./api.js']}).outputFiles[0].text;
function setup(){
  const calls=[],jobs=[],state=[],mod={};let i;
  const hooks={...require('react'),useState:value=>{const k=i++;if(!(k in state))state[k]=value;return [state[k],v=>state[k]=v];},useRef:current=>hooks.useState({current})[0]};
  const apiFetch=async (...args)=>{calls.push(args);return {ok:true,status:200,data:{taskId:'123'}};};
  new Function('module','require',code)(mod,k=>k==='react'?hooks:k==='./api.js'?{apiFetch}:require(k));
  function render(mode,job){
    i=0;
    const props={mode,images,song:'lyrics',script:'sample',tools:{mediaResult:(_,r)=>r.data},created:x=>jobs.push(x),update:x=>jobs.push(x),setWorking(){}};
    const tree=job?mod.exports.MediaJob({...props,job}):mod.exports.MakeMedia(props);
    const buttons=[];
    function visit(x){if(Array.isArray(x))x.forEach(visit);else if(x?.props){if(x.type==='button')buttons.push(x.props);visit(x.props.children);}}
    visit(tree);return buttons;
  }
  return {calls,jobs,render};
}
test('explicit action uses selected image once without reupload',async()=>{
  const {calls,jobs,render}=setup();
  render('image')[1].onClick();
  const submit=render('image').find(p=>p.children==='同意协议并生成图片');
  assert.equal(calls.length,0);
  await Promise.all([submit.onClick(),submit.onClick()]);
  assert.equal(calls.length,1);
  assert.equal(calls[0][0],'/api/image-generation/create');
  assert.equal(calls[0][1].body.sourceImageUrl,images[1]);
  assert.equal(jobs[0].taskId,'123');
});
test('music submit and manual media refresh',async()=>{
  const ctx=setup();
  await ctx.render('music').find(p=>p.children==='生成音乐').onClick();
  assert.equal(ctx.calls[0][0],'/api/music/generate');
  for(const mode of ['image','music']){
    const {calls,render,jobs}=setup();
    const refresh=render(mode,{mode,taskId:'123'}).find(p=>p.children==='刷新进度');
    assert.equal(calls.length,0);
    await Promise.all([refresh.onClick(),refresh.onClick()]);
    assert.equal(calls.length,1);
    assert.equal(calls[0][0],mode==='image'?'/api/image-generation/images/123':'/api/music/tasks/123');
    assert.equal(jobs[0].taskId,'123');
  }
});
