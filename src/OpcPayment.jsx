import React, { useEffect, useRef, useState } from 'react';
import { apiFetch } from './api.js';

export default function OpcPayment({ language }) {
  const [open, setOpen] = useState(false);
  const [account, setAccount] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const traditional = language === 'zh-TW';
  const unavailable = traditional ? '暫時無法查詢，請稍後重試。' : '暂时无法查询，请稍后重试。';
  useEffect(() => {
    if (!open) return;
    let active = true;
    setError('');
    setAccount(null);
    apiFetch('/api/opcpay/account', { timeoutMs: 30000 }).then(result => {
      if (!active) return;
      if (result.ok) setAccount(result.data);
      else setError(result.authMissing ? (traditional ? '請先登入。' : '请先登录。') : unavailable);
    });
    return () => { active = false; };
  }, [open, unavailable]);

  async function buy(sku) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const key = 'opc.purchase.' + sku;
      const action = sessionStorage.getItem(key) || crypto.randomUUID();
      sessionStorage.setItem(key, action);
      const result = await apiFetch('/api/opcpay/purchase', {
        method: 'POST', body: { sku, action, locale: language }, timeoutMs: 45000,
      });
      if (!result.ok || !result.data?.url?.startsWith('https://')) throw new Error();
      sessionStorage.removeItem(key);
      window.location.assign(result.data.url);
    } catch {
      setError(traditional ? '購買入口暫時無法開啟，請重試。' : '购买入口暂时无法打开，请重试。');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return <details onToggle={e => setOpen(e.currentTarget.open)}>
    <summary className="billing-text-button">{traditional ? '其他付款方式' : '其他支付方式'}</summary>
    <h3>{traditional ? '支付寶 · 一人付' : '支付宝 · 一人付'}</h3>
    <div role="status">{error || (!account && (traditional ? '查詢中…' : '查询中…'))}</div>
    {account && <>
      <p>{traditional ? '一人付積分餘額' : '一人付积分余额'} · {account.remaining ?? '—'}</p>
      {account.options.map(plan => <div className="billing-plan-card" key={plan.sku_id}>
        <strong>{plan.display_name}</strong><span>{plan.quota_amount} {traditional ? '積分' : '积分'}</span>
        <b>{plan.currency} {plan.price}</b>
        {account.enabled && <button type="button" disabled={busy} onClick={() => buy(plan.sku_id)}>{traditional ? '支付寶購買' : '支付宝购买'}</button>}
      </div>)}
      {!account.enabled && <small>{traditional ? '此付款方式暫未開放購買。' : '此支付方式暂未开放购买。'}</small>}
    </>}
  </details>;
}
