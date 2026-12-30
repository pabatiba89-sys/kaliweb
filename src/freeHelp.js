import { knowledge, retrieve, helpPrompt } from "./helpKnowledge.js";
export async function freeHelp(request, env, locales) {
  const reply = (value, status = 200) =>
    Response.json(value, { status, headers: { "cache-control": "no-store" } });
  if (request.method !== "POST") return reply({}, 405);
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    Number(request.headers.get("content-length")) > 6000
  )
    return reply({}, 400);
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return reply({}, 403);
  const { question, locale, page } =
    (await request.json().catch(() => null)) || {};
  if (
    !locales.has(locale) ||
    typeof question !== "string" ||
    !question.trim() ||
    question.length > 600
  )
    return reply({}, 400);
  const rows = retrieve(
    knowledge(locale),
    question,
    typeof page === "string" ? page.slice(0, 100) : "",
  ).slice(0, 2);
  if (!rows.length) return reply({});
  const source = { title: rows[0].title, url: rows[0].url };
  try {
    const { success } = await env.HELP_LIMIT.limit({
      key: request.headers.get("cf-connecting-ip") || "unknown",
    });
    if (!success) return reply({ source }, 429);
    const result = await env.AI.run("@cf/qwen/qwen3.8-27b", {
      messages: [
        { role: "system", content: helpPrompt(rows, locale) },
        { role: "user", content: question },
      ],
      max_tokens: 600,
    });
    const text = result.choices?.[0]?.message?.content || result.response;
    if (typeof text === "string" && text.trim())
      return reply({
        answer: text
          .replace(/<think>[\s\S]*?<\/think>/g, "")
          .replace(/\[\d+\]/g, "")
          .trim(),
        source,
      });
  } catch {}
  return reply({ source }, 503);
}
