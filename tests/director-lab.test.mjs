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
test('first request and continuation use the new route and never replay history',async t=>{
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
  await sendDirector({...args,id:saved.conversation_id,content:'改短'});
  assert(!('conversation_id' in requests[0]));
  assert.equal(requests[1].conversation_id,123);
  assert.equal(requests[1].messages.length,2);
  assert.equal(requests[1].messages[0].role,'system');
  assert.equal(requests[1].messages[1].content,'改短');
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
