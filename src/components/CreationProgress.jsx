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
}) {
  const [fold, setFold] = useState(false);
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
  const loading = state.includes("loading");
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
        <button aria-expanded={!fold} onClick={() => setFold(!fold)}>
          <strong>数字人创作流程</strong>
          <ChevronDown
            size={15}
            style={{ transform: fold ? "" : "rotate(180deg)" }}
          />
        </button>
        <span className="cp-hint">{text}</span>
        {authed && (
          <>
            <span className="cp-count" aria-live="polite">
              {loading ? "…" : done} / 6 已完成
            </span>
            <button
              disabled={loading}
              aria-label="刷新进度"
              title="刷新进度"
              onClick={() => refresh((n) => n + 1)}
            >
              <RefreshCw size={15} />
            </button>
          </>
        )}
      </div>
      {!fold && (
        <>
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
                      <small>
                        {ready
                          ? "已完成"
                          : labels[value] ||
                            (next ? "从这里开始" : "第 " + (i + 1) + " 步")}
                      </small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="cp-note">
            {authed
              ? "按账号可用资源、本机设置和最近 50 条数字人视频记录显示。"
              : "登录后查看自己的进度。"}
            已有素材可直接跳到创作。
          </div>
        </>
      )}
    </section>
  );
}
