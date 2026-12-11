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
export function normalizeRemixTopics(value) {
  const tags = String(value || '').split(/[\s#＃,，、;；]+/u).filter(Boolean);
  return [...new Set(tags)].map((tag) => '#' + tag).join(' ');
}
export function remixDraftFields(record) {
  const raw = String(record.title || '');
  const tags = raw.match(/#[\p{L}\p{N}_]+/gu) || [];
  return { ...record, title: raw.replace(/#[\p{L}\p{N}_]+/gu, '').replace(/\s+/g, ' ').trim().slice(0, 80),
    topic: record.topic ?? normalizeRemixTopics(tags.join(' ')) };
}
export function remixVideoDraft(text, title, topic) {
  const script = String(text).trim();
  if (!script || script.length > 3600) throw new Error('文案需为 1–3600 字，请先校对。');
  const fields = remixDraftFields({ title, topic });
  return { source: 'video-remix', productionType: 'oral', title: String(fields.title || script.split(/[\n。！？.!?]/u)[0]).slice(0, 80), script, content: script, topic: normalizeRemixTopics(fields.topic), createdAt: Date.now() };
}

export const remixPlatforms = { douyin: '抖音', kuaishou: '快手', tiktok: 'TikTok', youtube: 'YouTube' };
export function remixStage(record) {
  if (record.status === 'succeeded') return '提取完成';
  if (record.status === 'failed') return '提取失败';
  return ({ queued: '等待处理', claimed: '正在解析视频…', submitting: '正在提交识别任务…', recognizing: '正在识别字幕…' })[record.stage] || '正在提取文案…';
}
export function mergeRemixHistory(items, saved) {
  const cloud = items.filter((r) => r && typeof r.task_id === 'string').map((r) => {
    const local = saved.find((item) => item.id === r.task_id);
    return remixDraftFields({ ...local, id: r.task_id, kind: 'link', status: r.status, stage: r.stage,
      sourceUrl: r.source_url, errorMsg: r.error_msg || '',
      title: String(local?.dirty ? local.title : r.edited_title ?? r.title ?? r.platform ?? ''),
      topic: local?.dirty ? local.topic : r.edited_topic ?? local?.topic,
      text: local?.dirty ? local.text : r.edited_text ?? r.transcript ?? '', original: r.transcript || '',
      sourceKey: local?.sourceKey || '', createdAt: r.created_at });
  });
  return [...cloud, ...saved.filter((r) => !cloud.some((remote) => remote.id === r.id) && (r.kind !== 'link' || r.status === 'processing' || r.dirty))].slice(0, 20);
}

// Heartbeat comments keep the request alive; only a result event is completion.
export async function readRemixStep(response, onChunk = () => {}) {
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.msg || body.message || '任务进度暂未确认，请在记录中继续查询。');
  }
  if (!response.headers.get('content-type')?.includes('text/event-stream')) {
    const body = await response.json();
    if (body.code !== 200 || !body.data?.task_id) throw new Error('任务进度暂未确认，请在记录中继续查询。');
    return body.data;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      onChunk();
      buffer = (buffer + decoder.decode(value, { stream: true })).replace(/\r\n/g, '\n');
      if (buffer.length > 1024 * 1024) throw new Error('任务进度暂未确认，请在记录中继续查询。');
      let boundary;
      while ((boundary = buffer.indexOf('\n\n')) >= 0) {
        const block = buffer.slice(0, boundary); buffer = buffer.slice(boundary + 2);
        const type = block.split('\n').find((line) => line.startsWith('event:'))?.slice(6).trim();
        if (type !== 'result' && type !== 'error') continue;
        const data = block.split('\n').filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trimStart()).join('\n');
        const payload = JSON.parse(data);
        if (type === 'error') throw new Error(payload.message || '任务进度暂未确认，请在记录中继续查询。');
        if (!payload?.task_id) throw new Error('任务进度暂未确认，请在记录中继续查询。');
        return payload;
      }
    }
    throw new Error('任务进度暂未确认，请在记录中继续查询。');
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
}


export const remixUnavailableReasons = {
  platforms_not_configured: '请在后台 config/config.py 中配置 VIDEO_REMIX_PLATFORMS。',
  ffmpeg_missing: '后台缺少视频处理组件 FFmpeg。',
  ffprobe_missing: '后台缺少视频信息组件 FFprobe。',
  yt_dlp_missing: '后台缺少视频下载组件 yt-dlp。',
  storage_not_configured: '后台音频存储尚未配置完成。',
  worker_unavailable: '后台仍使用独立任务进程模式，请切换为 Web 模式。',
};
