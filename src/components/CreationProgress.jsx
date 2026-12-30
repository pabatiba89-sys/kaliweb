import React, { useEffect, useState } from "react";
import {
  Bot,
  ScanFace,
  Mic,
  SlidersHorizontal,
  Clapperboard,
  Send,
  Check,
  ChevronDown,
  RefreshCw,
} from "lucide-react";
import "./creationProgress.css";
const steps = [
  ["创建智能体", "告诉 AI 你的行业、受众和表达习惯", Bot],
  ["制作数字人形象", "上传本人出镜视频或照片，创建数字人", ScanFace],
  ["训练声音", "录制或上传一段本人说话的音频", Mic],
  ["配置流程", "选择默认智能体，设置视频制作流程", SlidersHorizontal],
  ["创作视频", "跟 AI 聊出一篇稿子，再生成数字人视频", Clapperboard],
  ["发布视频", "在发布中心选择成片和发布账号", Send],
];
const labels = {
  training: "训练中",
  making: "制作中",
  unknown: "待核实",
  failed: "需处理",
  loading: "读取中",
};
export default function CreationProgress({
  load,
  open,
  authed,
  scope,
  revision,
  toolbarRef,
  expanded,
}) {
  const [manual, setFold] = useState(null);
  const [tick, refresh] = useState(0);
  const [state, setState] = useState([]);
  useEffect(() => {
    let live = true;
    if (!authed) {
      setState([]);
      return;
    }
    setState(Array(6).fill("loading"));
    load(scope, (offset, ...values) => {
      if (live) setState((old) => old.map((v, i) => values[i - offset] ?? v));
    });
    return () => {
      live = false;
    };
  }, [authed, scope, revision, tick, load]);
  const processing = state.includes("training") || state.includes("making");
  useEffect(() => {
    if (!processing || !authed || state.includes("loading")) return;
    const timer = setInterval(() => {
      if (!document.hidden) refresh((n) => n + 1);
    }, 60000);
    return () => clearInterval(timer);
  }, [processing, authed, state]);
  const done = state.filter((v) => v === "done").length;
  const current = steps.findIndex((_, i) => state[i] !== "done");
  const loading = authed && (!state.length || state.includes("loading"));
  const fold = manual ?? (!expanded && (loading || done === steps.length));
  useEffect(() => setFold(null), [expanded]);
  const text =
    state[current] === "training"
      ? "训练完成后自动更新，可先准备其他步骤"
      : state[current] === "making"
        ? "成片生成后，可前往发布中心"
        : state[current] === "failed"
          ? "点击需处理的步骤，检查失败原因"
          : loading
            ? "正在核对账号进度"
            : current === -1
              ? "已走完全部流程，可以继续创作"
              : state[current] === "unknown"
                ? "部分记录未能确认，可刷新或直接进入"
                : steps[current][1];
  return (
    <section className="creation-path" aria-label="数字人视频创作进度">
      <div className="cp-heading">
        <button
          className="cp-toggle"
          aria-expanded={!fold}
          onClick={() => setFold(!fold)}
        >
          <span
            className="cp-ring"
            aria-hidden="true"
            style={{ "--portion": done * 60 + "deg" }}
          >
            {done === 6 && <Check size={13} />}
          </span>
          <strong>创作流程</strong>
          {authed && (
            <span className="cp-count" aria-live="polite">
              {loading ? "…" : done + "/6"}
            </span>
          )}
          <ChevronDown
            size={14}
            style={{ transform: fold ? "" : "rotate(180deg)" }}
          />
        </button>
        <div ref={toolbarRef} className="cp-slot" />
      </div>
      {!fold && (
        <div className="cp-details">
          <ol>
            {steps.map(([title, hint, Icon], i) => {
              const value = state[i],
                ready = value === "done",
                next = !loading && i === current;
              return (
                <li
                  key={title}
                  className={ready ? "cp-done" : next ? "cp-next" : ""}
                >
                  <button
                    title={hint}
                    aria-current={next ? "step" : undefined}
                    onClick={() => open(i, ready)}
                  >
                    <span className="cp-icon">
                      {ready ? <Check size={17} /> : <Icon size={17} />}
                    </span>
                    <span>
                      <strong>{title}</strong>
                      {ready ? (
                        <span className="cp-sr">已完成</span>
                      ) : (
                        labels[value] && <small>{labels[value]}</small>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="cp-note">
            <span>{current === -1 ? "可选择任一步骤重新制作" : text}</span>
            {authed && (
              <button
                disabled={loading}
                aria-label="刷新进度"
                title="依据账号资源、本机流程设置和最近 50 条数字人视频记录刷新"
                onClick={() => refresh((n) => n + 1)}
              >
                <RefreshCw size={14} />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
