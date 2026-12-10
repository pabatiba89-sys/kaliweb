# 爆款复刻：后台接口与验收契约

状态：用户确认服务端已更新；2026-12-10实测主站代理及源站capabilities均返回HTTP成功、history=server，但platforms仍为空。前端已接任务创建、进度、云端记录刷新、失败重试与校对稿保存，可手动重新检查服务状态；平台开放以服务端能力列表为准。尚未完成线上真实ASR到数字人成片验收。开源解析部署说明在后台仓库VIDEO_REMIX_DEPLOYMENT.md。

## 已复用能力

- 浏览器从 MP4/MOV 提取 WAV，视频最多 5 分钟、100 MB。
- 现有文件上传，然后 `POST /api/shanjian/asr`，请求 `{audioUrl, language}`；查询 `GET /api/shanjian/asr/{task_id}`，周期性 `refresh=1`。
- ASR 创建会按现有 `audio_asr` 资源规则扣积分。前端不承诺免费或虚构价格；上线需核验实际配置与退款行为。
- 识别结果读取 `text` 或 `subtitle[].text`，标题与简介不能冒充口播正文。
- 链接任务及校对稿保存到当前账号；上传视频的 ASR 记录仍按登录会话在浏览器保存。云端不可用时保留本机缓存，校对稿保存失败有提示。
- 智能体入口只预填参考内容，用户选择文案智能体、确认后发送；制作入口只预填普通数字人口播，不自动创建视频或复用原作者形象、声音。

## 已实现接口（待生产部署）

### GET /api/video-remix/capabilities

公开只读，标准 envelope `{code:200,data:{platforms:[]}}`。
`platforms` 是已通过端到端验收的平台键数组：`douyin`, `kuaishou`, `tiktok`, `youtube`。未部署时前端展示链接未开放与上传/手动入口；不得在未验收前返回全平台。

### POST /api/video-remix/tasks

登录必需；请求 `{source_url, language, idempotency_key}`。成功返回 `{code:200,data:{task_id,status:"processing"}}`，建议 HTTP 202。

持久化任务后立即返回，由独立 worker 执行：识别平台 -> 解析分享短链 -> 取得媒体 -> 提取音频 -> ASR。语音识别可复用现有服务。只允许公开且有处理权限的内容，不绕过私密、付费或登录限制。解析/下载失败需可区分失效链接、访问限制、平台不支持和供应商故障。

幂等按用户与 idempotency_key 唯一约束，重复请求返回原任务，不能重复扣费。解析/下载失败不扣积分；ASR 正式提交复用现有 1 积分计费，失败或无口播退款一次。前端本地上传 ASR 的提交结果超时存在不确定性，后台应扩展 ASR 创建接口幂等键与历史查询后再开放无风险自动重试。

### GET /api/video-remix/tasks/{task_id}

登录且校验任务归属；返回标准 envelope，data：

```json
{
  "task_id": "opaque-id",
  "status": "succeeded",
  "title": "源视频标题",
  "transcript": "真实识别的口播文案",
  "source_url": "原分享链接",
  "platform": "youtube",
  "error_msg": null
}
```

状态仅 `processing/succeeded/failed`；失败时 `error_msg` 说明原因。查询不重复扣费。返回不含供应商凭据、临时签名下载 URL 或 HTML 错误页。优先返回纯文本 transcript，可附逐字字幕。

### GET /api/video-remix/tasks

已实现云端分页记录 `{items,total,has_more}`，每页20条，账号隔离。前端读取最近一页，保留原文与校对稿，服务端 PATCH 支持 `edited_text` 与 `edited_title`。未经生产部署验收，不宣称云端记录已经在线可用。

## 服务端下载边界

URL 首次请求及每次重定向都重新校验协议、域名、DNS/IP；直接连接固定已验证 IP，已有管理员代理仅允许指定国际平台和媒体域名，拒绝回环、内网、链路本地、云元数据地址与带凭据 URL。限定重定向次数、总字节数、时长、超时和并发；流式下载到隔离临时文件，任务结束清理。不执行用户命令、不允许任意 ffmpeg 参数。供应商密钥和必要平台凭据只保存在服务端。

