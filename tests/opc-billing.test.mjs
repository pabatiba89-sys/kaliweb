import assert from 'node:assert/strict';
import test from 'node:test';
import { opcBilling, OpcPurchase } from '../src/opcBilling.js';

const request = (path, body) => new Request('https://kaliai.fun/api/opcpay/' + path, {
  method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer fixture' },
  body: body && JSON.stringify(body),
});

test('account uses the verified user and checkout stays closed until fulfillment is ready', async t => {
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url.endsWith('/info')) return Response.json({ code: 200, data: { user: { id: 25 } } });
    if (url.endsWith('/capabilities')) return Response.json({ capabilities: {
      entitlement_query: true, purchase_entry: true, consumption: true,
    } });
    if (url.endsWith('/product')) return Response.json({ capability_status: 'ENABLED', charging_options: [] });
    assert.ok(url.endsWith('/access'));
    assert.deepEqual(JSON.parse(init.body), { user_id: '25', amount: 1 });
    return Response.json({ remaining: 12 });
  });
  const env = { opcpay_api_key: 'fixture' };
  const account = await opcBilling(request('account?user_id=999'), env, 'https://auth.test');
  assert.deepEqual((await account.json()).data, { remaining: 12, options: [], enabled: false });
  assert.equal((await opcBilling(request('purchase', {}), env, 'https://auth.test')).status, 503);
});

test('purchase retries use the persisted provider parameters after a lost response', async t => {
  const records = new Map();
  const storage = { transactionSync: fn => fn(), kv: {
    get: k => records.get(k), put: (k, v) => records.set(k, v),
  } };
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (_, init) => {
    calls.push(JSON.parse(init.body));
    if (calls.length === 1) throw new Error('timeout');
    return Response.json({ status: 'READY', idempotency_key: calls[0].idempotency_key, purchase_url: 'https://example.com/pay' });
  });
  const attempt = sku => new OpcPurchase({ storage }, { opcpay_api_key: 'fixture' })
    .fetch(request('purchase', { id: '25', sku, callback: 'https://kaliai.fun/app/zh-cn/billing/' }));
  await assert.rejects(attempt('one'));
  assert.equal((await attempt('two')).status, 409);
  assert.equal((await attempt('one')).status, 200);
  assert.deepEqual(calls[0], calls[1]);
});
