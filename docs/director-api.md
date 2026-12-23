# AI 导演实验室
中文工作台 /app/zh-cn/director-lab/。默认请求同源 Worker，仅影响导演实验室。前端 VITE_DIRECTOR_API=false 可切回本地模板。
在 kaliweb Worker 配置以下密钥，命令执行后交互输入，不写入代码。

```sh
npx wrangler secret put DASHSCOPE_API_KEY
```

所有登录用户可用，无账号白名单。服务端通过 /api/user/info 验证 Bearer 令牌，缺少令牌或明确失效时返回 401，账号服务异常或缺少有效身份时返回 503 和 profile_unavailable，均不调用百炼。推送 main 由 Workers Builds: kaliweb 自动部署。仅本地运行时用 .dev.vars 配合 Wrangler，Astro 单独启动不运行 Worker。服务端默认 qwen-flash，可通过 DIRECTOR_MODEL 修改。百炼北京 OpenAI 兼容地址 https://dashscope.aliyuncs.com/compatible-mode/v1 。只提交本轮需求和当前方案，不传登录令牌给百炼。
## POST /api/director/chat
一次返回 JSON，非 SSE，前端超时 60 秒，无自动重试。首轮示例

```json
{"request_id":"ee993df6-155e-44a0-b737-3d406156563f","message":"做30秒白茶口播","project":null}
```

成功示例（用量为示意）

```json
{"code":0,"data":{"reply":"建议从泡茶动作开场。","project":{"brief":"白茶口播","type":"数字人","seconds":30,"ratio":"9:16","shots":["倒茶特写","数字人讲解","包装定格"],"notes":[]},"usage":{"input_tokens":300,"output_tokens":200}}}
```

续轮 project 原样传上一轮完整对象，message 仅传新指令。每次返回完整新方案，保留未要求修改的字段。shots 为非空字符串数组，notes 为字符串数组，seconds 为正数。可选 usage.cost_cny 为本轮模型人民币成本数字，缺失显示未知。不要返回密钥或内部提示。
当前校验输入长度，每轮最多输出 1800 Token。仅返回用量，未实现预算硬上限、持久化去重与人民币结算。手动重新发送是新请求。只策划，不执行制作或扣制作积分。失败返回 HTTP 4xx/5xx，不覆盖草稿。
