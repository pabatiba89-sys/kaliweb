import test from "node:test";
import assert from "node:assert/strict";
import {
  interviewRequest,
  parseInterview,
  videoDraft,
} from "../src/interview.js";
const d = {
  profile: "讲师",
  turns: [],
  answer: " 今天停课了 ",
  question: "发生什么了？",
};
test("include pending answer once, never submit empty interviews", () => {
  const { turns, content } = interviewRequest(d, true);
  assert.equal(JSON.parse(content).turns[0].answer, "今天停课了");
  assert.deepEqual(
    interviewRequest({ ...d, turns, answer: "" }, true).turns,
    turns,
  );
  assert.throws(() => interviewRequest({ ...d, answer: "" }, true));
});
test("reject repeated questions, incomplete results and duplicate drafts", () => {
  assert.throws(() => parseInterview(JSON.stringify(d), false, [d]));
  assert.throws(() => parseInterview('{"story":', true, []));
  const result = {
    story: "事实",
    lesson: "经验",
    scripts: ["甲", "乙", "丙"].map((script) => ({
      script,
      title: "标题",
      topic: "#课",
    })),
  };
  assert.deepEqual(
    parseInterview(JSON.stringify(result), true, []).result,
    result,
  );
  result.scripts[1] = result.scripts[0];
  assert.throws(() => parseInterview(JSON.stringify(result), true, []));
});
test("only body goes to speaker", () => {
  const draft = videoDraft({ script: " 讲课 ", title: "标题", topic: "#话题" });
  assert.equal(draft.script, "讲课");
  assert.equal(draft.content, "讲课");
  assert.equal(draft.topic, "#话题");
  assert.equal(draft.productionType, "oral");
});
import { singleQuestion, voiceIntent } from "../src/interview.js";
test("one follow-up at a time, including restored draft", () => {
  const q = "没关系。今天你在忙什么？后来呢？";
  assert.equal(singleQuestion(q), "没关系。今天你在忙什么？");
  assert.equal(
    parseInterview(JSON.stringify({ question: q }), false, [d]).question,
    singleQuestion(q),
  );
  assert.throws(() =>
    parseInterview(
      JSON.stringify({ question: d.question + "再想想？" }),
      false,
      [d],
    ),
  );
});
test("voice controls only apply to standalone replies", () => {
  assert.equal(voiceIntent("暂停采访。"), "pause");
  assert.equal(voiceIntent("好了，出稿！"), "finish");
  assert.equal(voiceIntent("客户说我们出稿比较快"), "reply");
});
test("auto-draft when ready, ask for context if too little evidence", () => {
  const result = {
    story: "经历",
    lesson: "经验",
    scripts: ["甲", "乙", "丙"].map((script) => ({
      script,
      title: "标题",
      topic: "#主题",
    })),
  };
  assert.deepEqual(parseInterview(JSON.stringify(result), false, [d]), {
    result,
  });
  assert.equal(
    parseInterview('{"question":"今天忙了什么？"}', true, [d]).question,
    "今天忙了什么？",
  );
});

import { runVoiceTurn } from "../src/useInterviewVoice.js";
test("voice takes turns, sends final text once, pauses on hide and preserves unfinished speech", () => {
  const events = new EventTarget(),
    replies = [],
    drafts = [],
    errors = [];
  let speech,
    rec,
    active = true;
  globalThis.document = events;
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  globalThis.window = {
    speechSynthesis: { speak: (s) => (speech = s), cancel() {} },
  };
  const start = () =>
    runVoiceTurn({
      question: "说说今天？",
      Recognition: class {
        start() {
          rec = this;
        }
        abort() {
          this.aborted = true;
        }
      },
      enable: (v) => (active = v),
      statusTo() {},
      show() {},
      handlers: {
        current: {
          onSend: (v) => replies.push(v),
          onDraft: (v) => drafts.push(v),
          onError: (v) => errors.push(v),
        },
      },
    });
  const say = (text, isFinal) =>
    rec.onresult({ results: [{ 0: { transcript: text }, isFinal }] });
  let clean = start();
  try {
    assert.equal(speech.text, "说说今天？");
    assert.equal(rec, undefined);
    speech.onend();
    say("今天", false);
    assert.equal(replies.length, 0);
    say("今天开会", true);
    say("今天开会", true);
    rec.onend();
    assert.deepEqual(replies, ["今天开会"]);
    clean();
    assert.ok(rec.aborted);
    clean = start();
    speech.onend();
    say("没说完", false);
    events.hidden = true;
    events.dispatchEvent(new Event("visibilitychange"));
    assert.equal(active, false);
    assert.deepEqual(drafts, ["没说完"]);
    clean();
    events.hidden = false;
    clean = start();
    speech.onend();
    rec.onerror({ error: "not-allowed" });
    assert.match(errors.at(-1), /未授权/);
    clean();
    clean = start();
    speech.onend();
    say("暂停采访", true);
    assert.equal(replies.length, 1);
  } finally {
    clean();
    delete globalThis.document;
    delete globalThis.window;
    delete globalThis.SpeechSynthesisUtterance;
  }
});
