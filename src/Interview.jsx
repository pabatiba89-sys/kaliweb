import React, { useEffect, useRef, useState } from "react";
import { getAccessToken } from "./api.js";
import { sendDirector } from "./directorLab.js";
import {
  starts,
  interviewRequest,
  parseInterview,
  videoDraft,
} from "./interview.js";
import "./interview.css";

const fresh = () => ({
  profile: "",
  turns: [],
  question: Object.values(starts)[0],
  answer: "",
  result: null,
});
export default function Interview({ scope, back, make }) {
  const key = scope ? "kali:interview:1:" + scope : null;
  const [data, set] = useState(() => {
    try {
      const saved = key && JSON.parse(localStorage.getItem(key));
      if (saved?.draft && Array.isArray(saved.notes)) return saved;
    } catch {}
    return { draft: fresh(), notes: [] };
  });
  const { draft: d, notes } = data;
  const r = d.result;
  const [busy, wait] = useState("");
  const [error, warn] = useState("");
  const [stored, persist] = useState(false);
  const [listening, listen] = useState(false);
  const mic = useRef(null),
    request = useRef(null);
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  useEffect(() => {
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(data));
      persist(true);
    } catch {
      persist(false);
    }
  }, [key, data]);
  useEffect(
    () => () => {
      request.current?.abort();
      const rec = mic.current;
      mic.current = null;
      rec?.abort();
    },
    [],
  );
  function edit(patch) {
    set((prev) => ({ ...prev, draft: { ...prev.draft, ...patch } }));
  }
  function dictate() {
    if (mic.current) {
      mic.current.stop();
      return;
    }
    warn("");
    try {
      const rec = new Speech();
      rec.lang = "zh-CN";
      rec.onresult = (e) => {
        if (mic.current === rec)
          edit({ answer: d.answer + e.results[0][0].transcript });
      };
      rec.onerror = () => {
        if (mic.current === rec)
          warn("未能识别语音，请检查麦克风权限或改用文字。");
      };
      rec.onend = () => {
        if (mic.current === rec) {
          mic.current = null;
          listen(false);
        }
      };
      rec.start();
      mic.current = rec;
      listen(true);
    } catch {
      warn("无法启动麦克风，请使用文字输入。");
    }
  }
  async function ask(finish) {
    if (request.current) return;
    const ctrl = new AbortController();
    request.current = ctrl;
    const timer = setTimeout(() => ctrl.abort(), 120000);
    wait(finish ? "正在整理采访…" : "正在想下一个问题…");
    warn("");
    try {
      const { turns, instruction, content } = interviewRequest(d, finish);
      let text = "";
      await sendDirector({
        interview: true,
        token: getAccessToken(),
        instruction,
        content,
        signal: ctrl.signal,
        onText: (part) => (text += part),
        onSaved: () => {},
      });
      edit({
        turns,
        answer: "",
        question: "还有哪个细节值得补充？",
        ...parseInterview(text, finish, turns),
      });
    } catch (e) {
      warn(ctrl.signal.aborted ? "采访已停止，回答已保留。" : e.message);
    } finally {
      clearTimeout(timer);
      request.current = null;
      wait("");
    }
  }
  function changeScript(i, field, value) {
    edit({
      result: {
        ...r,
        scripts: r.scripts.map((s, j) =>
          j === i ? { ...s, [field]: value } : s,
        ),
      },
    });
  }
  const confirmed =
    r && notes.some((n) => n.story === r.story && n.lesson === r.lesson);
  return (
    <section className="ki">
      <header>
        <button onClick={back}>← AI 导演实验室</button>
        <span>
          {stored ? "草稿已存于本机" : "当前无法持久保存，请及时复制"}
        </span>
      </header>
      <h2>AI 采访师</h2>
      <p>聊一件亲历的小事，留下你的判断和经验。</p>
      <fieldset disabled={!!busy || listening}>
        <details>
          <summary>个人 IP 档案 · 已确认 {notes.length} 条经验</summary>
          <label>
            你的身份、受众和说话习惯
            <textarea
              placeholder="例如，我做了十年设备采购，喜欢给工厂老板讲真实案例。"
              value={d.profile}
              onChange={(e) => edit({ profile: e.target.value })}
            />
          </label>
          {notes.map((n, i) => (
            <article key={i}>
              <strong>{n.story}</strong>
              <p>{n.lesson}</p>
              <button
                disabled={!!r}
                onClick={() =>
                  edit({
                    answer: [d.answer, n.story, n.lesson]
                      .filter(Boolean)
                      .join("\n"),
                  })
                }
              >
                加入本次回答
              </button>
              <button
                onClick={() => {
                  if (window.confirm("移除这条本机经验？"))
                    set({ ...data, notes: notes.filter((_, j) => i !== j) });
                }}
              >
                移除
              </button>
            </article>
          ))}
        </details>
        {!!d.turns.length && (
          <details open={!r}>
            <summary>采访记录 · {d.turns.length} 轮</summary>
            {d.turns.map((t, i) => (
              <div key={i}>
                <strong>{t.question}</strong>
                <p>{t.answer}</p>
              </div>
            ))}
          </details>
        )}
        {!r ? (
          <article>
            {!d.turns.length && (
              <nav>
                {Object.entries(starts).map(([k, q]) => (
                  <button
                    key={k}
                    aria-pressed={q === d.question}
                    onClick={() => edit({ question: q })}
                  >
                    {k}
                  </button>
                ))}
              </nav>
            )}
            <h3>{d.question}</h3>
            <textarea
              aria-label="采访回答"
              rows="5"
              value={d.answer}
              onChange={(e) => edit({ answer: e.target.value })}
              placeholder="从当时发生了什么说起，像跟朋友聊天一样。"
            />
            <small>
              每次发送会将档案和本次问答交给导演对话服务并形成会话记录。请先隐去客户隐私。
            </small>
            <nav>
              {Speech && <button onClick={dictate}>语音输入</button>}
              <button
                className="primary"
                disabled={!d.answer.trim()}
                onClick={() => ask(false)}
              >
                继续追问
              </button>
              <button
                disabled={!d.turns.length && !d.answer.trim()}
                onClick={() => ask(true)}
              >
                整理成三篇稿
              </button>
            </nav>
            <small>
              {Speech
                ? "语音由浏览器识别，可能使用在线服务。"
                : "当前浏览器不支持语音识别，可用系统听写。"}
            </small>
          </article>
        ) : (
          <>
            <article>
              <h3>核对你的经历和判断</h3>
              {["story", "lesson"].map((k) => (
                <label key={k}>
                  {k === "story" ? "真实经历" : "经验与适用条件"}
                  <textarea
                    rows="3"
                    value={r[k]}
                    onChange={(e) =>
                      edit({ result: { ...r, [k]: e.target.value } })
                    }
                  />
                </label>
              ))}
              <button
                disabled={confirmed || !r.story.trim() || !key}
                onClick={() =>
                  set({
                    ...data,
                    notes: [{ story: r.story, lesson: r.lesson }, ...notes],
                  })
                }
              >
                {confirmed ? "已加入档案" : "确认并加入本机档案"}
              </button>
              <button
                onClick={() =>
                  edit({
                    result: null,
                    question: "还有哪个细节需要补充或纠正？",
                  })
                }
              >
                补充采访
              </button>
              <p>档案修改不会自动改写下方稿件。制作前请核对原话与事实。</p>
            </article>
            {r.scripts.map((s, i) => (
              <article key={i}>
                <h3>选题 {i + 1}</h3>
                <label>
                  标题
                  <input
                    value={s.title}
                    maxLength={80}
                    onChange={(e) => changeScript(i, "title", e.target.value)}
                  />
                </label>
                <label>
                  口播正文
                  <textarea
                    rows="6"
                    value={s.script}
                    onChange={(e) => changeScript(i, "script", e.target.value)}
                  />
                </label>
                <label>
                  话题
                  <input
                    value={s.topic}
                    onChange={(e) => changeScript(i, "topic", e.target.value)}
                  />
                </label>
                <button
                  className="primary"
                  onClick={() => {
                    try {
                      make(videoDraft(s));
                    } catch (e) {
                      warn(e.message);
                    }
                  }}
                >
                  去数字人口播制作 →
                </button>
              </article>
            ))}
          </>
        )}
        <button
          onClick={() => {
            if (
              window.confirm(
                "清空本机本次采访与稿件？保留个人档案，服务端会话不受影响。",
              )
            ) {
              set({ notes, draft: { ...fresh(), profile: d.profile } });
              warn("");
            }
          }}
        >
          重新采访
        </button>
      </fieldset>
      {listening && <button onClick={dictate}>正在听，请说话 · 停止</button>}
      {busy && (
        <button onClick={() => request.current?.abort()}>{busy} 取消</button>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
