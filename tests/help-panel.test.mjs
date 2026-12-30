import test from "node:test";
import assert from "node:assert/strict";
import { knowledge, retrieve, helpPrompt } from "../src/helpKnowledge.js";
const rows = knowledge("zh-cn");
for (const [question, route] of Object.entries({
  怎么克隆声音: "voice-cloning",
  如何创建数字人: "digital-humans",
  视频制作失败: "help-failed-video",
  怎么发布视频: "publishing",
  连接中断: "studio=today",
  不知道拍什么: "#interview",
})) {
  test(question, () => {
    const matches = retrieve(rows, question);
    assert.ok(matches[0].url.includes(route), matches[0].url);
    assert.ok(helpPrompt(matches, "zh-cn").includes(matches[0].text));
    assert.ok(helpPrompt(matches, "zh-cn").length < 16000);
  });
}
test("unsupported requests have no sources", () =>
  assert.deepEqual(retrieve(rows, "xyzw98765"), []));

import worker from '../src/worker.js';
test('guest help only uses dedicated AI, never proxies to billing even on failure',async t=>{
 const proxy=t.mock.method(globalThis,'fetch',async()=>{throw Error('unexpected proxy')});
 const env={HELP_LIMIT:{limit:async()=>({success:true})},AI:{run:async(model,params)=>{
 assert.match(params.messages[0].content,/声音/);
 return {choices:[{message:{content:'测试答案'}}]};
 }}};
 const ask=()=>worker.fetch(new Request('https://www.kaliai.fun/api/help/ask',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({question:'怎么克隆声音',locale:'zh-cn'})}),env);
 assert.equal((await (await ask()).json()).answer,'测试答案');
 env.AI.run=async()=>{throw Error('offline')};
 assert.equal((await ask()).status,503);
 env.HELP_LIMIT.limit=async()=>({success:false});
 assert.equal((await ask()).status,429);
 assert.equal(proxy.mock.callCount(),0);
});
