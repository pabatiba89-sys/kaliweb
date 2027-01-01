import {candidates,readShelf,replaceShelf} from './knowledge.js';
import React, { useEffect, useRef, useState } from "react";
import { getAccessToken } from "./api.js";
import { sendDirector } from "./directorLab.js";
import {
  starts,
  interviewRequest,
  parseInterview,
  videoDraft,
} from "./interview.js";
import { singleQuestion, voiceIntent } from "./interview.js";
import { useInterviewVoice } from "./useInterviewVoice.js";
import { ArrowUp, Mic, ArrowLeft, Pause, NotebookText } from "lucide-react";
import "./interview.css";

const fresh = () => ({
  profile: "",
  turns: [],
  question: Object.values(starts)[0],
  answer: "",
  result: null,
});
export default function Interview({ scope, back, make, voiceStart = false }) {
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
  const [savedKnowledge, markSaved] = useState(null);
  const [busy, wait] = useState("");
  const [error, warn] = useState("");
  const [stored, persist] = useState(false);
  const request = useRef(null),
    feed = useRef(null),
    input = useRef(null),
    profile = useRef(null);
  const question = singleQuestion(d.question);
  const voice = useInterviewVoice({
    initial: voiceStart && !r && !d.answer.trim(),
    question,
    blocked: !!busy || !!r,
    onSend: (answer) => ask(false, answer),
    onDraft: (answer) => edit({ answer }),
    onError: warn,
  });
  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
    if (
      !busy &&
      !voice.active &&
      !r &&
      window.matchMedia("(pointer:fine)").matches
    )
      input.current?.focus({ preventScroll: true });
  }, [d.turns.length, busy, voice.active, r === null, question]);
  useEffect(() => {
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(data));
      persist(true);
    } catch {
      persist(false);
    }
  }, [key, data]);
  useEffect(() => () => request.current?.abort(), []);
  function edit(patch) {
    set((prev) => ({ ...prev, draft: { ...prev.draft, ...patch } }));
  }
  async function ask(finish = false, answer = d.answer) {
    if (request.current) return;
    const intent = voiceIntent(answer);
    if (intent === "pause") {
      voice.enable(false);
      edit({ answer: "" });
      return;
    }
    if (intent === "finish" && d.turns.length) {
      finish = true;
      answer = "";
    }
    if (!answer.trim() && !d.turns.length) {
      voice.enable(false);
      warn("先说一件你亲历的事。");
      return;
    }
    edit({ answer });
    const ctrl = new AbortController();
    request.current = ctrl;
    const timer = setTimeout(() => ctrl.abort(), 120000);
    wait(finish ? "正在整理采访…" : "正在听你讲的故事…");
    warn("");
    try {
      const { turns, instruction, content } = interviewRequest(
        { ...d, question, answer },
        finish,
      );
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
      const next = parseInterview(text, finish, turns);
      if (next.result) voice.enable(false);
      edit({
        turns,
        answer: "",
        question: "还有哪个细节值得补充？",
        ...next,
      });
    } catch (e) {
      voice.enable(false);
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
    <section className={"ki" + (r ? " ki-review" : "")}>
      <header>
        <button aria-label="返回 AI 导演实验室" onClick={back}>
          <ArrowLeft size={18} />
        </button>
        <strong>AI 采访师</strong>
        <button
          disabled={!!busy}
          onClick={() => {
            voice.enable(false);
            profile.current.showModal();
          }}
        >
          <NotebookText size={16} />
          档案 {notes.length}
        </button>
        <button
          disabled={!!busy}
          onClick={() => {
            if (
              window.confirm(
                "清空本机本次采访与稿件？保留个人档案，服务端会话不受影响。",
              )
            ) {
              voice.enable(false);
              set({ notes, draft: { ...fresh(), profile: d.profile } });
              warn("");
            }
          }}
        >
          重新采访
        </button>
      </header>
      <dialog ref={profile} aria-label="个人 IP 档案">
        <header>
          <strong>个人 IP 档案</strong>
          <button onClick={() => profile.current.close()}>完成</button>
        </header>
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
              onClick={() => (
                profile.current.close(),
                edit({
                  answer: [d.answer, n.story, n.lesson]
                    .filter(Boolean)
                    .join("\n"),
                })
              )}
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
      </dialog>
      {!stored && <small>当前无法保存到本机，请及时复制。</small>}
      {!r ? (
        <>
          <div className="ki-feed" ref={feed} role="log" aria-label="采访对话">
            {d.turns.map((turn, i) => (
              <React.Fragment key={i}>
                <div className="ki-them">{turn.question}</div>
                <div className="ki-me">{turn.answer}</div>
              </React.Fragment>
            ))}
            {(!busy || d.answer.trim()) && (
              <div className="ki-them">{question}</div>
            )}
            {!d.turns.length && !busy && !voice.active && (
              <nav aria-label="换个话题">
                {Object.entries(starts).map(([k, q]) => (
                  <button
                    key={k}
                    aria-pressed={question === q}
                    onClick={() => {
                      edit({ question: q });
                      input.current?.focus();
                    }}
                  >
                    {k}
                  </button>
                ))}
              </nav>
            )}
            {busy && d.answer.trim() && <div className="ki-me">{d.answer}</div>}
            {voice.partial && !busy && (
              <div className="ki-me">{voice.partial}</div>
            )}
            {busy && (
              <div className="ki-them" role="status">
                {busy}
              </div>
            )}
          </div>
          <div className="ki-compose">
            {busy ? (
              <button onClick={() => request.current?.abort()}>停止生成</button>
            ) : voice.active ? (
              <button className="primary" onClick={() => voice.enable(false)}>
                <Pause size={15} />
                {voice.status} · 暂停
              </button>
            ) : (
              <>
                <textarea
                  ref={input}
                  aria-label="采访回答"
                  rows="2"
                  placeholder="直接聊聊，想结束时说「出稿」"
                  value={d.answer}
                  onChange={(e) => edit({ answer: e.target.value })}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing &&
                      e.keyCode !== 229
                    ) {
                      e.preventDefault();
                      if (d.answer.trim()) ask();
                    }
                  }}
                />
                <div className="ki-actions">
                  {voice.supported && !d.answer.trim() && (
                    <button
                      onClick={() => {
                        warn("");
                        voice.enable(true);
                      }}
                    >
                      <Mic size={16} />
                      连续语音
                    </button>
                  )}
                  {d.turns.length > 0 && (
                    <button onClick={() => ask(true)}>现在出稿</button>
                  )}
                  <button
                    className="primary"
                    disabled={!d.answer.trim()}
                    onClick={() => ask()}
                    aria-label="发送"
                  >
                    <ArrowUp size={18} />
                    发送
                  </button>
                </div>
              </>
            )}
          </div>
          <small>
            {voice.active
              ? "说「暂停采访」即可停止。语音由浏览器识别，可能使用在线服务。"
              : "聊够细节就会自动出稿。"}{" "}
            发送的个人简介和问答会保存在对话服务中，请隐去隐私。
          </small>
        </>
      ) : (
        <>
          {" "}
          <details>
            <summary>查看采访对话 · {d.turns.length} 轮</summary>
            {d.turns.map((turn, i) => (
              <React.Fragment key={i}>
                <div className="ki-them">{turn.question}</div>
                <div className="ki-me">{turn.answer}</div>
              </React.Fragment>
            ))}
          </details>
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
              <button disabled={!scope||!r.story.trim()||savedKnowledge===r} onClick={()=>{
                try{
                  const items=readShelf(scope);
                  const freshItems=candidates(r,d.turns).filter(i=>!items.some(v=>v.type===i.type&&v.text===i.text));
                  if(freshItems.length) replaceShelf(scope,items,[...freshItems,...items]);
                  markSaved(r);warn("");
                }catch(e){warn(e.message);}
              }}>{savedKnowledge===r?"已在「我的知识」中，返回后核对":"存入我的知识 · 待确认"}</button>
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
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
