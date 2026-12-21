# Muse Video 2.0 接入清单

[官方接口](https://docs.kie.ai/market/muse/video-2-0)

- 在 Flask 的 utils/ai_video.py 增加模型和独立报价分支。GET /api/ai-video/models 返回 key 为 muse/video-2-0、name 为 Muse Video 2.0 的模型。完成联调再开放。
- POST /api/ai-video/quote 和 /create 共用校验。接收 model、mode、prompt、ratio、duration 及下方素材字段。校验提示词 1–32000 字、时长 4–30 整秒、比例 9:16、16:9、1:1、4:3、3:4、21:9 或 auto、素材地址及编号。720p 有声。按后台定价规则设置积分，报价和扣费共用计算逻辑。
- text-to-video 无素材。image-to-video 使用 reference_images 第一张。reference-to-video 接收 reference_images、reference_videos、reference_audios，分别最多 20、5、5 项。extend 只传 previous_video。拒绝不匹配的编号和非公开 URL。
- Kie POST /api/v1/jobs/createTask 的 model 为 muse/video-2-0，input 只传 prompt、duration、ratio 和当前素材字段。mode 留在本地。复用服务端鉴权、回调、任务查询、结果归档及失败退款，禁止把密钥发给浏览器。
- 验收覆盖四种模式、余额不足、非法素材、重复回调、任务失败退款和从历史记录重新制作。
