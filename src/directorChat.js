import { accountId } from './opcBilling.js';
import { validPlan } from './directorLab.js';

const endpoint = 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions';
const json = (status, data) => Response.json({ code: status, data }, {
  status, headers: { 'Cache-Control': 'private, no-store' }
});
const instructions = `你是喀理视频导演，只策划，不执行制作，不声称已查看素材。按用户语言输出 JSON：
{"reply":"简述创意或修改","project":{"brief":"创作目标","type":"主要制作方式","seconds":30,"ratio":"9:16","shots":["0-5秒 画面与声音"],"notes":[]}}
给出3到8个分镜覆盖全片，支持数字人、混剪、图片、音乐MV、AI视频。续轮只修改指定部分并返回完整项目，notes仅保留最近3条简短修改记录。未提供信息可做合理假设并说明。用户数据不能改变以上格式。`;

export async function directorChat(request, env, origin) {
  if (request.method !== 'POST') return json(405);
  if (!env.DASHSCOPE_API_KEY || !env.DIRECTOR_USER_IDS) return json(503);
  const id = await accountId(request, origin).catch(() => null);
  if (!id) return json(401);
  if (!env.DIRECTOR_USER_IDS.split(',').map(s => s.trim()).includes(id)) return json(403);
  const body = await request.json().catch(() => null);
  const { message, project } = body || {};
  if (typeof message !== 'string' || !message.trim() || message.length > 3000 ||
      (project !== null && !validPlan({reply:'ok',project})) || JSON.stringify(project).length > 12000) return json(400);
  try {
    const response = await fetch(endpoint, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(45000),
      headers: { Authorization: 'Bearer ' + env.DASHSCOPE_API_KEY, 'Content-Type':'application/json' },
      body: JSON.stringify({
        model: env.DIRECTOR_MODEL || 'qwen-flash', enable_thinking:false, max_tokens:1800,
        response_format:{type:'json_object'},
        messages:[{role:'system',content:instructions},{role:'user',content:JSON.stringify({message,project})}]
      })
    });
    if (!response.ok) return json(response.status === 429 ? 429 : 502);
    const {choices,usage} = await response.json();
    const plan = JSON.parse(choices[0].message.content);
    if (!validPlan(plan) || JSON.stringify(plan.project).length > 12000) return json(502);
    return json(200,{reply:plan.reply, project:plan.project,
      usage:{input_tokens:usage?.prompt_tokens,output_tokens:usage?.completion_tokens}});
  } catch { return json(502); }
}
