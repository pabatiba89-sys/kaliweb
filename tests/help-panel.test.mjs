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
