import test from 'node:test';
import assert from 'node:assert/strict';
import {demo,examples,validPlan} from '../src/directorLab.js';
test('five templates and incremental edits',()=>{
  for(const [type,text] of Object.entries(examples)){
    const first=demo(text);
    assert(validPlan(first));
    assert.equal(first.project.type,type);
    const next=demo('改成35秒横屏，第二个镜头换成茶园航拍',first.project);
    assert.equal(next.project.shots[1],'茶园航拍');
    assert.notEqual(first.project.shots[1],'茶园航拍');
    assert.equal(next.project.shots[0],first.project.shots[0]);
    assert.equal(next.project.seconds,35);
    assert.equal(next.project.ratio,'16:9');
  }
});
test('reject incomplete plans',()=>{
  assert(!validPlan({reply:'ok'}));
  const plan=demo('白茶');
  plan.project.shots=[];
  assert(!validPlan(plan));
});

import worker from '../src/worker.js';
test('Bailian route requires a verified login without a user allowlist and isolates credentials', async t => {
  const env={DASHSCOPE_API_KEY:'mock'};
  const call=(headers={})=>worker.fetch(new Request('https://example.org/api/director/chat',{
    method:'POST',headers,body:JSON.stringify({message:'白茶',project:null})
  }),env);
  let calls=0;
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    if(url.endsWith('/api/user/info')){
      const id = {'Bearer login':67,'Bearer other':68}[opts.headers.Authorization];
      return id ? Response.json({code:200,data:{user:{id}}}) : new Response(null,{status:401});
    }
    calls++;
    assert.equal(url,'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions');
    assert.equal(opts.headers.Authorization,'Bearer mock');
    assert.equal(JSON.parse(opts.body).model,'qwen-flash');
    return Response.json({choices:[{message:{content:JSON.stringify(demo('白茶'))}}],usage:{prompt_tokens:99}});
  });
  assert.equal((await call()).status,401);
  assert.equal((await call({Authorization:'Bearer expired'})).status,401);
  assert.equal(calls,0);
  assert.equal((await call({Authorization:'Bearer login'})).status,200);
  const res=await call({Authorization:'Bearer other'});
  assert.equal(calls,2);
  assert.equal(res.status,200);
  assert.equal((await res.json()).data.usage.input_tokens,99);
});

test('director accepts workbench profile shapes but fails closed when verification is unavailable', async t => {
  let profile;
  let calls=0;
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    if(url.endsWith('/api/user/info')){
      assert.equal(opts.headers.Authorization,'Bearer session');
      if(profile instanceof Error)throw profile;
      return Response.json(profile);
    }
    calls++;
    return Response.json({choices:[{message:{content:JSON.stringify(demo('白茶'))}}]});
  });
  const send=()=>worker.fetch(new Request('https://example.org/api/director/chat',{
    method:'POST',headers:{Authorization:'Bearer session'},body:JSON.stringify({message:'白茶',project:null})
  }),{DASHSCOPE_API_KEY:'mock'});
  for(const data of [{id:67},{user_id:68},{user_info:{uid:69}},{userInfo:{userId:'70'}},{data:{user:{id:71}}}]){
    profile={code:200,data};
    assert.equal((await send()).status,200);
  }
  profile={code:401,data:null};
  assert.equal((await send()).status,401);
  for(profile of [new Error('timeout'),{code:500,data:{id:1}},{code:200,data:{}}]){
    const result=await send();
    assert.equal(result.status,503);
    assert.equal((await result.json()).data.reason,'profile_unavailable');
  }
  assert.equal(calls,5);
});
