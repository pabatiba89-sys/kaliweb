import { useEffect, useState, useRef } from "react";
import { voiceIntent } from "./interview.js";

export function useInterviewVoice({
  initial,
  question,
  blocked,
  onSend,
  onError,
  onDraft,
}) {
  const Recognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  const supported = !!(
    Recognition &&
    window.speechSynthesis &&
    window.SpeechSynthesisUtterance
  );
  const [active, enable] = useState(initial && supported);
  const [status, statusTo] = useState("");
  const [partial, show] = useState("");
  const handlers = useRef();
  handlers.current = { onSend, onError, onDraft };
  useEffect(() => {
    if (!active || blocked) return;
    return runVoiceTurn({
      Recognition,
      question,
      enable,
      statusTo,
      show,
      handlers,
    });
  }, [active, blocked, question]);
  return { supported, active, status, partial, enable };
}

export function runVoiceTurn({
  Recognition,
  question,
  enable,
  statusTo,
  show,
  handlers,
}) {
  let closed = false,
    rec,
    timer,
    started = false,
    sent = false,
    last = "";
  const pause = (reason = "") => {
    if (closed) return;
    enable(false);
    if (reason) handlers.current.onError(reason);
  };
  function visibility() {
    if (document.hidden) {
      if (!sent && last) handlers.current.onDraft(last);
      sent = true;
      pause("页面已隐藏，语音采访已暂停。");
    }
  }
  if (document.hidden) {
    visibility();
    return;
  }
  document.addEventListener("visibilitychange", visibility);
  function listen() {
    if (closed || started || sent || document.hidden) return;
    started = true;
    clearTimeout(timer);
    try {
      rec = new Recognition();
      rec.lang = "zh-CN";
      rec.interimResults = true;
      rec.continuous = false;

      rec.onstart = () => {
        if (!closed) statusTo("正在听，说完自动发送");
      };
      rec.onresult = (e) => {
        if (closed || sent || document.hidden) return;
        last = Array.from(e.results, (x) => x[0].transcript)
          .join("")
          .trim();
        show(last);
        if (!last || !Array.from(e.results, (x) => x.isFinal).every(Boolean))
          return;
        sent = true;
        const action = voiceIntent(last);
        if (action === "pause") {
          pause();
          return;
        }
        handlers.current.onSend(last);
      };
      rec.onerror = (e) => {
        if (closed || sent) return;
        if (last) handlers.current.onDraft(last);
        sent = true;
        pause(
          e.error === "not-allowed"
            ? "麦克风未授权，可以直接打字。"
            : "没有听清，语音已暂停。可以继续打字。",
        );
      };
      rec.onend = () => {
        if (closed || sent) return;
        if (last) handlers.current.onDraft(last);
        pause("语音已暂停，未确认的文字不会自动发送。");
      };
      statusTo("准备接听…");
      rec.start();
    } catch {
      pause("麦克风无法启动，请使用文字。");
    }
  }
  statusTo("采访师正在说话…");
  const speech = new SpeechSynthesisUtterance(question);
  speech.lang = "zh-CN";
  speech.onend = listen;
  speech.onerror = () => pause("朗读不可用，已切换到文字。");
  timer = setTimeout(() => pause("朗读超时，已暂停语音。"), 45000);
  try {
    window.speechSynthesis.speak(speech);
  } catch {
    pause("浏览器无法朗读问题。");
  }
  return () => {
    closed = true;
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", visibility);
    if (!started) window.speechSynthesis.cancel();
    rec?.abort();
    show("");
  };
}
