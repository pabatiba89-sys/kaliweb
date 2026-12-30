import { getAccessToken } from "./api.js";
import { sendDirector } from "./directorLab.js";

const root = document.querySelector("#k-support");
const locale = root.dataset.locale,
  zh = locale.startsWith("zh");
const dialog = root.querySelector("dialog"),
  tabs = [...dialog.querySelectorAll("nav button")],
  panels = dialog.querySelectorAll("section");
const form = dialog.querySelector("form"),
  question = form.querySelector("textarea"),
  submit = form.querySelector("button");
const status = dialog.querySelector("[role=status]"),
  links = dialog.querySelector(".ks-links");
let current;
function switchTab(index) {
  tabs.forEach((tab, i) => {
    tab.setAttribute("aria-pressed", String(index === i));
    panels[i].hidden = i !== index;
  });
  dialog.scrollTop = 0;
}
tabs.forEach((tab, i) => (tab.onclick = () => switchTab(i)));
root.querySelector(".ks-open").onclick = () => {
  switchTab(0);
  dialog.showModal();
};
dialog.querySelector(".ks-close").onclick = () => dialog.close();
dialog.onclose = () => {
  current?.abort();
  current = null;
  form.reset();
  submit.disabled = false;
  status.textContent = "";
  links.replaceChildren();
};
function link(title, url) {
  const a = document.createElement("a");
  a.textContent = title + " ↗";
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener";
  links.append(a);
}
form.onsubmit = async (e) => {
  e.preventDefault();
  const q = question.value.trim();
  if (!q || current) return;
  const controller = new AbortController();
  current = controller;
  submit.disabled = true;
  links.replaceChildren();
  status.textContent = zh ? "正在查找教程…" : "Searching guides…";
  let started = false;
  try {
    const { knowledge, retrieve, helpPrompt } =
      await import("./helpKnowledge.js");
    if (controller.signal.aborted) return;
    const page = document.title.slice(0, 120);
    const rows = retrieve(knowledge(locale), q, page);
    if (!rows.length) {
      status.textContent = zh
        ? "没找到相关教程，未调用 AI。可以换个说法，或点「联系人工」。"
        : "No matching guide. Try rephrasing or contact us. AI was not called.";
      return;
    }
    rows.forEach((r, i) => link("[" + (i + 1) + "] " + r.title, r.url));
    const token = getAccessToken();
    if (!token) {
      status.textContent = zh
        ? "可以先看这些教程。登录后可向 AI 提问。"
        : "Read these guides or sign in to ask AI.";
      link(zh ? "前往工作台登录" : "Sign in", "/app/" + locale + "/");
      return;
    }
    started = true;
    status.textContent = zh
      ? "AI 正在阅读相关教程…"
      : "Reading relevant guides…";
    let answer = "";
    await sendDirector({
      token,
      interview: true,
      instruction: helpPrompt(rows, locale),
      content: JSON.stringify({ page, question: q }),
      signal: controller.signal,
      onSaved() {},
      onText(part) {
        answer += part;
      },
    });
    if (!answer.trim()) throw Error();
    if (!controller.signal.aborted && token === getAccessToken())
      status.textContent = answer.trim();
  } catch (error) {
    if (controller.signal.aborted) return;
    if (error.code === 401) {
      status.textContent = zh ? "请先登录再提问。" : "Please sign in first.";
      link(zh ? "前往工作台登录" : "Sign in", "/app/" + locale + "/");
    } else
      status.textContent = started
        ? zh
          ? "没有收到完整回答。请先查看对话记录，避免重复扣费，也可以点「联系人工」。"
          : "Incomplete answer. Check chat history before retrying or use Contact."
        : zh
          ? "教程暂时加载失败，请查看全部教程或联系人工。"
          : "Guides unavailable. Browse docs or contact us.";
  } finally {
    if (current === controller) {
      current = null;
      submit.disabled = false;
      status.scrollIntoView({ block: "nearest" });
    }
  }
};
