# 出海业务独立站 - MEMORY

## 项目概况

- 项目名：出海业务独立站
- 创建日期：2026-07-08
- 目标：学习既有 yixiu 小程序逻辑、页面和功能，后续规划海外市场网页版独立站。
- 目标语言：中文、英文、日语、韩语、德语、俄语等。

## 工作约束

- 每次干活前先读取 `AGENTS.md` 和 `MEMORY.md`。
- 新增可复用、可验证的项目经验时主动回写本文件。
- 凭据只记位置不记值；代码能查到的内容不复制进本文件。

## 已知事实

- 2026-12-09：创作助手按结果类型交接制作。常规文案进入视频制作，单人、多人、双人、古诗提示词完整回填 Seedance，歌曲回填歌名、风格和带段落标记的歌词，图片创作助手回填图片制作的自定义指令。

- 2026-12-09：创作助手共用输入框使用 Enter 发送、Shift + Enter 换行。中文等输入法的组合输入期间，回车仍用于确认候选词。

- 2026-12-09：Seedance 工作台通用英文兜底曾覆盖部分已选界面语言。新增 Seedance 词条集中维护于 scripts/seedance-localization.mjs，写入 24 个工作台语言包后应实测站内切换语言、阿语 RTL 及提示词助手动态内容。

- 2026-12-09：Seedance 的 AI 提示词助手可选择已启用的「视频创作」指令集，沿用真实指令集 ID 和原始需求。线上已核对「双人对话」「古诗成片」；单人镜头和多人场景可用内置提示词生成。此规则取代 2026-09-12 的固定入口约定，回填继续保留视频表单。

- 2026-12-09：数字人资产库分页按接口分别处理。我的形象、我的声音按页码和总数续取，公共形象按 sid 续取。公共声音后台一次返回全量，页面本地分批展示。搜索未命中当前批次时仍可继续加载。

- 2026-12-09：视频制作和真人视频包装的话题与补充素材选填，取消普通及 Pro 制作至少一个素材的旧规则。AI 生成水印默认开启，提交布尔值 `watermarkShow`，闪剪包装参数使用 `processRules.watermarkShow`，草稿回填保留关闭状态。

- 2026-12-07：文案、图片、音乐和音乐视频按生成次数计费，每次依次为 2、3、15、2 积分，其他计费规则沿用。

- 2026-12-04：普通数字人口播和混剪制作的素材区在「选择素材 / 上传文件」上方提供默认关闭的「随机选择」。从团队素材库随机挑选约 3 分钟、单个小于 60 秒且有时长的视频，合计不超过 5 分钟；关闭仅移除该次随机选入的素材，保留手动素材。

- 2026-11-26：音乐制作页音轨动画持续循环，遵循系统减少动态效果设置；创作方式首位常驻「AI 写歌词」。剩余次数按可用积分除以 10 向下取整，生成成功后重新读取余额。

- 2026-11-26：AI 写歌词回填、历史重试及生成请求默认保留歌词原文中的段落标记和演唱提示（如 `[Intro]`、`[Final Chorus]`、`(Whispered)`）。只在用户点击「清除提示内容」时清理，覆盖 2026-09-10/11 的自动清理要求。

- 2026-11-26：用户要求音乐制作首页更有音乐感并简化操作。新建默认一句话直接生成，创作模式和对应选项常驻展开，输入框下方显示风格模板、自定义风格、推荐风格；歌词预填和历史重试恢复原模式及对应选项。

- 2026-11-26：音乐制作使用单栏创作区和可搜索的分类风格库，模板、情绪、速度、主奏乐器及自由补充组合为生成指令。描述模式把风格附到 prompt，歌词、纯音乐和自建音色模式写入 style，前端不传模型参数。

- 2026-11-20：老板 IP 文档增加客户判断、真实业务内容、AI 与团队分工及起步练习；双人对话创建教程使用新写的通用公开大纲，自建文案助手与 AI 视频页固定“双人对话”提示词入口需分开说明，不能把分类选择或 A/B 文案写成自动双人视频能力。

- 2026-11-17：真人视频包装的字幕校对不设前端源视频 100 MB 上限，本地视频与在线成片一致。100 MB 是独立视频提取工具的页面规则，不应放在共用音频提取逻辑中。

- 2026-11-17：真人视频包装支持在提交前从原视频提取音频、按当前视频语种识别字幕并逐字校对。点击原地改字、补字或清空删字，回车或移开焦点保存。删字时移除对应字幕项并保留其他时间戳，全部删除时需明确选择自动字幕后才可提交。单字替换保留原时间，补字在该字原时间范围内均分并拆成逐字记录；换源清空字幕，跳过则由后台自动识别。真人视频包装始终提交 `processRules.resourcePreprocessMethod=sliceMerge`，校对后的逐字数组通过 `subtitle` 提交。封面、模板、背景音乐和补充素材流程不变。

- 2026-11-16：视频提取音频是独立工作台工具，首版从本机 MP4/MOV 提取音轨并导出可试听的 WAV；浏览器本地处理，不上传、不扣积分。单文件限 5 分钟、100 MB，音轨解码能力取决于浏览器。

- 2026-11-07：视频制作页的资源弹窗须各自提供独立刷新；只获取当前资源类别，素材按当前来源刷新，保留表单、已选项与模板比例，失败保留原列表并在弹窗内提示。此要求覆盖普通/Pro 制作、智能包装及共用配置选择器。

- 2026-11-03：用户同意先补“新手上路：做出第一条视频”，按普通数字人口播路线串联已有文档，展示入口、练习稿、资源配置、素材与封面校验、提交和成片检查，再按需发布；不把训练个人资产、MCP 或发布工具设为制作前置，也不为制作教程实际提交付费任务或公开发布。

- 2026-11-02：用户要求流量变现为详细图文教程，并新增独立 MCP 接入与 Skill 使用模块，覆盖 Codex 和 WorkBuddy。变现示例须标明假设，不将客户台账、收款和成交效果写成喀理功能；MCP 教程以公开工具和账号权限为界，不把网页文案生成、上传或自动发布写成 MCP 已支持，截图只用占位凭据。Skill 的凭据说明需兼容客户端实际使用的请求头或环境变量，不能统一要求更改环境变量。

- 2026-11-01：IP 打造文档要求说人话、内容丰富，以真实身份、经历、故事、观点和愿景为基础，提供可填写资料表、贯穿写法示例、选题口播与两周起步练习；假设示例须标明，不写成真实客户案例，练习周期不承诺涨粉或收入。

- 2026-10-30：自动发布文档按本机工具准备、同名账号关联、选择成片、立即或定时发布及平台结果核对来讲解，配真实未登录入口截图；不可把任务保存或本机调起写成平台已发布，也不可将所有平台描述成均支持定时。

- 2026-10-30：剪辑模板文档按视频模板与封面模板分开展示，使用实际页面截图及模板库自带演示；展示页用于浏览预览，正式选用在对应制作页完成。视频选择器支持 9:16/16:9；当前封面卡片可返回 3:4，不能继续将全部封面写死为 9:16，实际比例以卡片与制作页为准。

- 2026-10-30：声音克隆文档以口语化录音建议和喀理真实操作截图讲解；录音与上传均按现行 30–120 秒规则，普通话只是录制建议，粤语及其他语种按页面选择，不将数字人授权视频流程混入声音克隆的声纹授权流程。

- 2026-10-30：用户授权自行制作喀理数字人文档示例素材；原创 AI 拍摄场景图、正面选图示例及字幕拍摄指引需明确标为教学示范，不作为实际数字人口播成片或可提交训练的实拍视频展示。

- 2026-10-30：数字人制作文档重点为形象拍摄与素材准备，支持视频 1:1 复刻及图片数字人；“图片和视频换一下”经用户澄清为换用喀理自己的示例素材，不是调整介绍顺序。公开示例媒体需取得用户提供或确认的来源，不能将第三方演示或图标当作喀理实拍成品。

- 2026-10-30：用户要求文档附上微信与邮箱联系方式；微信以用户提供名片中左侧“个人微信”二维码为准，不能误用右侧小程序码，邮箱沿用站点统一联系邮箱。

- 2026-10-30：用户要求智能体制作页直接展示可参考的指令集大纲，文案口语化，并配合其提供的创建入口与表单截图讲操作；获准公开的是通用大纲与操作截图，原始参考指令仍保密。

- 2026-10-30：用户明确“智能体制作”当前能力为指令集配置，目的是服务个人 IP，梳理人设、真实经历、故事与愿景；相关文档先整理公开大纲，用户提供的参考指令集不得公开或作为可下载模板，不得宣传为模型训练或自主执行能力。

- 2026-10-29：用户要求新增文档中心，按“智能体制作、数字人制作、声音克隆、剪辑模板、自动发布、IP 打造、流量变现”七个模块组织。文档为公开多语言阅读入口，各模块可独立分享；首版复用已核实说明，IP 与变现内容不得虚构收益案例或承诺。

