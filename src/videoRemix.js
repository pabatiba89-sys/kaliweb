// Share-page URLs are resolved by the server, never fetched as media in the browser.
export function parseVideoShare(text) {
  const links = String(text).match(/https?:\/\/[^\s<>"“”]+/gi) || [];
  if (links.length !== 1) throw new Error('请粘贴包含一个视频链接的分享文字。');
  const url = new URL(links[0].replace(/[，。！？、；）》）]+$/u, ''));
  const domains = { douyin: ['douyin.com', 'iesdouyin.com'], kuaishou: ['kuaishou.com', 'gifshow.com'], tiktok: ['tiktok.com'], youtube: ['youtube.com', 'youtu.be'] };
  const platform = Object.entries(domains).find(([, hosts]) => hosts.some((host) => url.hostname === host || url.hostname.endsWith('.' + host)))?.[0];
  if (!platform || url.username || url.password || url.port) throw new Error('请选择抖音、快手、TikTok 或 YouTube 视频链接。');
  return { url: url.href, platform };
}
export function remixTranscript(data) {
  if (typeof data?.transcript === 'string' && data.transcript.trim()) return data.transcript.trim();
  if (typeof data?.text === 'string' && data.text.trim() && !/<(?:html|body|script|!doctype)/i.test(data.text)) return data.text.trim();
  if (!Array.isArray(data?.subtitle)) return '';
  return data.subtitle.map((entry) => typeof entry?.text === 'string' ? entry.text : '').join('').trim();
}
export function remixVideoDraft(text, title) {
  const script = String(text).trim();
  if (!script || script.length > 3600) throw new Error('文案需为 1–3600 字，请先校对。');
  return { source: 'video-remix', productionType: 'oral', title: String(title || script.split(/[\n。！？.!?]/u)[0]).slice(0, 80), script, content: script, topic: '', createdAt: Date.now() };
}
