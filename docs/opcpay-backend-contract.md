# 中文账单页接入一人付

## 商户配置

在可读取服务端密钥的 Node.js 18+ 环境设置 opcpay_api_key，执行以下只读检查。记录收费模式、可售 SKU、价格、权益数量、单位和能力开关。商户配置核实后再开启对应购买入口。

```sh
node node_modules/opcpay/index.mjs capabilities
node node_modules/opcpay/index.mjs product
```

## 业务后台需要提供的接口

| 操作 | 服务端行为 |
| --- | --- |
| 查询套餐和权益 | 从已验证登录态取得稳定用户 ID，调用 product 和 access。只返回展示所需字段，接口异常与无额度分别处理。 |
| 创建购买入口 | 服务端验证 SKU 属于当前可售套餐，保存用户、业务编号、SKU 和固定回跳地址，再调用 purchase。重复点击、超时重试复用原记录和全部原参数。 |
| 返回账单页 | 重新读取权益。只有 transaction_query 开放时才按原用户与原业务编号查验单笔交易状态，UNKNOWN 显示待确认，轮询间隔至少 15 秒。 |
| 消耗与交付 | 由业务后台根据任务类型确定数量。同一任务固定一种计费来源，避免站内积分和一人付同时扣减。买断或时长模式检查 ALLOW 且 access_granted 为真；次数或积分模式先持久化任务和核销号，再调用 consume。 |
| 恢复未完成任务 | 超时或 UNKNOWN 时按原编号调用 consumption，对照已保存的用户、请求号、数量和单位。仅在 SUCCEEDED 且 confirmed 为真并匹配原请求后交付。以唯一任务号和事务保存核销回执与待交付任务；交付失败只重试同一任务。 |

中文账单页沿用现有支付入口和布局。一人付套餐按商户返回的单位展示，不能直接套用站内积分包的价格或把回跳当作到账。额度不足时展示可用套餐和支付宝购买入口。

## 独立站部署

账单页的「其他支付方式」在简体和繁体中文下显示。Worker 在 /api/opcpay/account 验证原站登录身份，然后通过服务端 SDK 查询可售积分包和一人付余额。购买意图按账号和操作编号持久化到 OPC_PURCHASES。/api/opcpay/purchase 只接收 SKU 和操作编号，不接受浏览器提供的用户 ID、价格或回跳地址。

生产密钥通过 wrangler secret put opcpay_api_key 的交互提示设置。本地用 wrangler dev 和忽略提交的 .dev.vars 测试 Worker。业务后台完成同任务单一扣费来源、幂等核销与交付恢复的联调后，才在 Worker 环境设置 OPC_FULFILLMENT_READY=true。默认仅可查看套餐和余额。
