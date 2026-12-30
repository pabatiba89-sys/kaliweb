const root = document.querySelector("#k-support");
const locale = root.dataset.locale,
  zh = locale.startsWith("zh");
const dialog = root.querySelector("dialog"),
  tabs = [...dialog.querySelectorAll("nav button")],
  panels = dialog.querySelectorAll("section");
const form = dialog.querySelector("form"),
  question = form.querySelector("textarea"),
  submit = form.querySelector("button");
const thread = dialog.querySelector(".ks-thread"),
  intro = dialog.querySelector(".ks-intro");
let current;
function switchTab(index) {
  tabs.forEach((tab, i) => {
    tab.setAttribute("aria-pressed", String(index === i));
    panels[i].hidden = i !== index;
  });
  dialog.scrollTop = 0;
}
tabs.forEach((tab, i) => (tab.onclick = () => switchTab(i)));
const launcher = root.querySelector(".ks-open");
launcher.onclick = () => {
  dialog.show();
  launcher.hidden = true;
  launcher.setAttribute("aria-expanded", "true");
};
function minimize() {
  dialog.close();
  launcher.hidden = false;
  launcher.setAttribute("aria-expanded", "false");
  launcher.focus({ preventScroll: true });
}
dialog.querySelector(".ks-min").onclick = minimize;
dialog.onkeydown = (event) => {
  if (event.key === "Escape" && !event.isComposing) {
    event.preventDefault();
    event.stopPropagation();
    minimize();
  }
};
dialog.querySelector(".ks-close").onclick = () => {
  minimize();
  switchTab(0);
  current?.abort();
  current = null;
  form.reset();
  submit.disabled = false;
  thread.replaceChildren();
  intro.hidden = false;
};
function bubble(text, byUser = false) {
  const line = document.createElement("p");
  if (byUser) line.className = "ks-user";
  line.textContent = text;
  thread.append(line);
  thread.scrollTop = thread.scrollHeight;
  return line;
}
function action(title, url) {
  if (!url?.startsWith("/") || url.startsWith("//")) return;
  const a = document.createElement("a");
  a.textContent = title + " ↗";
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener";
  thread.append(a);
  thread.scrollTop = thread.scrollHeight;
}
const routes = [
  [
    "先想一件最近客户常问你的事。打开采访，把你平时怎么回答的说出来，喀理会接着问，帮你整理成口播稿。",
    "开始采访",
    "/app/zh-cn/#interview",
  ],
  [
    "打开视频制作，把文案粘贴到口播正文里。选好数字人和声音，先试听，再决定是否提交制作。",
    "打开视频制作",
    "/app/" + locale + "/video/",
  ],
  [
    "先在制作记录里打开失败的任务，看失败原因。暂时不要重复提交。如果看不懂提示，可以把提示文字发给我。",
    "查看排查步骤",
    "/" + locale + "/help-failed-video/",
  ],
];
function guide(i) {
  const [text, label, url] = routes[i];
  bubble(text);
  action(label, url);
}
async function ask(q, index) {
  if (!q || current) return;
  intro.hidden = true;
  bubble(q, true);
  question.value = "";
  if (locale === "zh-cn") {
    if (index !== undefined) return guide(index);
    if (/失败|报错/.test(q) && /视频|制作|成片/.test(q)) return guide(2);
    if (/已有文案|有文案|有稿子/.test(q)) return guide(1);
    if (
      /^(我)?(不知道怎么用|不会用|怎么用|怎么开始|第一次用|不知道拍什么|新手)(啊|呀|呢|喀理|这个|系统|[？?！!。\s])*$/u.test(
        q,
      )
    )
      return guide(0);
  }
  const pending = bubble(zh ? "正在查教程…" : "Checking the guides…");
  const controller = new AbortController();
  current = controller;
  submit.disabled = true;
  const timer = setTimeout(() => controller.abort(), 18000);
  try {
    const response = await fetch("/api/help/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "omit",
      body: JSON.stringify({
        question: q,
        locale,
        page: document.title.slice(0, 100),
      }),
      signal: controller.signal,
    });
    const data = await response.json();
    if (controller !== current) return;
    pending.textContent =
      data.answer ||
      (data.source
        ? zh
          ? "暂时无法回答，可以先看这篇教程。"
          : "Try this guide while AI is unavailable."
        : zh
          ? "暂时没找到对应的教程。可以告诉我你点了哪个按钮，或通过微信和邮箱联系我们。"
          : "No match. Tell me which button you clicked or use Contact.");
    if (data.source) action(data.source.title, data.source.url);
  } catch {
    if (current === controller)
      pending.textContent = zh
        ? "暂时连不上助手。可以查看教程，或通过微信和邮箱联系我们。"
        : "Help unavailable. Try Guides or Contact.";
  } finally {
    clearTimeout(timer);
    if (current === controller) {
      current = null;
      submit.disabled = false;
      thread.scrollTop = thread.scrollHeight;
    }
  }
}
intro
  .querySelectorAll("button")
  .forEach(
    (button, i) =>
      (button.onclick = () => ask(button.firstChild.textContent.trim(), i)),
  );
form.onsubmit = (e) => {
  e.preventDefault();
  return ask(question.value.trim());
};
question.onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    form.requestSubmit();
  }
};
