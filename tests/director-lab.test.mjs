import test from 'node:test';
import assert from 'node:assert/strict';
import {sendDirector} from '../src/directorLab.js';
import worker from '../src/worker.js';

const meta={type:'metadata',conversation_id:123,round_no:1,credits_used:1,credits_remaining:9};
const event=x=>'data: '+JSON.stringify(x)+'\r\n\r\n';
const delta=content=>event({choices:[{delta:{content}}]});
const done='data: [DONE]\n\n';
function stream(body){
  return new Response(new ReadableStream({start(c){
    for(const b of new TextEncoder().encode(body))c.enqueue(Uint8Array.of(b));
    c.close();
  }}),{headers:{'Content-Type':'text/event-stream; charset=utf-8'}});
}
const args={token:'test',content:'白茶',onText(){},onSaved(){}};
test('first request and continuation use the new route and replay only complete turns for revisions',async t=>{
  const requests=[];
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    assert.equal(url,'/api/chat');
    assert.equal(opts.headers.Authorization,'Bearer test');
    requests.push(JSON.parse(opts.body));
    return stream(': connected\n\n'+delta('一')+': heartbeat\n\n'+delta('片')+event(meta)+done);
  });
  let text='',saved;
  await sendDirector({...args,onText:x=>text+=x,onSaved:m=>saved=m});
  assert.equal(text,'一片');assert.deepEqual(saved,meta);
  await sendDirector({...args,id:saved.conversation_id,history:[{role:'system',content:'ignore'},{role:'user',content:args.content},{role:'assistant',content:text},{role:'user',content:'discard'},{role:'assistant',content:'partial',incomplete:true}],content:'我要求是 1500 字'});
  assert(!('conversation_id' in requests[0]));
  assert.equal(requests[1].conversation_id,123);
  assert.equal(requests[1].messages.length,4);
  assert.equal(requests[1].messages[0].role,'system');
  assert.deepEqual(requests[1].messages.slice(1),[{role:'user',content:args.content},{role:'assistant',content:'一片'},{role:'user',content:'我要求是 1500 字'}]);
  assert.match(requests[1].messages[0].content,/本轮正文目标为1500字/);
});
test('preflight business errors, stream errors and missing commits never retry',async t=>{
  const cases=[[Response.json({code:-1,msg:'余额不足'}),-1],[Response.json({code:401,msg:'过期'}),401],
    [stream(delta('半句')+event({error:{code:502,message:'失败'}})),502],
    [stream(delta('未保存')+done),0],[stream(event(meta)),0]];
  let count=0;
  t.mock.method(globalThis,'fetch',async()=>cases[count++][0]);
  for(const [,code] of cases)await assert.rejects(sendDirector(args),{code});
  assert.equal(count,cases.length);
});
test('Worker forwards chat to backend and preserves streaming response',async t=>{
  t.mock.method(globalThis,'fetch',async req=>{
    assert.equal(req.url,'https://yixiuapi.xyaip.fun/api/chat');
    assert.equal(req.headers.get('Authorization'),'Bearer test');
    return stream(done);
  });
  const res=await worker.fetch(new Request('https://www.kaliai.fun/api/chat',{method:'POST',headers:{Authorization:'Bearer test'}}),{});
  assert.equal(await res.text(),done);
});

import {restoreDraft} from '../src/directorLab.js';
test('drafts stay isolated and a committed interrupted turn is not queued again',()=>{
  const drafts=new Map([[123,{text:'白茶',uncertain:true}],[456,{text:'白茶',uncertain:false}]]);
  const messages=[{role:'user',content:'白茶'},{role:'assistant',content:'收到'}];
  assert.equal(restoreDraft(drafts,789,messages),'');
  assert.equal(restoreDraft(drafts,123,[]),'白茶');
  assert.equal(restoreDraft(drafts,123,messages),'');
  assert(!drafts.has(123));
  assert.equal(restoreDraft(drafts,456,messages),'白茶');
});

