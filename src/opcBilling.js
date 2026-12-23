import { opcpay } from 'opcpay';
const json = (body, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'private, no-store' },
});

export async function accountId(request, origin) {
  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return null;
  const res = await fetch(origin + '/api/user/info', {
    headers: { Authorization: authorization }, redirect: 'error', signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  const payload = await res.json();
  const id = payload.data?.user?.id;
  return [0, 200].includes(Number(payload.code)) && (typeof id === 'string' || Number.isSafeInteger(id)) && id
    ? String(id) : null;
}

export async function opcBilling(request, env, origin) {
  const url = new URL(request.url);
  const purchase = url.pathname === '/api/opcpay/purchase';
  if (!purchase && url.pathname !== '/api/opcpay/account') return json({}, 404);
  if (request.method !== (purchase ? 'POST' : 'GET')) return json({}, 405);
  if (!env.opcpay_api_key) return json({ message: '支付服务尚未配置' }, 503);
  try {
    const id = await accountId(request, origin);
    if (!id) return json({ message: '请先登录' }, 401);
    const pay = new opcpay({ apiKey: env.opcpay_api_key });
    const [flags, product] = await Promise.all([pay.capabilities(), pay.product()]);
    const caps = flags.capabilities || {};
    if (!caps.entitlement_query || product.capability_status !== 'ENABLED') return json({}, 503);
    const options = product.charging_options.filter(o => o.billing_mode === 'QUANTITY' && o.quota_unit === 'POINT');
    const enabled = Boolean(caps.purchase_entry && caps.consumption && env.OPC_FULFILLMENT_READY === 'true' && env.OPC_PURCHASES);
    if (!purchase) {
      const access = await pay.access(id, 1);
      return json({ data: { remaining: access.remaining ?? null, options, enabled } });
    }
    if (!enabled) return json({ message: '支付宝购买暂未开放' }, 503);
    const { sku, action, locale } = await request.json();
    if (!options.some(o => o.sku_id === sku) || !/^[0-9a-f-]{36}$/i.test(action || '')) return json({}, 400);
    const store = env.OPC_PURCHASES.get(env.OPC_PURCHASES.idFromName(JSON.stringify([id, action])));
    const host = url.hostname === 'kaliai.fun' ? 'kaliai.fun' : 'www.kaliai.fun';
    const callback = `https://${host}/app/${locale === 'zh-TW' ? 'zh-tw' : 'zh-cn'}/billing/`;
    return store.fetch('https://internal/purchase', { method: 'POST', body: JSON.stringify({ id, sku, callback }) });
  } catch {
    return json({ message: '支付服务暂时不可用，请稍后重试' }, 503);
  }
}

// One durable object per user action. Persist the exact payload before contacting the provider.
export class OpcPurchase {
  constructor(state, env) { this.storage = state.storage; this.env = env; }
  async fetch(request) {
    const { id, sku, callback } = await request.json();
    const intent = this.storage.transactionSync(() => {
      const kv = this.storage.kv;
      if (!kv.get('intent')) kv.put('intent', {
        user_id: id, sku_id: sku, idempotency_key: crypto.randomUUID(),
        callback_url: callback,
      });
      return kv.get('intent');
    });
    if (intent.user_id !== id || intent.sku_id !== sku) return json({}, 409);
    const result = await new opcpay({ apiKey: this.env.opcpay_api_key }).purchase({
      userId: intent.user_id, skuId: intent.sku_id, idempotencyKey: intent.idempotency_key, callbackURL: intent.callback_url,
    });
    if (result.status !== 'READY' || result.idempotency_key !== intent.idempotency_key ||
        !result.purchase_url?.startsWith('https://')) return json({ message: '购买入口待确认，请重试' }, 503);
    return json({ data: { url: result.purchase_url } });
  }
}
