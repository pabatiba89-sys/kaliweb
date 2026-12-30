# AI 导演实验室
登录后使用 POST /api/chat，Worker 按普通 API 代理转发。百炼密钥、模型、数据库和扣费由业务后台管理。原文案助手继续独立运行。

每轮发送 messages，第一条 system 定义导演角色，中间附当前会话最近最多六轮完整文本问答（合计不超过 32000 个 UTF-16 单元），最后一条 user 是本轮需求。首轮省略 conversation_id，后续使用 metadata.conversation_id。GET /api/chat/conversations 分页查询，GET /api/chat/conversations/{id} 恢复对话。

先检查响应类型。JSON 业务错误仅 401 触发重新登录。SSE 逐段显示 delta.content，metadata 确认保存并展示实际积分，[DONE] 完成。连接中断不自动重试，先核对历史。每轮成功扣 1 分，发送至少需要 2 分。