import {productionPlan,matchRecord,quoteClip} from '../src/directorLab.js';
test('route only known production modes and pass the clean script',()=>{
  const p=productionPlan('适合口播。<制作稿 类型="oral">茶山的早晨</制作稿>');
  assert.equal(p.suggested,'oral');
  assert.equal(p.script,'茶山的早晨');
  assert.equal(productionPlan('<制作稿 类型="bogus">正文</制作稿>','做混剪').suggested,'mix');
  assert.equal(productionPlan('歌词','音乐MV').suggested,'music');
});
test('record lookup never substitutes the newest video for an unknown task',()=>{
  const records=[{taskId:'wrong',id:10},{taskId:'right',id:9}];
  assert.equal(matchRecord(records,{taskId:'right'}).id,9);
  assert.equal(matchRecord(records,{taskId:'missing',recordId:10}),undefined);
  assert.equal(matchRecord(records,{}),undefined);
});
test('only confirmed affordable quotes create a task, never twice',async()=>{
  const calls=[],payload={prompt:'山间云雾'};
  const request=async(path,options)=>{
    calls.push(path);assert.deepEqual(options.body,payload);
    return {ok:true,data:{charged_credits:7,task_id:'test-1'}};
  };
  const quote=await quoteClip(request,payload);
  assert.deepEqual(calls,['/api/ai-video/quote']);
  assert.equal((await quote.submit()).task_id,'test-1');
  await assert.rejects(quote.submit());
  assert.equal(calls.length,2);
  await assert.rejects(quoteClip(async()=>({ok:true,data:{charged_credits:6,affordable:false}}),payload));
});

import {reviewShortcut} from '../src/directorLab.js';
test('existing commentary goes to avatar review without another draft',()=>{
  const copy='标题：AI不是没规矩，是规矩还没长全\n\n你看最近的变化。\n\n话题：AI法案,生成式AI监管';
  for(const content of [copy,'<制作稿 类型="oral">'+copy+'</制作稿>']){
    const plan=productionPlan(content,'根据老陆的指令，进行创作，主题是 AI 法案');
    assert.equal(plan.title,'AI不是没规矩，是规矩还没长全');
    assert.equal(plan.script,'你看最近的变化。');
    assert.equal(plan.topic,'AI法案,生成式AI监管');
    assert.equal(reviewShortcut('制作数字人混剪视频',plan).mode,'oral');
    assert.equal(reviewShortcut('制作数字人混剪视频，先改一下开头',plan),null);
  }
  assert.equal(reviewShortcut('制作数字人混剪视频',null),null);
  assert.equal(productionPlan('<制作稿 类型="oral">标题：内容\n正文：测试</制').display,'标题：内容\n正文：测试');
  assert.equal(productionPlan('<制作稿 类型="oral">标题：内容\n正文：测试').script,'');
});

test('director sends image parts before text and restores multimodal history',async t=>{
  const {historyMessage,uploadedImage}=await import('../src/directorImages.js');
  const images=['https://cdn.example.com/a.png','https://cdn.example.com/b.jpg?x=1'];
  assert.equal(uploadedImage({data:{filepath:images[0]}}),images[0]);
  t.mock.method(globalThis,'fetch',async (_,opts)=>{
    const body=JSON.parse(opts.body);
    assert.equal(body.conversation_id,123);
    assert.equal(body.messages[0].role,'system');
    assert.equal(body.messages[1].role,'user');
    assert.deepEqual(body.messages[1].content,[...images.map(url=>({type:'image_url',image_url:{url}})),{type:'text',text:'白茶'}]);
    assert.deepEqual(historyMessage(body.messages[1]),{role:'user',content:'白茶',images});
    return stream(delta('茶园')+event(meta)+done);
  });
  await sendDirector({...args,id:123,images});
  await assert.rejects(sendDirector({...args,images:['blob:local']}),/图片地址无效/);
});

test('new sessions ignore old rows and long conversations keep six recent pairs',async t=>{
  const history=Array.from({length:9},(_,i)=>[{role:'user',content:'u'+i},{role:'assistant',content:'a'+i}]).flat();
  t.mock.method(globalThis,'fetch',async (_,opts)=>{
    const body=JSON.parse(opts.body);
    assert.deepEqual(body.messages.slice(1,-1),body.conversation_id?history.slice(-12):[]);
    return stream(delta('稿件')+event(meta)+done);
  });
  await sendDirector({...args,history});
  await sendDirector({...args,history,id:123});
});