- 2026-09-28：热点跟踪的“媒体热点”来源选择区默认折叠为首行 10 个来源，通过“展开全部 / 收起来源”切换；收起时必须保留当前选中来源可见，不改变榜单布局和数据接口。
- 2026-09-23：热点跟踪严格分两套数据：左侧“热点聚合”使用糖果指数 `GET /api/hotlist/list`，并展示其 `hotScore`；右侧“媒体热点”使用 `POST /api/hotlist/search` 的 `REALTIME` 模式，按新闻/媒体来源动态分组。右侧直接删除索比光伏、储能中国网、能源界、国家能源局和电视猫来源，并将抖音、法广、YouTube、CNN 按该顺序固定置顶；不得用搜索接口替换糖果指数。
- 2026-09-21：Asset Studio 图生数字人统一使用 `imageUrl` 提交已生成图片或本地上传图片，不再提交 `generatedImageId`；图片列表的通用标识可能是任务 ID，不能假定为生成图片记录的整数 ID。此规则取代 2026-07-09 关于必须传生成图片 ID 的旧约定。
- 2026-09-16：“创建智能包装”、“形象播报 Pro”和“素材成片 Pro”与普通数字人/混剪模式统一支持 `useBackgroundMusic/useCover` 开关；关闭后必须隐藏对应配置、跳过封面校验与上传、清空旧媒体字段，并将关闭规则同时写入顶层和闪剪参数。只读后台的五条相关创建路径需按 `docs/video-creator-optional-media-contract.md` 统一适配，否则最终成片仍可能强制配乐或封面。
- 2026-09-15：数字人口播和真人口播的“选择已配置”入口必须稳定显示，不能由预设列表是否已加载或是否为空决定；`/api/team-video-preset/list` 在团队手机号缺失时也要发起请求，手机号仅作为可选筛选参数，无配置时由选择弹窗展示空状态。
- 2026-09-15：代理分佣的用户可见界面暂时关闭：账户菜单不展示代理中心，登录框不展示邀请码手填入口，也不展示邀请绑定提示；推广链接的静默归因、代理页代码和后台数据均保留。统一通过 `VITE_AFFILIATE_UI_ENABLED=true` 恢复可见界面。
- 2026-09-14：Asset Studio 的个人形象视频和声音训练素材时长统一为 30–120 秒（含边界）；文件选择、录音结束和提交前都需校验，无法读取时长时拒绝提交，授权视频规则不随此需求改变。只读后台训练接口当前仅接收媒体 URL、没有时长字段或 30–120 秒校验，因此网页端可落实交互限制，但服务端强校验仍需后台补充媒体时长探测或可信元数据校验。
- 2026-09-14：Asset Studio“我的声音”编辑需支持 `0.2-2.0`、步进 `0.1` 的语速调整，卡片和编辑值统一保留一位小数；保存继续走 `/api/ai-voice/update` 并提交 `speed/voice_speed/voiceSpeed`。只读后台当前仍校验 `0.5-2`，需按 `docs/voice-asset-speed-backend-contract.md` 将声音资产训练与更新下限同步为 `0.2`；文字转语音的独立语速范围不随本需求改变。
- 2026-09-13：音乐生成任务失败时，列表和详情必须优先展示接口返回的 `error_msg`；同时兼容 camelCase、`error_message`、`fail_reason` 及 `related` 内的同类字段，详情在后端未返回原因时也要显示明确兜底信息。
- 2026-09-13：Asset Studio 的图生数字人形象图网格除 AI 生成记录外，必须固定提供本地图片上传卡片；支持 jpg/jpeg/png/webp，本地图片先走现有文件上传取得 `imageUrl`，再复用 `/api/aihuman/image/train` 提交，不能伪造 `generatedImageId`，重复提交应复用本次已上传的 URL。
- 2026-09-12：AI Video Lab 的“AI 提示词助手”必须直接进入公开已启用的“双人对话”指令集，生成请求使用该指令集真实 ID 和用户原始需求；成功结果同时提供“复制”和“去制作”，失败结果用同一轮原始需求“重试”，“去制作”将完整结果回填提示词输入框并保留原模型、参数和参考素材。参考图片除 URL 与本地上传外，还可从 AI 图片生成记录中分页选择，重复图片不得再次加入。
- 2026-09-11：视频包装模板选择弹窗必须按 9:16 与 16:9 分栏筛选，且每次打开默认 9:16；比例筛选属于共用资源弹窗能力，需同时覆盖数字人口播、混剪、真人口播和团队包装预设入口，翻页追加后也不能混入另一比例。
- 2026-09-11：音乐视频制作弹窗需同时填写歌曲名称（最多 80 字符）和作者（最多 50 字符），前端提交 `title + author`；歌词输入区应显式提供“清除提示内容”，最终生成请求仍自动使用清理后歌词。
- 2026-09-11：音乐详情和音乐视频查询都返回“任务详情对象 + `items`”；响应解析必须优先保留含 `task_id/status/related/video_url`等标识的详情对象，不能因为存在空 `items: []` 就把整个响应取成空对象，否则会丢失视频地址和多首成品。
- 2026-09-10：音乐详情页的每个成品歌曲版本都应常驻显示对应的音乐视频位置；点击制作时必须填写最多 50 字符的作者姓名并作为 `author` 提交。歌词模式不再提供 `[Verse]`/`[Chorus]` 等提示标记，预填、重试和最终生成请求均需清理中英文段落提示词。
- 2026-09-07：团队包装预设中的声音标识必须选择并保存声音资产的 `speakerId`，不能使用训练记录的 `voiceId`；旧预设回显需同时兼容两种标识，并在匹配资产后转换为 `speakerId` 再用于视频制作。
- 2026-08-31：文案生成记录的产品单位是“话题会话”，不是单条消息；一个话题在记录列表只显示一次并标注轮数，打开后恢复该话题下全部问答轮次。首次请求向 `/api/chat/stream` 显式传 `topic`，继续生成传 `conversation_id`；列表优先使用后端 `topic + round_count`，详情优先使用按 `round_no` 组织的 `rounds`，不再用消息总数推算轮数。记录只按当前登录用户隔离。
- 2026-08-27：Asset Studio 的视频数字人、图生数字人和声音克隆提交共用阶段式进度反馈；文件上传使用真实上传百分比，其余按“准备素材 -> 提交任务 -> 同步资产”节点推进，整个提交按钮作为高可见度进度条并随阶段变色。带上传进度的请求不再使用固定总时长中断，而是在连续 5 分钟没有任何传输活动时才判定超时。
- 2026-08-26：数字人训练的两个提交接口 `/api/aihuman/train` 和 `/api/aihuman/image/train` 都必须无条件携带 `ath_text: "kali"`；字段名按后端契约保留为 `ath_text`，不改成 `auth_text`。
- 2026-08-13：喀理（Kali）当前官方媒体账号为 TikTok `https://www.tiktok.com/@kaliai.fun`、Facebook `https://www.facebook.com/profile.php?id=61591606214859`、Instagram `https://www.instagram.com/kaliai2026/`、YouTube `https://www.youtube.com/channel/UCALWkDaVTLVy1rq6doyAPuw`、X `https://x.com/pabatiba`；官网及对外资料中的官方媒体链接以此列表为准。
- 2026-08-13：喀理网站统一联系邮箱为 `pabatiba89@gmail.com`，适用于产品、商务、隐私、退款及法律通知等联系场景；旧的 `feedback@xyaip.fun` 和 `privacy@xyaip.fun` 不再对外展示。
- 2026-08-13：视频制作列表接口 `/api/video/production/list` 已在每条记录的 `creator_user` 中返回制作者公开信息；视频卡片应优先展示 `creator_user.nickname`，缺失时再兼容其他姓名字段，并支持按制作者名称搜索。
- 2026-07-08：当前工作区初始为空，`~/.codex/templates/` 不存在；已创建最小可用 `AGENTS.md` 和 `MEMORY.md`。
- 2026-07-08：yixiu 小程序源码位于 `/Users/yuerocky/Desktop/yixiu`，技术栈为 JavaScript、WXML、Less、TDesign MiniProgram；API 基地址为 `https://yixiuapi.xyaip.fun`。
- 2026-07-08：已学习 yixiu 小程序并沉淀调研笔记到 `docs/yixiu-miniapp-study.md`。核心业务是“热点捕捉 -> AI 创作 -> 数字人/声音/音乐/图片资产 -> 视频生产 -> 发布/管理 -> 套餐付费”的 AI 内容生产工作台。
- 2026-07-08：海外独立站不应照搬小程序 Tab 架构；建议拆成公开官网层和登录后工作台层，并从一开始支持中文、英文、日语、韩语、德语、俄语等国际化。
- 2026-07-08：已创建 React + Vite 自适应 Web 原型；入口为 `src/main.jsx`，样式为 `src/styles.css`，复用 yixiu 小程序静态资产到 `public/yixiu-assets/`。页面采用左侧 Web 工作台导航、主内容区、右侧套餐/热点面板，移动端折叠导航并避免横向溢出。
- 2026-07-08：已新增 API 接入层 `src/api.js`、页面接口配置 `src/pageConfig.js`、Vite 代理 `vite.config.js`。开发环境通过 `/api` 和 `/login` 代理到 `https://yixiuapi.xyaip.fun`；私有接口读取 localStorage 中的 `access_token`/`token`/`accessToken`，无 token 时在页面显示登录状态，不伪装成功。
- 2026-07-08：海外站登录使用邮箱密码接口 `POST /api/user/email_login`，兼容路径为 `/api/user/login/email`。参数为 `email`、`password`、可选 `nickname`、`autoCreate/auto_create`；返回 `data.token`、`data.user`、`data.user_plan` 后写入 localStorage，不做短信、邮箱验证码或二次验证。
- 2026-07-08：页面面向用户时不要展示技术提示文案，例如 API token、localStorage、短信/验证码/二次验证说明、接口路径等。资源列表默认每页 20 条，滚动到底加载更多；图片、视频、音频应按媒体类型展示，成功/处理中/失败/锁定状态用不同颜色区分。
- 2026-07-08：热点跟踪页视觉按参考图延续浅薄荷榜单风格，业务以 yixiu 小程序 `/pages/hotTracking/index` 为准：热点聚合使用 `/api/hotlist/list` 并规范成 boards，媒体热点使用 `/api/hotlist/search` 按来源分组；分类、来源、话题点击进入脚本流均参考小程序逻辑，默认 20 条并滚动加载更多。
- 2026-07-08：AI 助手页视觉参考小程序创作助手卡片页，业务以 yixiu 小程序 `/pages/message/index` 为准：使用 `/api/instruction_sets` 获取指令集，按文案/音乐/图片/视频类型归一化；创建、编辑、选择助手分别映射到指令集编辑种子、`video_chat_agent_context` 和热点脚本流合并。
- 2026-07-08：AI 助手已补齐 Web 内部链路：创建/编辑指令集走 `/api/instruction_sets/create`、`/api/instruction_sets/edit`，编辑接口缺失时兼容 `/api/instruction_sets/update`；选择助手进入文案生成页，使用 `/api/chat/stream` 并携带 `instruction_set_id`、历史 messages 和热点脚本流。
- 2026-07-09：从热点或 AI 助手跳转到文案生成页时，只预填输入框并提示用户确认，不自动调用生成接口；发送必须由用户手动点击。
- 2026-07-09：视频页状态统一显示为失败、成功、制作中、发布完成、草稿五类；状态字段需兼容 `status/statusText/task_status/production_status/publish_status/draft_status/is_draft` 等接口返回。
- 2026-07-09：Materials 页按 yixiu 小程序 `pages/materialManagement/index` 迁移为专用 9 宫格素材库；Web 端保留上传、管理选择和批量删除，上传流程为浏览器文件选择 -> `/api/file/upload` -> `/api/material/add`，删除走 `/api/material/delete`。
- 2026-07-09：Materials 页不要做大卡片九宫格展示；Web 工作台素材库应采用更紧凑的多列资产视图，优先提高一屏素材密度，同时保留管理和上传入口。
- 2026-07-09：Materials 紧凑资产视图一页 20 条容易铺不满首屏；Web 端请求素材列表应提高 page size，并从 `raw.data`、`data.data`、解包后的 data 多层兼容读取 `has_more/hasMore/next_cursor/total`，同时保留显式“加载更多”兜底。
- 2026-07-09：数字人训练逻辑按 yixiu 小程序 `pages/aihumanCreate` 和 `pages/imageDigitalHuman` 迁移：视频训练需要数字人名称、个人形象视频、授权视频；图生数字人需要生成图片 ID 和授权视频 ID；新上传授权视频需先保存到团队授权视频库，再用返回或回查到的授权视频 ID 提交训练。
- 2026-07-10：Templates 页视频模板和封面模板接口按单次 100 条拉取；模板接口下一页游标字段实际为 `sid`，加载更多时必须传 `sid`，不是 `start_cursor/cursor`。两套模板都是 9:16 竖版，Web 端桌面一行 6 个展示；视频模板点击后在卡片内播放 demo，不跳转新页面，封面模板不显示播放入口。
- 2026-07-10：Templates 页加载更多会替换分组状态，必须缓存并恢复 `.template-grid-wrap` 的 `scrollTop`；该滚动容器设置 `overflow-anchor: none`，避免加载更多或图片加载后跳回顶部。
- 2026-07-10：Image Studio 已按 yixiu 小程序 `pages/imageGeneration` 与 `pages/imageGenerationCreate` 迁移为独立业务页：生成记录从 `/api/image-generation/images` 读取并展示成功、制作中、失败状态；制作流程为上传本人照片 -> 选择 9 个平台场景或上传自定义场景 -> 可选 12 种镜头语言 -> `/api/file/upload` -> `/api/image-generation/create`。成功图片支持预览，并携带生成图片 ID 进入 Asset Studio 的图生数字人流程。
- 2026-07-10：制作图片页的响应式断点必须按“扣除左侧导航后的内容宽度”设计，不能只按浏览器 viewport 判断；在 `1240px` 以下提前改单栏，场景与镜头选项使用自适应网格，避免 921–1240px 窗口被双栏最小宽度撑乱。平板端本人照片上传区保持单列，不做会产生空白槽位的内部双栏。
- 2026-07-10：制作图片页 Header 错乱的直接原因是返回按钮复用了全局 `.outline-button { width: 100% }`，在横向 flex 容器内占满可用宽度并把标题挤出视口；横向工具栏中的通用按钮必须局部覆盖为 `width: auto`，文本容器设置 `min-width: 0; flex: 1`。
- 2026-07-10：Music Studio 已按 yixiu 小程序音乐业务迁移为独立页：音乐列表读取 `/api/music/generated`，卡片必须进入详情页；详情通过 `/api/music/tasks/<task_id>` 刷新任务，兼容单曲与一个任务多首成品，支持试听、下载、失败重试，并通过 `/api/music/video/generate` 和 `/api/music/video/by-music/<music_id>` 制作、回显音乐视频；制作流支持描述生成、歌词歌曲、自建音色和纯音乐。
- 2026-07-10：Video Studio 已从通用接口卡片迁移为独立视频制作列表与详情页：列表读取 `/api/video/production/list`，固定携带 `scene=digital_human_video`、单页 50 条并兼容多层列表与分页字段；详情读取 `/api/video-mix/detail?id=<video_id>`。详情支持保存成片、发布账号与立即/定时发布、团队分配、失败重做和草稿继续制作，分别沿用 `/api/team-notion/publish-account`、`/api/team-notion/publish-video`、`/api/video/production/teams`、`/api/video/production/assign-team` 和 `mix_video_production_prefill_draft`。
- 2026-07-10：Asset Studio 声音克隆应作为与视频训练、图生数字人并列的第三个页签；流程沿用小程序业务：浏览器录音或上传 2 分钟内的声音、选择语种、明示同意声纹授权后提交 `/api/ai-voice/train`，并从 `/api/ai-voice/list` 回显和试听“我的声音”。
- 2026-07-10：视频“分配到团队”不是通用功能，后端只允许小程序既有规则中的指定管理账号使用；Web 端必须通过本地 `user_info` 和 `/api/user/info` 合并校验权限，普通账号不显示分配入口。团队加载、未选择团队和提交失败信息必须显示在分配弹窗内，不能写到被遮挡的详情页消息区。
- 2026-07-10：数字人视频创建已从占位弹窗迁移为完整 Web 创作页：按“标题/话题/文案 -> 数字人/声音/视频包装/封面包装/背景音乐 -> 封面与素材 -> 暂存/提交”执行；资源分别读取数字人、声音、闪剪模板、素材、音乐和团队预设接口，本地文件先走 `/api/file/upload`，最终提交 `/api/video/production/create`，场景固定为 `digital_human_video`、模板场景固定为 `virtualman`，并兼容失败重做和草稿续作的 `mix_video_production_prefill_draft`。
- 2026-07-10：团队视频默认配置可能只返回声音 ID 而不返回声音名称；创作页应用预设时必须保留 `voiceId/speakerId`，名称缺失时用已加载声音列表按 ID 回填，并兼容 `speakerExtra`/独立字段中的语速。`isDefault` 不能直接用 `Boolean(string)` 判断，字符串 `"0"` 必须视为 false。
- 2026-07-10：AI 助手生成结果后的操作按 yixiu 小程序 `pages/videoChat` 分流：音乐创作结果显示“去制作音乐”并把歌名、风格、歌词预填到 Music Studio；其他结果显示“智能成片”和“数字人口播”，把标题、话题、正文写入 `mix_video_production_prefill_draft` 后进入对应视频制作流。
- 2026-07-10：从热点进入“选择创作助手”页时，不得默认选中或高亮列表第一个助手；只有用户主动点击助手后，才写入助手上下文并进入生成页。
- 2026-07-10：热点跟踪页采用紧凑工作台密度：压缩标题、双模式切换、分类胶囊、榜单分组与行高；热点摘要单行省略，优先让桌面首屏展示更多榜单项，同时保持移动端可点击尺寸。
- 2026-07-10：数字人视频制作时素材不设个数上限，只校验单个视频小于 60 秒和素材总时长不超过 5 分钟；图片按 2 秒计，接口未返回时长的视频按 60 秒计，避免未知时长绕过总时长限制。Materials 素材库自身的批量上传上限不受此规则影响。
- 2026-07-10：视频定时发布弹窗每次打开都要重置为浏览器本地时间 5 分钟后，提交格式为 `YYYY-MM-DD HH:mm`，并阻止空时间和过去时间；发布账号需兼容 `aiHumanId/humanId/virtualmanId` 等小程序字段。账号加载、校验和接口失败信息必须显示在发布弹窗内，不能写到被遮挡的详情页。
- 2026-07-10：Web 工作台统一消息中心已切换到正式个人站内通知接口：列表、未读数、单条已读和全部已读均由 `/api/notifications` 接口组管理，不再聚合 5 个业务列表或在浏览器本地保存已读状态；后端按 `user_id` 隔离、只产生成功/失败终态通知并按 `task_id + status` 去重。后端源码位于 `/Users/yuerocky/Desktop/social-auto-upload-baijiahao/小程序后端`。
- 2026-07-10：AI 助手回复不能把流式事件对象或 JSON 包装直接显示给用户；需递归解包 `response/reply/content/delta/message/data/result/choices`，兼容嵌套 JSON、代码块、转义换行和中英文字段。生成时明确要求“标题/话题/文案”或“歌名/风格/歌词”的纯文本段落；跳转制作页优先使用已解析结构，热点流在字段缺失时回填热点标题与话题。
- 2026-07-10：AI 助手卡片页桌面端采用一行 6 个的紧凑布局，单卡高度约 170px；中等宽度自动降为 4 列，小屏为 3 列。六列卡片只展示前两个标签，避免标题、类型和标签互相挤压。
- 2026-07-10：公开信息层已补齐协议中心、用户服务/隐私/声纹/数字人形象/形象采集/AI 内容规则、关于我们、联系我们和官方媒体页，并由全站页脚统一导航。登录注册需同意用户协议与隐私政策；声纹、形象采集和数字人授权必须在对应功能中单独同意。原小程序正式用户协议/隐私政策仍以 `p.xyaip.fun` 发布页为准；新增专项协议需在商用上线前结合实际模型服务商、存储地与跨境传输做法务复核。
- 2026-07-10：Asset Studio 训练提交要优先使用本次新上传的授权视频，不能被已选团队授权视频抢占；图生数字人也必须提供授权视频上传入口。上传返回 URL 需深层兼容 `filepath/full_path/oss_url/audio_url/video_url/url/path` 等字段；数字人训练、图生数字人和声音克隆提交体应同时带 camelCase 与 snake_case 别名，避免后端只识别小程序旧字段导致“提交无效”。
- 2026-07-10：AI 助手页只有从热点列表点击具体话题跳转时才显示“当前热点”并把热点带入生成页；从侧边栏、首页卡片、音乐页或普通直达进入时必须清除旧的 `hot_topic_script_flow`，页面组件也不得读取残留热点。
- 2026-07-10：Asset Studio 默认进入资产库，与“创建资产”分层；资产库统一展示我的形象、公共形象、我的声音和公共声音。公共形象读取 `/api/aihuman/common-list` 并用 `sid` 翻页，公共声音读取 `/api/ai-voice/common-list`；两者只能预览/试听和带入视频创作，不支持编辑或删除。
- 2026-07-10：Web 工作台顶部不再展示全局搜索框，业务页内的筛选搜索保留；各页不再显示独立的登录状态提示条，登录/退出统一收口到顶部按钮，已登录时显示 `Sign out` 并执行退出。
- 2026-07-10：Web 全局 UI 国际化支持 24 个界面语言：简体中文、繁体中文、英语、西班牙语、法语、俄语、德语、葡萄牙语、阿拉伯语、意大利语、日语、韩语、印度尼西亚语、越南语、土耳其语、荷兰语、乌克兰语、泰语、波兰语、罗马尼亚语、希腊语、捷克语、芬兰语和印地语。粤语仅保留为声音训练选项，不作为界面语言。语言选择保存在 `kali_ui_locale`；本地语言包只替换源码静态文案，接口返回的热点、素材名、任务标题等动态数据保持原文；阿拉伯语启用 RTL 布局，各语言包按需异步加载。生成器为 `scripts/generate-translations.mjs`，命令为 `npm run i18n:generate`。
- 2026-07-11：网站架构拆为公开获客层与应用层。公开层使用 Astro 静态生成，核心产品、套餐、支付、退款、关于和联系页均有独立 URL、完整首屏 HTML、canonical、JSON-LD、sitemap 和 robots；原 React 工作台保留业务逻辑并迁到 `/app/`，统一 `noindex`。公开站支持 24 种界面语言、240 个可索引 URL；每页互相声明 hreflang，阿拉伯语启用 RTL。公开站翻译源为 `src/site/site-translations.json`，生成命令为 `npm run site:i18n:generate`。canonical 默认站点暂设 `https://kali.xyaip.fun`，正式域名确定后通过 `SITE_URL` 覆盖。
- 2026-07-11：工作台源码存在大量中文静态文案，因此 `en-US` 不能作为“不翻译的原文模式”；英文也必须加载 `src/locales/en-US.json` 并执行 DOM 静态文案翻译。翻译生成器支持 `node scripts/generate-translations.mjs --locale=en-US` 单独刷新英文词库，避免为修复英文重跑全部语言；英文页面中语言选择器的母语名称可保留。
- 2026-07-11：前台此前暂不展示运营主体，公开页面、工作台协议详情、关于页、页脚、版权和 JSON-LD 均只使用本地化品牌名；该约定已于 2026-07-30 被新的统一公司名称规则替代。公开站与工作台协议中心均提供独立支付政策和退款政策。当前退款基线为审核重复/错误扣款、经核实未交付服务及依法可退的未使用购买；已消耗额度、已完成生成、已交付数字结果和已发生第三方成本通常不退，正式商用前须结合实际支付渠道、自动续费方式与目标市场强制性消费者权利复核。
- 2026-07-11：命名规范为中文界面使用品牌“喀理”和产品“亿秀”，其他语言统一使用 `Kali` 和 `Yixiu`；禁止使用 `Kali AI`、`Yixiu System` 等扩展名称。翻译生成器保护逻辑名称 `Kali`、`Yixiu`，渲染时再按语言映射。数字人授权口播按当前界面语言生成，显示内容与提交给后端的 `authorization_text/authorizationText` 保持一致；姓名使用 `{{name}}` 安全占位。
- 2026-07-11：Asset Studio 创建区标题从“数字人培训 / Digital Human Training”统一改为“数字人资产管理 / Digital Human Asset Management”；25 种工作台语言均提供人工校准后的对应名称，单条静态文案改名优先通过翻译 overrides 批量更新，不重跑全部机器翻译。
- 2026-07-11：AI 助手 `/api/chat/stream` 必须使用浏览器 `ReadableStream` 增量读取 SSE，逐条解析 `choices[0].delta.content`；由于后端启用了 `response_format=json_schema` 且内容包在 `{"response":"..."}` 中，流式阶段需从未闭合的 response 字符串实时解码正文，完成后再做结构化字段解析和显示制作操作。离开页面时应中止未完成请求。
- 2026-07-11：粤语不再作为 Web 全局界面语言展示；声音克隆语种中继续保留“中文（粤语）· `zh-CN-yue`”，不影响粤语声音训练。
- 2026-07-11：AI 助手对话的助手身份不能固定显示“AI”；应显示当前指令集的图片和名称，没有图片时使用名称缩写占位。
- 2026-07-11：GitHub 插件已连接账号 `pabatiba89-sys`。之后项目的 GitHub 仓库、PR 和 Issue 操作优先使用插件；本地初始化、提交和推送继续使用 Git，插件当前不支持创建新仓库。
- 2026-07-12：数字人视频制作页的“视频包装模板/封面包装模板”选择弹窗必须独立维护 `page + sid + hasMore`；线上闪剪模板接口即使传 `page_size=100` 实际仍每页返回 10 条，游标位于解包后的 `data.data.sid`。弹窗列表不足一屏时自动继续加载，形成滚动后在距底部 80px 自动追加，同时保留“加载更多”按钮和失败重试提示；追加时不得替换旧列表或改变滚动位置。
- 2026-07-11：本项目已发布到 GitHub 公开仓库 `https://github.com/pabatiba89-sys/kaliweb`，本地 `main` 跟踪 `origin/main`。
- 2026-07-11：Cloudflare Workers 部署必须保留根目录 `wrangler.jsonc`，明确将 `dist` 声明为纯静态资源目录。若缺少该配置，`wrangler deploy` 会自动注入 Astro Cloudflare adapter 并二次构建，可在预渲染环境因 `node:module`/`nodejs_compat` 失败。
- 2026-07-11：Cloudflare 线上不会保留 Astro/Vite 的开发服务器 proxy；`wrangler.jsonc` 需通过 `main` 启用 Worker，并将 `ASSETS` 绑定到 `dist`。Worker 仅把 `/api/*` 和 `/login/*` 原样转发到 `https://yixiuapi.xyaip.fun`，其余路径交给静态资源响应。
- 2026-07-11：视频发布报“视频任务不存在”的根因在后端 `/api/team-notion/publish-video`：列表和详情使用团队归属查询，而发布接口曾仅按当前 `user_id` 查询，导致同团队其他成员创建的视频可见但不可发布。发布接口现统一使用 `team_owner_filter`，`videoId` 仍必须传 `video_production_tasks.id`。
- 2026-07-11：粤语最终边界固定为“仅声音克隆支持”：公开站不生成 `/zh-hk/`，工作台语言菜单不提供 `zh-CN-yue`，但声音克隆语种继续保留“中文（粤语）”。构建前运行 `scripts/check-locale-boundaries.mjs`，发现粤语全局语言、公开路由或词库被重新引入时直接失败。
- 2026-07-11：多语言文案采用“机器翻译打底 + 产品术语人工覆盖”的维护方式。公开站与工作台生成器最后应用 `scripts/localization-overrides.mjs`，优先校准导航、CTA、常用操作、状态和高曝光标题；公开站生成器支持增量补词，避免新增少量文案时覆盖已校准翻译。产品用词参考 Canva、Adobe 和 Shopify 等国际产品的短标签、动作导向 CTA 与当地常用术语，动态接口数据仍保持原文。
- 2026-07-12：支付方案初步倾向使用香港主体接入 Stripe。当前产品规则明确按界面语言分流：简体中文 `zh-CN` 和繁体中文 `zh-TW` 均展示喀理小程序支付，其他语言展示海外账单/支付方式；IP 只用于首次默认语言推测。
- 2026-07-12：公开站根路径 `/` 由 Cloudflare Worker 使用 `request.cf.country` 推测默认语言并 302 跳转到已有语言 URL；明确语言路径不自动改写。用户在公开站手动选语言后写入 `kali_site_locale` Cookie 一年，后续访问根路径优先尊重该选择；无 Cloudflare 国家信息时再使用 `Accept-Language`。
- 2026-07-12：工作台 Billing 按界面语言分流：`zh-CN` 和 `zh-TW` 显示喀理小程序码及微信购买/续费/账单引导，其他语言保留海外账单与套餐页。小程序码静态资产为 `public/payments/kali-mini-program.png`。
- 2026-07-12：用户确认热点跟踪页需要更高的首屏信息密度；桌面和小屏都应压缩标题、模式切换、分类胶囊、榜单标题和热点行的垂直空间，不再恢复大卡片密度。
- 2026-07-12：热点跟踪页的分类胶囊必须全部展开并自动换行，不使用横向滚动隐藏分类；“综合”视图将返回的多个榜单按板块同时展示，桌面双列、小屏单列，页面自然向下展开。
- 2026-07-12：用户进一步明确热点聚合页不是“选中分类后只展示一个板块”；桌面顶部固定一行 9 个分类入口，下方同时展示综合、科技、财经、民生、AI、争议、教育、游戏和媒体 9 个板块；每个板块独立请求并可单独刷新，顶部入口用于定位到对应板块。
- 2026-07-12：热点页的榜单板块采用类似多榜单看板的固定高度卡片，桌面端固定一行 3 个，卡片内部滚动查看更多条目；媒体热点与热点聚合保持同样的多板块展示，同时显示全部 10 个媒体来源，顶部入口定位板块，每个媒体板块可单独刷新。
- 2026-08-13：热点跟踪页的榜单行应在右侧展示接口返回的热度值；聚合榜当前主字段为 `hotScore`，同时兼容小程序已支持的 `heat/hot/score/count/views` 等别名，字段缺失时不显示空热度标识。
- 2026-07-12：本项目推送到 `pabatiba89-sys/kaliweb` 时不再反复确认流程；若改动范围清楚，直接执行检查、提交和推送。`github.com` 偶发超时时，可直接使用 GitHub Git Data API 兜底并同步本地 `main`/`origin/main`，凭据只从本机 Git credential 读取且不写入日志或记忆。
- 2026-07-12：海外推广首阶段不以“全能 AI 工作台”为主诉求，聚焦“把热点或文案快速变成可发布的数字人口播视频”；音乐、图片、声音克隆等作为配套能力。买量前必须补齐公开价格/试用边界和 `landing_view -> cta_click -> sign_up -> first_project -> first_success -> purchase` 转化漏斗，否则无法判断渠道质量或回收成本。
- 2026-07-12：AI 助手发送请求后、首个流式正文到达前，对话区需循环显示多语言“正在思考”状态；首包到达后立即停止轮播并原位切换为真实流式内容。
- 2026-07-12：工作台所有下钻页面必须提供目标明确的上层返回入口，不能只写“返回”。文案生成和助手编辑返回“创作助手”；从文案生成进入视频制作时需保留来源页面实例和全部未提交数据，返回“文案生成”后恢复输入、对话和生成结果；其他视频制作入口按来源返回视频管理或资产管理。
- 2026-07-12：Video Studio 必须将“数字人口播”和“混剪视频”作为并列板块展示；数字人列表读取 `/api/video/production/list?scene=digital_human_video`，混剪列表读取 `/api/video-mix/list`，切换板块时重置分页、搜索和状态筛选。
- 2026-07-12：混剪创作不能复用数字人口播配置：页面不加载、不展示、不校验也不提交数字人字段；剪辑模板读取闪剪模板接口的混剪场景 `scene=oralMixCutting`，与数字人口播的 `scene=virtualman` 返回不同模板集合，分页仍使用各自 `sid`。混剪提交 `/api/video-mix/create`，`scene/templateScene` 均为 `oralMixCutting`；数字人口播继续提交 `/api/video/production/create` 并使用 `digital_human_video/virtualman`。
- 2026-07-12：数字人训练使用已保存团队授权视频时业务逻辑不变；只有本次新上传授权视频时，训练提交 payload 额外携带 `authText`，且该字段必须包含小写品牌词 `kaili`。
- 2026-07-12：工作台首页不再按“全能 AI 工具箱”堆叠功能，而是整合为“热点/文案 -> 数字人/声音/模板/素材 -> 口播或混剪视频 -> 发布/套餐”的生产路径；主 CTA 优先进入数字人口播视频制作，热点、助手、资产、模板、素材、音乐、图片、视频和套餐作为路径化模块入口。
- 2026-07-12：用户进一步明确工作台首页主题必须突出真实工作流：1 热点确认、2 发给智能体、3 生成文案、4 视频制作、5 发布；工作流优先且页面要简洁，不能做静态展示，每个环节都能单独拆解进入。
- 2026-07-12：工作台页面不要展示提示性说明条；首页趋势面板不展示糖果指数、热度分或类似分值，只保留排名、来源、分类和话题。热点跟踪页的聚合榜依后续规则展示糖果指数 `hotScore`。新增首页工作流文案后需同步本地化覆盖并清理旧首页词条。
- 2026-07-12：账号体系需要从单纯邮箱密码登录升级为全球站可用的安全闭环：登录页提供找回密码，设置页提供密码重置；手机号验证作为风险校验或可选绑定能力处理，不能默认把全球用户注册/登录强绑到短信验证。
- 2026-07-12：账号安全/设置页新增静态文案必须维护在 `scripts/localization-overrides.mjs` 的统一 override 中，再用 `npm run i18n:generate -- --apply-overrides` 写入 24 个工作台语言，避免只补中英文导致其他语言回退英文。
- 2026-07-13：找回密码不能只做登录弹窗的内部状态，必须有独立页面承载邮箱提交、发送重置说明和返回登录；登录弹窗中的“Forgot password?”应关闭弹窗并跳转该页面。
- 2026-07-13：找回密码后端是邮箱验证码闭环：先请求 `/api/user/password/forgot` 发验证码，再用 `email + code + newPassword` 提交 `/api/user/password/reset`；前端页面必须有验证码、新密码和确认新密码第二步，不能停在“邮件已发送”。
- 2026-07-12：工作台首页的“去提示化”要覆盖卡片描述、副标题、趋势副标题和热点摘要等所有解释性小字；首页趋势与热点选择流不得把接口返回的糖果指数、糖果梦分类或摘要继续展示或传给后续文案流。
- 2026-07-13：工作台首页信息架构避免重复表达同一条流程；首页只保留一个动态主流程模块，其他区域必须提供不同信息层级，例如支撑资源入口或热点列表，不再用 hero 指标、小流程条、拆解原则、当前推进等方式重复 5 步流程。
- 2026-07-13：工作台首页支撑入口应使用稳定图标或已确认存在的资产，不引用未扫描确认的 `public/yixiu-assets` 图片；入口卡片以紧凑工具项为主，避免空白大卡片和破图。
- 2026-07-13：数字人口播和混剪创作页的“从素材库选择”弹窗必须独立维护素材 `page + cursor + hasMore`；列表使用 `/api/material/list` 和 `MATERIAL_PAGE_SIZE`，传递 `page/page_size/pageSize/limit/include_total/start_cursor`。线上素材接口可能在仍有旧素材时返回 `has_more=false`，选择弹窗不得因此直接停止；当前页返回新素材就继续探测下一页，直到空页或全部重复才结束。不足一屏时自动续载，距底部 80px 时追加，并保留显式“加载更多”与失败重试入口。
- 2026-07-13：数字人视频创作页的封面需区分“跟随数字人”与“用户自定义”来源；切换数字人或应用团队配置时，前者必须同步替换为新数字人封面，新数字人无封面时清空旧的跟随封面；用户手动上传或明确自定义的封面不得被自动覆盖。
- 2026-07-13：视频创作中的本地封面和素材上传必须支持断点式重试；每个文件上传成功后立即将返回 URL 回写到当前创作状态，后续文件或任务提交失败时保留已成功进度，再次提交只上传没有 URL 的本地文件，不得从第一个素材重新开始。
- 2026-07-13：视频草稿续作和失败重做都要从 `materials_json/materialsJson` 还原素材，字段需兼容 JSON 字符串、数组及 `{ draft_payload, shanjianData, materials }` 嵌套对象。草稿续作保留原 `id/draft_id` 以更新草稿；失败重做必须走新建，预填和提交 payload 均不得携带原任务 ID。
- 2026-07-14：AI 助手列表的滚动发生在整页，不能依赖 `.agent-grid` 的 `onScroll`；应使用页底 `IntersectionObserver` 触发分页，并保留“加载更多/重试”按钮。接口未返回分页元数据时，不能仅用“本页是否正好 20 条”判断结束；应继续探测下一页，直到空页或全部重复。
- 2026-07-15：海外 Billing 页不能复用通用 `ResourcePage` 资源列表；套餐/账单应使用专用页面展示当前套餐、额度卡和可购买套餐，隐藏后台状态如 `Draft`，并直接兼容对象型 `/api/plan/user-plan` 返回。中文 `zh-CN`/`zh-TW` 继续走小程序码支付页。
- 2026-07-15：用户再次确认后续本项目代码更改完成并通过必要检查后直接提交和推送到远端；除非存在真实风险、改动范围不清或需要用户决策，不再反复询问是否推送。
- 2026-07-16：Video Studio 的原“数字人口播”和原“混剪视频”入口不能被新包装混剪改动；新能力必须作为独立板块和独立制作界面接入。“数字人包装混剪”对应闪剪 OpenAPI `POST /v1/clip/video/custom_virtualman_broadcast`，提交优先走后端 `/api/video/custom-virtualman-broadcast/create`，兼容 `/api/video/production/custom-virtualman-broadcast/create` 和旧 `/api/video/production/create + endpoint=custom_virtualman_broadcast`；“素材包装混剪”优先走 `/api/video-mix/custom-broadcast-mixcut/create`，旧 `/api/video-mix/create` 仅作为 `endpoint=custom_broadcast_mixcut` 兜底。两者都需构造 `scenes/packRules/processRules/structLayers`，数字人包装混剪额外带 `virtualmanId`，不带身份栏 `introduceCard`。
- 2026-07-16：新增两个包装混剪入口在界面上命名为“形象播报 Pro”和“素材成片 Pro”；核心交互是文案分镜和每个分镜单独选择图片/视频素材。Pro 提交以 `scenes[].captions.content` 和 `scenes[].materials[].fileUrl/soundSwitch` 为准，字幕最少 3 个字符；原“数字人口播”和原“混剪视频”仍保持旧接口、旧素材选择方式不变。
- 2026-07-16：Pro 制作页的封面图片属于“选择配置/封面包装”区域，不放在“文案分镜”区域；文案分镜区域只承载分镜字幕与每个分镜的素材选择。
- 2026-07-16：Pro 制作页不展示“包装参数”板块；界面只保留基础内容、选择配置和文案分镜，包装相关提交字段使用系统默认值在后台构造。
- 2026-07-16：带 `Pro/pro` 后缀的文案助手生成结果应输出并解析“标题 / 话题 / 文案 / 分镜1...”；生成结果下方只显示“形象播报 Pro”和“素材成片 Pro”两个制作入口，进入后必须把标题、话题、总文案和 `scenes` 分镜自动预填到对应 Pro 制作页。
- 2026-07-16：Pro 文案分镜解析不能假设每个 `分镜N：` 都在新行；生成结果可能把 `分镜1：... 分镜2：...` 放在同一行，解析器需按行首、空白或常见中文标点后的分镜标记拆成多个制作页分镜框。
- 2026-07-16：Pro 视频制作的素材校验是“全局至少 1 个素材”，不是“每个分镜都必填素材”；分镜只强制字幕文本，素材可挂在任意一个或多个分镜。
- 2026-07-16：视频制作页需要支持“数字人口播 / 混剪视频 / 形象播报 Pro / 素材成片 Pro”四种模式在同一页面内切换；切换时保留并迁移已填内容，普通模式切 Pro 自动按文案拆分分镜并把普通素材挂到首个分镜，Pro 切普通则合并分镜文案并汇总分镜素材。
- 2026-07-21：Pro 分镜字幕输入框按普通 Enter 时只从当前光标处分成 2 个分镜：光标前留在当前分镜，光标后进入新分镜；粘贴多行、普通字符输入、删除、焦点变化或既有文本中残留换行都不得自动拆成多个分镜。
- 2026-07-22：Pro 分镜拆分不得吃字：显式“分镜/镜头/场景/片段”标签只能作为切分标记，不能用全局 replace 删除正文里的同名词；切分时要保留下一标记前的原始标点。手动 Enter 分割即使 textarea 存在选区，也按 `selectionStart` 切分并保留选中文字到新分镜。
- 2026-07-22：Pro 分镜输入框普通 Enter 分割必须忽略输入法 composing 和按键 repeat；每次只把当前分镜按光标拆成 2 个，不允许一次 Enter 拆出多个分镜。草稿续作提交必须携带 `draftId/draft_id/temporaryId/temporary_id/id` 等草稿 ID 别名，正常提交时让后端复用原草稿记录更新为 pending，不能新增一条任务。
- 2026-07-16：Pro 提交参数不带身份栏信息；数字人 Pro 只提交制作所需的 `virtualmanId/aiHumanId`，不得提交 `introduceCard.name` 或 `introduceCard.description`。
- 2026-07-16：Pro 草稿续作和失败重做必须递归还原 `scenes` 以及 `scenes[].materials`；如果历史数据只有全局 `materials` 而分镜没有素材，则把全局素材挂到首个分镜，避免 Pro 回填后丢分镜素材。
- 2026-07-18：视频详情接口可能把 Pro 原始提交体放在 `payload_json/payloadJson` 中；失败重做和草稿续作回填必须优先使用该 JSON 的 `sceneList/scene_list` 渲染分镜和分镜素材，并保留 `sceneList[].captions.content` 与 `sceneList[].materials` 的对应关系。
- 2026-07-18：Pro 分镜素材回填要先解包素材源对象，兼容 `sceneList[].materials[]` 内的 `material/media/file/resource/asset/item/data` 嵌套，以及 `fileUrl/mediaUrl/fullPath/ossUrl/resourceUrl/assetUrl` 等 URL 字段；有素材但字幕为空的分镜也不能被过滤。
- 2026-07-18：当 `payload_json.sceneList` 存在时，Pro 回填不得再把全局 `materials/materialsJson` 兜底挂到分镜 1；否则会把原本属于后续分镜的素材显示到首个分镜。
- 2026-07-18：解析 `payload_json` 时不能因为顶层有全局 `materials` 就停止下钻，必须先查找嵌套 `productionPayload/draftPayload/requestPayload/createPayload/jsonPayload.sceneList`；Pro 分镜回填只读取当前分镜对象自带的素材数组/素材对象，不能用全局素材按 ID/URL 猜测匹配到分镜。
- 2026-07-19：Pro 详情回填读取分镜素材时必须使用专用“当前分镜直属素材”解析，禁止复用会递归到 `payload_json.materials`、`draftPayload.materials` 等顶层素材的通用素材解析函数；否则会把属于后续分镜的素材错放到分镜 1。
- 2026-07-23：视频详情页必须渲染制作素材；普通任务从 `materials_json/materialsJson/materials` 等顶层素材读取，Pro 任务优先按 `sceneList/scenes[].materials` 显示分镜直属素材，并标注所属分镜，避免把后续分镜素材兜底到分镜 1。
- 2026-07-19：从视频详情继续制作/重新制作时，`prefill` 模式必须优先从详情 `payload_json/materials_json` 的 `productionType/endpoint/scene/openapiPath` 推断制作类型；按钮传入的列表板块只作兜底。若 Pro 详情误以普通模式打开，切到 Pro 会把顶层素材重新迁移到分镜 1。
- 2026-07-19：草稿/失败详情进入制作页时，若没有明确 `endpoint/productionType`，但存在 `sceneList/scenes`，则按是否存在数字人 ID 判断模式：有 `aiHumanId/ai_human_id/virtualmanId/humanId/digitalHumanId` 进入“形象播报 Pro”，没有数字人 ID 进入“素材成片 Pro”。
- 2026-07-18：视频制作页四种模式切换后，提交校验、payload 和接口路径必须以页面当前模式为准；从 Pro 切回普通模式时不得继续使用 Pro 的 `creatorConfig.endpoint/createPaths`。
- 2026-07-19：视频制作页从 Pro 和普通模式之间切换时必须清空当前草稿 ID，并在提交点击瞬间快照当前模式；否则普通模式提交可能带着 Pro 草稿上下文，后端继续按 Pro 接口校验并报 `scenes` 缺失。
- 2026-07-20：Pro 视频提交的 `structLayers` 中 `headerLayer` 固定提交 `showTime: 20`，不要提交 `layer` 字段；空 `layer` 仍可能触发后端 `transform` 非空校验。
- 2026-07-18：素材库批量上传必须逐文件展示上传队列、进度、完成和失败状态；单个文件失败不得中断后续文件上传，失败原因要保留在对应文件和失败列表中。
- 2026-07-22：素材上传不限制文件个数，文件选择必须支持一次选择多个文件，前端不得用固定数量截断 `FileList`；但实际上传执行恢复为一张一张串行上传，素材库批量上传和视频制作页提交本地素材都不要并发打接口，只保留单文件格式、大小和时长等校验。
- 2026-07-18：帮助中心按批次制作，第一批聚焦新用户完成第一条视频和故障自救：帮助目录、从热点生成视频、用文案制作视频、四种视频模式区别、视频失败处理、草稿续作。公开帮助内容使用 `src/site/help.js` 管理，路由接入 `src/site/content.js`；多语言本地化必须保留 `slug/contentType/links/related/image` 等内部字段原值，避免翻译后路由或页面类型错乱。
- 2026-07-18：帮助中心页面风格应偏“操作手册”，不要像营销页；首屏压缩、结构干净，文章必须包含适用场景、开始前准备、细分步骤、提交前检查、常见错误和出错恢复。中文高曝光术语需人工覆盖，例如数字人口播、混剪视频、形象播报 Pro、素材成片 Pro、热点到视频流程，避免机器翻译成“数字人力/数字人文”等不专业词。
- 2026-07-18：帮助中心视觉可参考闪剪智能成片 demo 的“文案 -> 素材 -> 数字人/样式 -> 生成检查”流程演示节奏，但不要默认直接复制对方视频或素材；未确认授权时使用项目自有素材和重新设计的 UI 演示块。
- 2026-07-16：海外 Billing 页套餐列表不能只依赖 DOM 静态翻译；接口返回的中文套餐名和额度单位需在显示层映射为英文源词，再用 `translateStatic` + 当前语言包本地化。新增套餐相关词条应写入 `scripts/localization-overrides.mjs` 后运行 `npm run i18n:generate -- --apply-overrides` 同步 24 个工作台语言包。
- 2026-07-16：Evonet 支付先只接单次支付，不做订阅。前端 Billing 页通过 `POST /api/pay/evonet/create_session` 创建 Drop-in session，请求体为 `plan_id`、可选 `email`、`currency`；响应从 `data.pay_params.sessionID/sessionID` 和 `data.sdk_environment/pay_params.environment` 初始化 Drop-in。Drop-in 回调只调用 `POST /api/pay/evonet/sync`，提交 `order_no + payload`。`POST /api/pay/evonet/webhook` 只给 Evonet 调用，成功返回纯文本 `SUCCESS`，只有 webhook 会把订单改成已支付并发放套餐；Evonet `KeyID`/`SignKey`、`POST /interaction`、订单落库和套餐生效都必须在后端处理。
- 2026-08-05：Evonet Drop-in 的 Google Pay 审核域名使用 `kaliai.fun`，提交给 Evonet 的支付流程为“进入结账页 -> 选择 Google Pay -> 在 Google Pay 支付面板选择卡片并确认 -> Google Pay 返回支付令牌给 Evonet -> Evonet 处理并返回结果”；Apple Pay 测试验证文件公开路径为 `https://kaliai.fun/.well-known/apple-developer-merchantid-domain-association`，验证文件由 Evonet 提供并需原样发布。
- 2026-08-07：Apple Pay 不显示的排查边界：`kaliai.fun` 与 `www.kaliai.fun` 的验证文件均可访问且内容正确；非中文 Billing 会进入 Evonet Drop-in，前端和现有 `/interaction` 请求都未传 `enabledPaymentMethod`，因此支付方式由 Evonet 商户签约/后台开通状态自动决定。`zh-CN`/`zh-TW` 仍按既定规则直接展示微信小程序码，不会创建 Evonet session。UAT 自测还必须满足 Evonet 指定的 Apple 设备、系统、地区/IP、Sandbox 账号及 Wallet 测试卡条件。
- 2026-07-24：文案生成结果进入视频制作时必须新开工作台页面；点击制作按钮先写入 `mix_video_production_prefill_draft`，再打开 `/app/?page=video&creator=prefill`，新页面启动时读取本地预填草稿并自动进入对应制作模式。
- 2026-07-24：视频制作页重新选择数字人后，提交给后端的数字人业务 ID 必须优先使用资源返回的 `virtualman_id`（兼容 `virtualmanId`），为空时再使用 `aihuman_id`（兼容 `aihumanId/ai_human_id`）；不能用列表通用 `id` 或训练任务 ID 代替。提交体需同时带 `virtualmanId/aiHumanId/aihuman_id/ai_human_id` 别名。
- 2026-07-24：视频制作提交素材时必须把素材时长一起传给后端；普通 `materials[]` 和 Pro `scenes[].materials[]` 都应包含秒数 `duration`，并兼容 `durationSeconds/duration_seconds` 别名。图片按 2 秒计，未知视频沿用当前校验兜底时长。
- 2026-07-24：Video Studio 展示失败原因时要兼容后端任务字段 `remark/error_msg/errorMsg/reason/status_reason`，并下钻详情接口的 `data/payload/response/result/shanjianData`；不要只读 `fail_reason/failureReason/message`。
- 2026-07-24：文案生成结果跳转视频制作时，普通非音乐文案默认进入分镜制作（形象播报 Pro / `productionType=professional`），提示词也应输出“分镜1/分镜2”以便预填分镜；不要默认跳旧的数字人口播或智能成片。
- 2026-07-26：视频制作素材时长必须出现在所有可能被后端保存的字段中：顶层 `materials/materialList/materialsJson`、`shanjianData.materials`、Pro `scenes/sceneList/scene_list[].materials`，且每个素材同时带 `duration/durationSeconds/duration_seconds`；只放顶层 `materials` 可能被后端清洗或落库路径丢掉。
- 2026-07-28：工作台购买与订单统一改为积分模式：主余额只展示 `credits_total/credits_remaining`，积分包读取套餐接口的 `credits_count/credit_unit_price/original_price/price/discount_percent`，订单页兼容购买历史和订单字段；中文不再跳小程序，24 种界面语言共用同一积分购买与订单页面。
- 2026-07-28：积分套餐折扣展示以 `discount_price` 为实际支付价，结合 `original_price/discount_rate/discount_percent/has_discount` 判断优惠；折扣套餐卡集中展示折扣角标、划线原价和节省金额，订单金额也优先读取折后价。
- 2026-07-28：Billing 页的记录区统一使用正式接口：支付记录读取 `/api/pay/orders`，按 `status/pay_type/plan_id/order_no` 筛选；消耗记录读取 `/api/plan/points-records`，按 `record_type/resource_type/source/order_id` 筛选，并用接口 `summary` 回显剩余、累计发放、累计消耗和累计退回积分；两类列表均支持分页和独立详情接口。
- 2026-07-28：用户明确恢复中文购买分流：`zh-CN`/`zh-TW` 继续共用积分与订单页面，但点击具体积分包的“购买积分”时不启动 Evonet，改为弹出 `public/payments/kali-mini-program.png` 小程序码并提示在微信小程序内完成购买；其他语言保持 Evonet 单次支付。
- 2026-07-28：积分包卡片不展示每积分单价，改为展示“约可制作 N 条 30 秒视频”；优先读取套餐 `description` 中的数量，缺失时按 `ceil(credits_count / 30)` 计算。
- 2026-07-28：当前 Evonet 多币种链路尚未真正换算价格：前端可提交任意三位 `currency`，后端仍把同一个 `plan.price` 数值作为支付金额，订单仅保存 `Float total_amount + currency`，webhook 发放积分前也未校验回调金额与币种。上线多币种前应改为后端价目表与限时报价快照，前端只提交 `quote_id`；订单使用最小货币单位整数或 `Decimal` 固化成交币种、金额、基础金额与汇率版本，并在 webhook 中严格核对币种和金额后再发放积分。
- 2026-07-28：已支付且未退款的订单在支付后一个日历月内显示“申请退款”；站内表单通过 `POST /api/pay/refund/apply` 提交 `order_id/refund_amount/refund_reason`，金额默认实付金额且可部分退款、理由必填且最多 500 字。成功后 `refund_status=2` 显示“退款审核中”，审核中和已退款订单禁止重复申请，拒绝后在期限内可重新申请。
- 2026-07-28：多币种实现优先保持现有 Evonet 接口和请求体不变，不引入 `quote_id`、新报价接口或复杂价目表；前端继续提交 `plan_id + currency + locale`，后端内部仅对白名单币种按集中配置的固定汇率换算并把成交金额固化到订单。若完全不改后端逻辑，则国际站只能安全地统一按 USD 展示和扣款。
- 2026-07-28：价格统一以人民币套餐价为锚点；`zh-CN`/`zh-TW` 保留原人民币金额并显示 `¥`，其他界面语言按 `USD = RMB / 7.2` 向上取整为整数并显示 `$`（例如 `3.1 -> 4`）。Evonet 接口和请求体不变，前端固定提交 `currency=USD`，后端创建订单时执行相同换算并只允许 USD，保证展示金额与实际扣款一致。
- 2026-07-28：Evonet 结账前必须校验后端订单的 `currency=USD`，且 `orders.total_amount` 与前端按 `RMB / 7.2` 向上取整的展示金额一致；若前后端版本不一致（例如页面 `$9`、Drop-in `USD 60`），直接阻止打开支付组件，避免错误扣款。
- 2026-07-29：邀请代理用户链路已接入 Web：公开站与工作台全局捕获 `inviteCode/invite_code/invite`，待绑定邀请码按 30 天 first-touch 保存，后续推广链接不覆盖，用户手填邀请码优先；邮箱首次注册直接携带邀请码，已有未绑定账号登录后自动补绑。自己的邀请码、已有邀请关系和后端重复绑定结果均作为终态停止且不改绑；网络失败保留待绑定码，下次进入工作台自动重试。代理中心读取 `/api/agent/profile`、`/api/agent/invitees`、`/api/agent/commissions`；`X-Agent-Admin-Key` 审核接口禁止接入公开 SPA，必须留在服务端管理后台。
- 2026-07-29：文案生成页只在流中识别到“标题/歌名”等最终成稿起点后才展示内容，并忽略带 `thought/reasoning/analysis` 标记的事件；最终成稿按用户需求的主要语言输出。后端 `/api/chat/stream` 必须保持 `include_thoughts=false`，避免搜索摘要和内部拟稿过程进入用户可见流。
- 2026-07-29：工作台自动处理推广链接中的邀请码时，如果识别为用户自己的邀请码，应清除待绑定状态并静默结束，不显示全局错误提示；无效邀请码和可重试网络失败仍可提示。
- 2026-07-30：网站中作为服务提供方、运营主体、结构化数据组织名或版权主体出现的公司名称统一使用 `JADE ROUGE ENTERPRISES LIMITED`；品牌名仍按既有规则使用中文“喀理”或其他语言 `Kali`，产品名仍使用“亿秀”或 `Yixiu`。
- 2026-07-30：版本递增规则自 `1.5.1` 起生效；后续每次项目更新或发布均只递增最后一段版本号一次，例如 `1.5.1 -> 1.5.2`，使用 `npm run version:patch` 同步更新 `package.json` 与 `package-lock.json`，不自动改动主版本或次版本。
- 2026-07-31：工作台所有协议详情页统一不展示“查看全文”或“查看正式全文”入口，也不再保留外部正式协议 URL；协议正文必须自洽，不引用已移除的“下方正式全文”。
- 2026-07-31：Evonet Drop-in 收到 `payment_completed` 后必须立即展示明确的支付成功动效，不等待前端同步接口完成；同时立即刷新积分余额，并因 webhook 发放可能稍晚在短时间内补刷。Drop-in 的 `appearance.colorAction`、选中态、边框和文字色统一使用站点绿色主题；当前 SDK 会拒绝数组格式的 `appearance.borderRadius`，不要传该可选字段。
- 2026-07-31：全球站法律信息统一使用 `JADE ROUGE ENTERPRISES LIMITED`（香港公司编号 `2799865`）作为服务主体，现阶段公司地址仅写为香港特别行政区，不得虚构或声称为已核验的注册街道地址；正式商用或支付审核需要完整门牌时，必须用公司注册文件中的真实地址替换。公开站需提供服务条款、隐私政策、支付政策和退款政策，统一约定香港特别行政区法律、香港法院非专属管辖、书面通知后 30 日诚信协商，并保留消费者通常居住地法律下不可放弃的权利。
- 2026-07-31：用户确认公司法定名称的标准展示必须是全大写 `JADE ROUGE ENTERPRISES LIMITED`；服务提供方、协议正文、页脚、版权、结构化数据和多语言内容均不得再使用首字母大写版本。
- 2026-07-31：执法机关数据请求规则参考 TikTok Law Enforcement Guidelines 的结构，但不得与用户合同的 Governing Law 混为一谈。公开站应提供独立执法请求指引，覆盖官方提交渠道、请求主体与法律程序核验、明确账号和数据范围、必要性与比例原则、逐案审查、用户通知、数据保全、紧急请求及跨境司法协助；香港法律适用与香港法院非专属管辖条款继续保留。
- 2026-07-31：公开站翻译生成器原先每批 40 条，遇到执法请求指引等长篇法律文案会触发翻译服务 `400077 maximum request size exceeded`；批次已降为每批 10 条，后续长文多语言同步继续使用小批次，避免整次生成在写入前失败。
- 2026-07-31：Workbench `/app/` 内不展示深绿色全站页脚；协议、隐私、支付、退款和执法请求等公开法律入口只保留在公开官网页脚，工作台内通过实际业务流程中的协议入口访问。
- 2026-08-03：SEO 基线审计确认公开层本地可成功构建 456 个可索引 URL（24 种语言 × 19 页），每页已有独立 H1、title、description、canonical、hreflang 和 JSON-LD，`/app/` 保持 `noindex`。但默认 canonical 域名 `kali.xyaip.fun` 当日无法解析且未查到 Google 收录；正式 SEO 开始前必须先绑定可访问的正式域名，用 `SITE_URL` 生成一致的 canonical/sitemap/hreflang，再接入 Search Console 和 Bing Webmaster。
- 2026-08-03：多语言 SEO 审计发现所有 432 个非首页公开页的 `x-default` 都误指向英文首页 `/en/`，应指向对应英文 slug；现有多语言机器翻译中存在明显术语和语句质量问题，未完成市场选择和母语审校前不应一次性提交全部 24 种语言收录。
- 2026-08-03：SEO 索引边界改为可配置白名单，默认仅英文 `en` 进入 sitemap 并输出完整 hreflang；其他语言页保持可访问，但输出 `noindex` 且不进入 sitemap/hreflang，完成母语审校后再通过 `SEO_INDEXABLE_LOCALES` 逐个开放。`x-default` 固定指向同 slug 的默认索引语言；每次构建后自动校验 robots、canonical、hreflang、sitemap 和工作台 `noindex`。正式域名仍必须在部署环境设置 `SITE_URL`。
- 2026-08-03：用户确认正式域名为 `https://www.kaliai.fun`；Astro 站点、robots、sitemap、canonical、hreflang、JSON-LD 和 Open Graph 默认统一使用该 origin，部署环境仍可通过 `SITE_URL` 覆盖。
- 2026-08-03：文案生成对话中，返回 HTML 页面或成组 HTML 标签等异常内容时不得原样展示，流式过程一旦识别就终止展示，并按当前界面语言使用“文案迷路了”类轻松、文化中性的文案提示用户重新生成；每条用户消息都提供本地化“重新生成”按钮，点击后直接使用该条原文再次发送，生成中禁用以防止重复请求；用户消息支持长按回填输入框并提供复制按钮，系统完整回复也提供复制按钮，流式未完成内容不开放复制。
- 2026-08-03：SEO 主动提交采用两条路径：Google Search Console 管理 `https://www.kaliai.fun/`，Bing 等支持方使用 IndexNow；公开验证文件位于 `public/`，批量提交脚本为 `scripts/submit-indexnow.mjs`。Google `site:kaliai.fun` 当日仍可看到此前已收录的未审校多语言页面，这些页面继续保持 `noindex`，待母语审校后再逐步开放。
- 2026-08-04：Google Search Console 使用网址前缀资源 `https://www.kaliai.fun/`；所有权采用公开首页 HTML 标记验证，标记配置位于 `src/site/site-config.js`，构建后由 `scripts/check-seo-output.mjs` 自动检查，保持该标记可避免所有权失效。
- 2026-08-04：Google Search Console 已自动验证 `https://www.kaliai.fun/` 的所有权，并成功提交 `/sitemap.xml`。首次提交后列表可能短暂显示“无法抓取”；当日已确认正式地址对普通请求和 Googlebot User-Agent 均返回 `200 application/xml`，且 robots 允许搜索抓取，应先等待 Google 后台重试，不要为即时状态盲目改动正常配置。
- 2026-08-04：工作台文字转语音使用独立页面 `/app/?page=speech`，只显示当前用户/团队中已训练成功且有上游 `speakerId` 的克隆声音；创建、列表和详情轮询统一调用自有 `/api/ai-voice/tts` 接口，前端不暴露闪剪凭据或依赖供应商响应形状，便于后续切换到 xyaip.fun。
- 2026-08-04：文字转语音高曝光文案维护在 `scripts/localization-overrides.mjs` 并同步 24 个工作台语言包；当日自动翻译依赖的 Microsoft auth 端点返回 404，因此应用 curated overrides 完成本次本地化，不在失败后留下部分写入状态。
- 2026-08-04：文字转语音按预估秒数预扣积分，后端成功归档七牛后按实际秒数多退少补；前端任务解析需兼容顶层和 `speech` 对象中的 `estimated_seconds/actual_seconds/credits_charged/settlement_status`，只用持久化 `audio_url` 播放成品，不把 `provider_audio_url` 当长期资源。
- 2026-08-04：用户明确要求本项目后续不得修改后台代码；后台仓库 `/Users/yuerocky/Desktop/social-auto-upload-baijiahao/小程序后端` 视为只读。若前端需求依赖后台变更，只输出接口或改动需求，不直接编辑、提交或发布后台代码。
- 2026-08-08：英文界面术语按用户指定统一：`制作数字人` 使用 `Creating AI-generated avatars videos`，`热点追踪` 使用 `Hot Topics`；对应高曝光文案应写入翻译 override，避免重新生成语言包后回退。
- 2026-08-10：SEO 关键词调研与落地只作用于当前可索引的英文页面；Google 不使用 `meta keywords` 排名，因此实现以页面级 title、description 和结构化数据为主，关键词标签只作补充。其他语言完成母语关键词调研并开放索引后再分别配置，禁止直接复用英文词簇。
- 2026-08-10：账户中心的 Codex/MCP 连接统一复用网站普通用户 JWT：前端从 JWT `exp` 显示到期时间，刷新契约为 `POST /api/user/token/refresh`；正式 MCP 独立服务为 `https://mcp.kaliai.fun/mcp`，健康检查为 `https://mcp.kaliai.fun/health`，Worker 名为 `kalimcp-mcp`，普通用户在客户端使用 `KALIAI_TOKEN`。2026-08-11 已实测健康检查返回 200，无 Token 访问 MCP 返回 401 Bearer；真实用户工具调用仍待在有效 Token 环境验证。后台 MCP 初始化和工具执行必须复用现有用户 Token 校验中间件，后台仓库继续保持只读。
- 2026-08-11：Asset Studio 的个人形象和个人声音卡片统一显示训练状态：成功用绿色勾选，失败用红色警示，处理中和草稿保留中性标识；公共资产继续显示“公共”标识，不混用个人训练状态。
- 2026-08-12：邀请奖励的统一产品口径：被邀请用户完成积分充值后，邀请人获得该笔充值积分数量 20% 的奖励积分；对外文案不得表述为现金佣金、被邀请人折扣或被邀请人获得 20%。
- 2026-08-13：前期社媒获客的核心人群收窄为对内容结果负责的老板和业务操盘手；短视频内容先打“没时间拍、不会剪辑、人力/外包成本高、内容无法持续”等痛点，再用 Kali 的真实工作流程说明如何降低时间与制作门槛。每条约 10 秒、独立成立、无字幕，原则上只讲一个痛点和一个结果；邀请奖励单独做内容，不默认塞入每条产品视频。
- 2026-08-17：文案生成前端每次只请求一次 `/api/chat/stream`，并使用同步 `useRef` 锁阻止 React 状态更新前的重复提交；带 `【写前研究】` 的后端指令会内部执行“Flash 研究 + Pro 成文”两次模型请求，若产品要求单次模型调用，需在只读后端仓库中取消该两阶段路径。
- 2026-08-24：工作台新增独立“团队中心”入口；所有团队成员可查看，只有团队主账号可邀请和移除。未注册邮箱的初始密码只在添加成功后当次展示并提醒立即修改，手机号邀请保留待认领说明；移除成员仅解除团队关系，不删除账号、任务和历史数据。
- 2026-08-27：Asset Studio 的图片和视频上传先向只读后台申请 `/api/qiniu/direct-upload-token`，再由浏览器直传七牛并自动切换主、备用上传域名；令牌或直传链路不可用时回退到 API 源站 `/api/file/upload`，避免大文件经过站点 Worker 中转。团队授权视频使用可搜索、可收起的自定义下拉选择，不再平铺长列表。
- 2026-08-27：Asset Studio 资产库操作按状态收口：我的形象和我的声音只有成功记录可编辑名称与封面，只有失败记录可删除，处理中记录不可操作；公共形象和公共声音继续保持只读。编辑封面沿用统一文件上传链路，删除和更新均同时兼容本地记录 ID、业务 ID 与任务 ID。
- 2026-08-27：工作台“Packaging Presets”独立页统一管理团队视频包装预设，新增和编辑必须同时选择数字人、声音、视频包装和封面包装；默认状态依照后端契约允许多条同时为 true。该页与视频制作页共用 `/api/team-video-preset/*` 数据，避免存在两套预设。
- 2026-08-27：Packaging Presets 中的视频包装和封面包装选择器不能把首页 100 条当成全部数据；必须读取模板接口的 `sid/has_more/total` 分页信息，滚动到底自动传回 `sid` 加载下一页，并保留显式“加载更多”入口。
- 2026-08-29：用户认为当前公开官网视觉过于扁平，并从三版方向稿中选择“创作舞台”方向；公开首页采用深墨绿 Hero、前景工作台、浮动能力提示和浅色内容表面强化前中后景，其他公开页面保持原浅色体系。后续不要只给所有卡片统一加阴影，也不要改变现有薄荷绿、深墨绿、编辑感和业务信息架构。
- 2026-08-31：工作台新增独立 AI Video Lab（`/app/?page=ai-video`）：模型和价格动态读取 `/api/ai-video/models`，创建前通过 `/api/ai-video/quote` 重新试算整数积分并检查余额，再提交 `/api/ai-video/create`；任务与成片统一读取 `/api/ai-video/tasks` 和 `/api/ai-video/videos`，参考视频上传后自动读取时长用于计费，前端只使用七牛归档后的 `video_url`。页面覆盖 7 个模型的参数分支，并同步 24 种工作台语言。
- 2026-09-01：AI Video Lab 不保留手动“试算积分”按钮；用户停止修改有效参数约 600 毫秒后自动请求报价，并用请求序号忽略过期响应。创建任务前仍强制重新报价和校验余额，避免使用过期价格扣款。
- 2026-09-14：AI Video Lab 的成片详情和任务详情改为展示完整提示词并提供复制入口；生成类动作按“重试 / 编辑后重做 / 制作续集”区分，均先进入创建页确认、重新试算积分，不能在详情页直接提交或扣费。“重试”复用原提示词与全部可恢复配置，“编辑后重做”聚焦提示词修改，“制作续集”仅对成功成片显示，首版以当前成片作为参考视频进入可编辑的参考生视频路径。现有 `/api/team-notion/publish-video` 只接受 `video_production_tasks.id`，不得把 `generated_ai_videos.id` 直接传入，否则存在同号误发布风险；AI 成片发布使用专用 `/api/team-notion/publish-ai-video`。
- 2026-09-01：AI Video Lab 的参考音频支持从 `/api/ai-voice/list` 下拉选择当前用户/团队的克隆声音；必须分页取全，只展示训练成功且存在 `audio_url` 的记录，选中后把该 URL 写入 `reference_audio_urls`，并按 URL 去重。手动粘贴音频 URL 和本地上传入口继续保留。
- 2026-09-01：AI Video Lab 的指令区提供“AI 提示词助手”，打开专用“导演提示词助手”时保持原创建表单挂载；助手结合当前模型和生成规格输出单段可用提示词，结果下只显示“填入视频指令”，点击后返回并覆盖指令，其他模型、参数和参考素材保持不变。
- 2026-09-01：AI Video Lab 成片详情仅对已成功归档的成片显示“发布”；发布弹窗通过 `/api/team-notion/publish-ai-video` 提交本地 AI 成片 ID、必填标题、手动话题、发布账号与立即/定时时间。话题支持逗号、井号、分号或换行分隔并自动去重；账号必须使用 `/api/team-notion/publish-account` 返回的发布账号记录 ID。发布不改变 AI 任务成功状态，也不扣积分。
- 2026-09-02：创作助手列表中的“提示词助手”与 AI Video Lab 共用专用生成页；从助手生成结果点击“去 AI 工作坊”会进入创建视频页并填充提示词，从 AI Video Lab 打开提示词助手时保留原有模型、规格和参考素材。
- 2026-09-02：视频制作的共用素材选择器同时支持“素材库 / AI Video Lab / AI 图片”三个来源；AI 成片读取 `/api/ai-video/videos`，AI 图片读取 `/api/image-generation/images`，选中后统一转为现有图片或视频 URL 素材提交，无需改后台。
- 2026-09-02：AI Video Lab 成片库的视频预览按 `9:16` 竖屏比例展示，媒体使用完整适配而非居中裁切；桌面端提高为六列，并在中小屏逐级降列，兼顾完整画面与列表密度。
- 2026-09-02：AI Video Lab 已完成成片详情新增“包装视频”，进入独立“真人视频包装”制作页；固定读取 `scene=realMan` 的真人口播模板，通过 `/api/video/realman-broadcast/create`（兼容 `/api/video/production/realman-broadcast/create`）提交原成片、可选背景音乐和补充素材，不传字幕、介绍卡或数字人专用字段。Video Studio 增加 `scene=realMan` 的任务板块用于查看包装进度；未选音乐时由后台自动匹配。
- 2026-09-02：真人视频包装必须填写话题并选择封面图片；视频标题默认从 AI 提示词中识别第一句对白，不展示整段提示词，识别不到时回退为“AI 真人视频”且允许人工修改。封面图片支持本地 jpg/png/webp 或 `/api/image-generation/images` 的 AI 图片，封面模板读取 `/api/shanjian/cover-templates`，二者相互独立、可同时选择；图片提交顶层 `coverUrl` 与 `processRules.firstFrameCover.imageUrl`，模板提交 `coverTemplateId` 与 `processRules.firstFrameCover.templateId`，不可用模板预览图替代封面图片，话题通过顶层 `tags` 保存。
- 2026-09-03：AI Video Lab 新建视频默认选择 `seedance-2-mini`；默认模型键集中维护，接口返回模型顺序变化时仍优先保留 Mini，接口未提供 Mini 时才回退到可用列表第一项。
- 2026-09-03：真人视频包装的封面模板选择入口归入第 02 步“选择包装配置”，排列在真人口播模板之后、背景音乐之前；第 03 步只管理本地封面和 AI 图片，模板与图片各自预览、各自清除，选择其中一项不得覆盖另一项。
- 2026-09-03：Video Studio 的真人视频包装入口统一为“创建智能包装”；包装页源视频既可从 AI Video Lab 成片详情带入，也可本地上传 mp4/mov。本地视频先通过通用文件上传获得 URL，再复用原包装提交字段与后续流程。
- 2026-09-03：工作台信息架构收敛为“左侧高频创作导航 + 首页完整创作入口 + 右上角账户管理菜单”；积分与订单、团队中心、邀请奖励、包装预设和账户设置不再占用左侧导航，新模型上线通知放在首页 Hero 下方并直达 AI Video Lab。
- 2026-09-05：工作台新增独立发布中心 `/app/?page=publish`，统一支持本地文件、混剪成片、数字人成片和 AI Video Lab 成片四种来源，并配置标题、话题、团队发布账号与立即/定时发布。混剪和数字人复用 `/api/team-notion/publish-video`，AI 成片必须使用 `/api/team-notion/publish-ai-video`；本地上传完成真正发布仍需只读后台新增 `/api/team-notion/publish-uploaded-video`，同时现有视频发布接口需支持请求标题覆盖原任务标题，具体契约见 `docs/publish-center-backend-contract.md`。
- 2026-09-05：版本按用户明确要求从 `1.5.59` 切换到 `1.6.0`。发布中心只有在发布账号接口成功返回空列表时才展示发布软件下载与开源入口；账号接口失败时单独提示重载，不能误判为未配置。
- 2026-09-12：按当前产品要求，发布中心、视频详情和 AI Video Lab 的发布按钮在 Kali 发布接口成功后直接调用本机 5409 服务，顺序为 `/uploadFromUrl` 下载成片、`/getAccounts` 按发布账号名匹配启用账号、再按平台类型调用 `/postVideo`；Kali 成功但本地失败必须显示部分成功提示。启用直连后不得让原 n8n 流程再次处理同一条 Notion 待发布记录，避免重复发布；5409 仍禁止暴露公网。
- 2026-09-12：所有发布入口在创建 Kali 发布任务前先用 `/getAccounts?nocheck=1` 检测本地 5409 服务；未启动时中止提交并保留表单，显示启动提示、开源工具安装入口和“检测并继续发布”，检测成功后才继续，避免本地不可用时先产生云端待发布记录。
- 2026-09-12：数字人口播与混剪制作新增 `useBackgroundMusic/useCover` 开关，缺省均为 true；关闭后前端隐藏并跳过对应音乐或封面配置、校验和上传，草稿续作恢复显式布尔值。只读后台当前仍会强制随机开启音乐，需按 `docs/video-creator-optional-media-contract.md` 适配后关闭音乐才会真正影响成片。
- 2026-09-12：发布提交检测本地 5409 时，`/getAccounts` 必须同时携带 URL 编码后的所选发布账号名 `name` 与 `nocheck=1`；账号响应成功即关闭发布弹窗，并复用该批账号并发调用各平台 `/postVideo`，不再按账号 `status` 判断有效性。
- 2026-09-12：发布话题必须在提交瞬间生成唯一有序快照：移除话题内部空白、按首次出现顺序去重，并让页面预览、Kali 请求和本地 `/postVideo` 共用该数组；视频详情发布不可回退到任务旧 `tags`。只读后台仍会为“老陆”系列账号插入固定第三话题，Notion 若需完全一致还要单独调整该后台规则。
- 2026-09-30：发布账号只按名称自动关联，不保存或维护账号 ID 映射；发布中心、视频详情和 AI Video Lab 在创建 Kali 发布任务前通过 `/getAccounts?name=<账号名>&nocheck=1` 查找全部同名本机账号，没有同名已登录账号时阻断。工作台“发布设置”内置本机账号管理：`/getValidAccounts` 列表、`/login` 新增与重新登录、`/updateUserinfo` 改名、`/deleteAccount` 删除；重新登录成功后才删除旧记录。平台编号固定为 1 小红书、2 视频号、3 抖音、4 快手、5 TikTok、6 YouTube、7 X、8 Instagram、9 Facebook、10 支付宝生活号；十个平台全部使用本机浏览器登录，并必须在新增账号与重新登录入口中完整展示。
- 2026-09-30：所有本机发布服务的 fetch 请求统一使用 120 秒超时，包括账号检测、账号列表、账号维护、视频下载和发布接口。
- 2026-09-30：发布设置中的十类本机平台账号使用固定独立配色，配色只作用于平台类别标签。Kali 系统发布账号允许所有已登录团队成员新增，只有团队主账号可改名；前端已拆分新增与修改权限，列表接口的 `can_manage` 只控制修改。只读后台的 `POST /api/team-notion/publish-account/create` 当前仍限团队主账号，需按 `docs/publish-system-account-backend-contract.md` 调整；现有 `team_publish_accounts` 表无需迁移。
- 2026-09-13：工作台左侧主导航固定按“首页、热点、AI 助手、数字人视频、AI 视频工坊、数字人资产、文字转语音、AI 音乐、AI 图片、素材库、发布中心”排序；模板页从左侧导航移入右上角账号菜单，页面能力和路由保持不变。
- 2026-09-14：发布软件下载、安装说明和开源代码入口统一指向 [pabatiba89-sys/kali-publish](https://github.com/pabatiba89-sys/kali-publish)。Kali Publish 默认监听本机 `127.0.0.1:5409`，系统账号继续只按名称关联本机平台账号，服务不得直接暴露公网。
- 2026-09-14：发布中心的 Kali Publish 开源说明固定显示在主要操作区上方；系统发布账号为空时引导进入“发布设置”，不再把开源说明塞进账号选择区。本机服务未启动或本机账号为空时，发布设置的本机账号管理区也必须展示同一开源下载入口。
- 2026-09-26：Music Studio “风格补充”输入框不在前端设定字符数上限；实际生成仍受上游音乐模型对完整 `style` 字段的限制。
- 2026-10-22：文案生成不再使用固定 2 分钟总时限；请求只在连续 10 分钟没有任何服务器数据时中止，每次收到响应头或流式数据均重新计时；恢复历史记录时不展示 HTML 错误页。Cloudflare 等网关已经返回错误时会立即结束，不受该前端等待时限影响。
- 2026-10-26：用户将公开官网主定位调整为“打造个人 IP 与企业品牌，用 AI 放大影响力与长期价值”，完整主线为热点、文案、数字人或 AI 视频、智能剪辑、多平台发布，并提供 MCP/API；此定位取代此前仅以小型团队数字人口播获客的主诉求。24 种官网语言统一表达，外语的个人 IP 按当地个人品牌术语处理。用户指定参考 onmeai.cn 的静态展示效果，并确认发布能力先按已核实的平台编写；参考方式与事实边界见 docs/brand-positioning.md。
- 2026-10-27：用户纠正官网参考效果的验收标准：必须有鼠标悬浮响应和有节奏的自动变化，不能只调整静态布局与文案。首页动态展示需在无鼠标操作时也能演示，手机可观看和手动切换；同时保留暂停、离屏停止与减少动态效果偏好的适配。
- 2026-10-27：用户要求公开官网去掉“流程示意”等展示提示，以及类似的创作示意图、工作台预览、迭代批次和截图占位等内部制作说明；官网应面向访客表达产品价值与实际操作，必要的费用、授权和使用条件继续保留。
- 2026-10-27：Google SEO 持续增长以英文已审核页为唯一可收录范围；新增内容必须匹配独立搜索意图、提供完整信息并从首页或页脚获得内链，同时维护 BreadcrumbList、准确 `lastmod` 和每周线上巡检；未完成母语质量审核的其他语言不得因“全站推广”而批量放开索引。

- 2026-10-28：文案生成的流式展示不再以“标题/歌名”标签作为启动条件，普通正文与视频提示词也必须收到即展示；此规则取代 2026-07-29 的标签门槛，显式思考事件和异常 HTML 过滤继续保留。

- 2026-10-28：用户确认文案服务端超时为 5 分钟；已核对只读后台的上游读取超时为 300 秒，前端按连续 5 分钟无数据中止，取代 2026-10-22 的 10 分钟规则。504 等 HTTP 错误必须先于正文解析处理，错误消息入口也要过滤 HTML，不能将错误页尾部当作错误原因展示。

- 2026-10-29：用户取消“喀理 + 亿秀”的双品牌，对外统一中文“喀理”、其他语言“Kali”；历史 API 域名、存储键和静态资源路径保留兼容。工作台热点仅在简体/繁体中文显示，外语首页、导航和工作流均不提供热点入口。菜单改为 AI 智能体、数字人口播、Seedance、AI 音乐、AI 图片，数字人资产紧邻空镜素材上方；AI 入口带可适配减少动画偏好的火焰标识。
- 2026-10-29：创作大屏只统计当前账号/团队可见的成功成品，每日视频目标至少 3 个；未达标突出显示，统计不可用时不判定未达标。现有接口缺少可靠完成时间，因此今日暂按作品创建日期统计并明示口径，不能用可变的 updated_at 冒充完成时间；精确完成日期与服务端汇总需求见 docs/production-dashboard-contract.md，后台继续只读。

- 2026-10-29：用户要求工作台首页以“数据大屏 -> 功能入口”为主，取代此前大幅宣传口号、模型公告、流程条与首页热点榜的多层结构。口号缩进大屏标题区，表达持续创作与品牌价值；动态效果沿用官网的自动节奏、悬浮响应、暂停、离屏停止与减少动画偏好，动画数字只能使用真实统计值。热点仍仅在简体/繁体中文入口显示。

- 2026-10-29：用户提供正式统计契约后，大屏及报表统一使用 `/api/statistics/options` 与 `/api/statistics/dashboard`，替代前端扫描多个列表的临时方案。按 options 的英文 value 传参，七类资产、团队/个人成员、日期范围和分组共用口径；累计取 total_count，期间取 period_count，JSON code 错误不能当成零。日期统一北京时间，历史报表与每日 3 个视频目标分别取数，不能用历史期间产量判定今日达标；仍按 created_at 归日且资产/团队变动会影响历史结果。

- 2026-10-29：用户否定左侧导航的橙色火焰视觉；侧栏 AI 入口改用小号薄荷绿光点与轻微呼吸动效，避免具象火焰、厚重填色和旋转摆动。此调整覆盖此前侧栏火焰要求。

- 2026-10-29：用户指出数据大屏与工作台主色调不一致；大屏统一复用全局 paper/paper-soft/mint/ink/green/line 颜色变量，使用浅薄荷表面、深绿文字和轻边框，不再使用独立深色大屏皮肤。未达每日目标以薄荷底、加粗绿色边框及轻微呼吸突出，避免橙棕色整块提醒。

- 2026-10-29：用户要求数据大屏取消每分钟自动更新，改为手动刷新。首次进入/登录与切换筛选仍正常加载；常驻页面及返回前台不自动请求统计。跨日时点击刷新或修改筛选才更新北京时间基准日期，展示日期与已加载数据保持一致；保留动效但不让动效触发数据刷新。

- 2026-10-29：用户要求大屏下方增加四段制作流程：“文案 -> 数字人 / AI 视频 / 音乐 / 图片（四选一） -> 智能剪辑 -> 自动发布”，位于通用功能入口上方；环节可点击，文案进入智能体、数字人进入口播制作，其他创作方式进入对应工作室，智能剪辑进入素材成片 Pro，自动发布进入发布中心。流程仅作导航与轻动效，不在首页自动生成、扣费或发布，也不恢复大屏定时刷新。

- 2026-10-29：用户明确要求全部 24 种语言、全部公开页面及工作台进入收录范围，取代此前仅英文索引及工作台 noindex 的约定。工作台收录公开功能入口与说明，账号、团队、资产和订单数据仍受原登录权限保护；新增功能入口需同步路由、可抓取正文、canonical、hreflang、站点地图及验收。
- 2026-10-29：线上 robots.txt 曾由 Cloudflare Bot Preference Sync 注入 Baiduspider、KimiBot 等全站禁止规则，源代码中的 Allow 无法说明边缘最终响应正常。已在域名 AI Crawl Control / Signals 关闭该同步，并实测 www 主站恢复允许百度与 Kimi 抓取；后续巡检必须检查最终响应中的特定爬虫规则。

- 2026-10-29：用户要求小程序购买弹窗提供切换繁体中文或英文的网页支付入口；支付分流现改为仅简体中文使用微信小程序，繁体中文与其他语言使用网页美元支付，取代此前简繁中文都走小程序及人民币展示的约定。切换按钮仅关闭弹窗、切换语言并展示新价格，不自动创建订单或发起支付；支付宝、银行卡等实际可用方式以支付页面为准。

- 2026-10-29：用户指出工作台底部的收录说明、功能入口和全语言链接堆叠杂乱；底部需保持紧凑，说明与功能入口、语言列表默认折叠并分组展示，保持可抓取的真实文本和链接。边距必须与侧栏展开、收起及手机布局一致，避免被固定侧栏遮挡。