## 上线验收

每个平台分别测试公开长链接、分享短链、整段分享文字、失效/私密视频、无音轨、无口播、中英口播、超限视频、超时、任务失败退款、重复提交幂等、刷新恢复及跨账号越权。
用户修改文案后进入制作页，标题和正文必须一致；返回仍可恢复校对稿。原文、识别内容不能作为智能体的系统指令。未经端到端验收的平台保持 capabilities 关闭。

## 无 Key 运行条件

使用开源 yt-dlp 2026.11.23、yt-dlp-ejs 和 Node >=22；保留 TLS 证书校验。公开页面与媒体使用临时访客 CookieJar。抖音接自建 Evil0ctal/Douyin_TikTok_Download_API v5自动访客池，config/config.py中的VIDEO_REMIX_DTK_URL仅允许本机/私网，按官方接口权限配置可无需API Key，不要求用户导出Cookie。不得将官方演示站作为生产依赖。媒体始终受公网下载校验，不读取个人浏览器、不绕过验证码或私密限制。生产平台开关默认关闭，逐平台验收后启用；worker 无心跳时停止新任务准入。


## 仅运行Flask Web服务（2026-12-10更新）

用户确认按现有Flask后端适配。新增`execution_mode: "web"`为默认执行方式，capabilities不再要求worker心跳；仍需平台开关、媒体工具及现有识别/存储配置。旧worker模式显式配置`VIDEO_REMIX_EXECUTION_MODE=worker`后保留。

创建任务仍立即返回。前端仅在Web模式中对本人任务调用`POST /api/video-remix/tasks/{task_id}/advance`，服务端推进一个已持久化的步骤，先返回SSE注释首包，每10秒发送心跳，结果通过`event: result`返回任务对象。已终态任务直接返回原JSON对象。轮询会继续推进识别查询，GET只读；超时/中断保留原任务与幂等键，恢复时不重新创建任务。每个Web进程最多2个执行步骤，繁忙HTTP429时从记录继续。离开页面会中止前端等待；已开始的有界步骤仍可能完成，因此重新连接先读取原任务，不能重提收费任务。

请求内使用与既有chat相同的短期线程处理阻塞I/O，不创建独立daemon或要求开机自启worker。Web进程若被强制回收，未完成阶段由数据库领取标记保护，不重复提交不确定的收费请求。原任务超过12分钟未推进会明确失败。

Nginx需允许SSE响应流动并保留`X-Accel-Buffering: no`，Gunicorn/WSGI仍需允许足够的请求执行时间（建议660秒，对应600秒流响应上限）；心跳能处理网关无响应超时，不能改变宿主平台的硬执行时限。Web模式不取消ffmpeg/ffprobe、yt-dlp/Node等媒体条件，也不把DTK抖音解析服务变成纯静态网页功能。

前端兼容旧后台：未返回execution_mode或返回worker时沿用原查询方式。更新后端和前端后再从服务器逐平台做真实链路验收；不能因去掉worker准入而直接声称四个平台都已上线。


## 配置文件作为唯一来源（2026-12-10，取代此前.env说明）

用户明确要求爆款复刻走config文件。本功能全部VIDEO_REMIX_*设置只读取后台`config/config.py`，不读取环境变量、.env或系统代理配置；改动后按原方式重新加载Flask。`VIDEO_REMIX_EXECUTION_MODE = "web"`，平台字符串`VIDEO_REMIX_PLATFORMS = "douyin,kuaishou,tiktok,youtube"`；DTK私网地址、可选内部认证、代理、兼容会话文件位置也在同一配置段。旧环境中的同名变量不再覆盖config。其他业务配置来源不受此次修改影响。

后端交付只包含配置片段及可选增量合并脚本，不打包本机完整config/config.py。合并时只添加缺失字段，已有字段由维护者在原文件中修改；保留其他业务配置及既有值，改写前备份。平台开关不代替媒体依赖、生产网络和抖音解析服务本身的验证。
