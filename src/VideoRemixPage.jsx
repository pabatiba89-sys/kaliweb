import { useEffect, useRef, useState } from 'react';
import { FileVideo, RefreshCw, Video, Bot, Link } from 'lucide-react';
import { apiFetch, getAccessToken, uploadFile } from './api.js';
import { extractVideoAudio, VIDEO_AUDIO_MAX_BYTES } from './videoAudio.js';
import { parseVideoShare, remixTranscript, remixVideoDraft } from './videoRemix.js';
import { translateStatic, useLocaleCatalog } from './i18n';
import { remixEnglish } from './videoRemixCopy.js';
import './videoRemix.css';

export default function VideoRemixPage({ authVersion, language, onLogin, onMakeVideo, onRewrite, getUploadedUrl }) {
  const catalog = useLocaleCatalog(language);
  const t = (text) => translateStatic(text, language, catalog) !== text ? translateStatic(text, language, catalog) : language === 'zh-CN' ? text : remixEnglish[text] || text;
  const token = getAccessToken();
  const [scope, setScope] = useState('');
  const [records, setRecords] = useState([]);
  const [share, setShare] = useState('');
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState('link');
  const [caps, setCaps] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [draft, setDraft] = useState({ text: '', title: '', original: '', id: '' });
  const [speechLanguage, setSpeechLanguage] = useState(['zh-CN', 'en-US', 'ja-JP', 'ko-KR', 'es-MX'].includes(language) ? language : 'en-US');
  const alive = useRef(0);
  const lock = useRef(false);
  const currentRecords = useRef([]);
  const requestKeys = useRef(new Map());
  const uncertain = useRef(new Set());
  const input = useRef(null);
  const editTimer = useRef(null);
  const cloudEdits = useRef(new Map());
  useEffect(() => {
    const generation = ++alive.current;
    setScope(''); setRecords([]); currentRecords.current = []; setDraft({ text: '', title: '', original: '', id: '' }); setError(''); setBusy(''); setFile(null); setShare('');
    lock.current = false;
    if (token) crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)).then(async (hash) => {
      if (alive.current !== generation) return;
      const key = 'kali-remix-' + Array.from(new Uint8Array(hash)).map((v) => v.toString(16).padStart(2, '0')).join('');
      let saved = [];
      try { saved = JSON.parse(localStorage.getItem(key) || '[]'); } catch { /* corrupted browser storage */ }
      saved = Array.isArray(saved) ? saved.filter((r) => r?.id && typeof r.text === 'string').slice(0, 20) : [];
      const remote = await apiFetch('/api/video-remix/tasks', { timeoutMs: 10000 });
      if (alive.current !== generation) return;
      if (remote.ok && Array.isArray(remote.data?.items)) {
        const cloud = remote.data.items.map((r) => ({ ...(saved.find((local) => local.id === r.task_id && local.dirty) || {}), id: r.task_id, kind: 'link', status: r.status,
          sourceUrl: r.source_url, errorMsg: r.error_msg || '', title: saved.find((local) => local.id === r.task_id && local.dirty)?.title || r.edited_title || r.title || r.platform,
          text: saved.find((local) => local.id === r.task_id && local.dirty)?.text ?? r.edited_text ?? r.transcript ?? '', original: r.transcript || '',
          sourceKey: '', createdAt: r.created_at }));
        saved = [...cloud, ...saved.filter((r) => r.kind !== 'link')].slice(0, 20);
      }
      currentRecords.current = saved; setRecords(saved); setScope(key);
      const latest = saved.find((r) => r.status !== 'processing' && r.text);
      if (latest) setDraft({ ...latest });
    });
    apiFetch('/api/video-remix/capabilities', { auth: false }).then((r) => { if (alive.current === generation) setCaps(r.ok && Array.isArray(r.data?.platforms) ? r.data : { platforms: [] }); });
    return () => {
      alive.current++;
      clearTimeout(editTimer.current);
      cloudEdits.current.clear();
    };
  }, [authVersion, token]);

  function editDraft(patch) {
    const next = { ...draft, ...patch, id: draft.id || 'local-' + crypto.randomUUID(), status: 'succeeded', dirty: true };
    setDraft(next); if (scope) save(next);
    if (next.kind === 'link' && scope) {
      cloudEdits.current.set(next.id, { edited_text: next.text, edited_title: next.title.slice(0, 80) });
      clearTimeout(editTimer.current);
      const generation = alive.current;
      editTimer.current = setTimeout(async () => {
        const body = cloudEdits.current.get(next.id);
        cloudEdits.current.delete(next.id);
        const result = await apiFetch('/api/video-remix/tasks/' + encodeURIComponent(next.id), { method: 'PATCH', body });
        if (generation === alive.current && result.ok) {
          const current = currentRecords.current.find((r) => r.id === next.id);
          if (current?.text === body.edited_text && current?.title === body.edited_title) save({ ...current, dirty: false });
        }
        if (generation === alive.current && !result.ok) setError('校对稿已保存在本机，云端保存失败，请稍后重试。');
      }, 700);
    }
  }
  function save(record) {
    const next = [record, ...currentRecords.current.filter((r) => r.id !== record.id)].slice(0, 20);
    currentRecords.current = next; setRecords(next);
    try { localStorage.setItem(scope, JSON.stringify(next)); } catch { setError('浏览器未能保存记录，请复制文案留存。'); }
  }
  async function query(record, generation) {
    const path = record.kind === 'link' ? '/api/video-remix/tasks/' : '/api/shanjian/asr/';
    for (let n = 0; n < 40 && generation === alive.current; n++) {
      const r = await apiFetch(path + encodeURIComponent(record.id), { params: n % 5 === 4 ? { refresh: 1 } : {}, timeoutMs: 23000 });
      if (generation !== alive.current) return;
      if (!r.ok) throw new Error(r.message || '暂时无法查询，请稍后继续查询。');
      if (r.data?.status === 'failed') {
        if (record.sourceKey) { localStorage.removeItem(scope + ':request:' + record.sourceKey); requestKeys.current.delete(record.sourceKey); }
        save({ ...record, status: 'failed', errorMsg: r.data.error_msg || '' }); throw new Error(r.data.error_msg || '文案提取失败，请重试。'); }
      if (r.data?.status === 'succeeded') {
        const text = remixTranscript(r.data);
        if (!text) { save({ ...record, status: 'failed' }); throw new Error('未识别出人声文案，请检查视频或手动粘贴文案。'); }
        const next = { ...record, text: r.data.edited_text ?? text, original: text, title: r.data.edited_title || r.data.title || record.title, status: 'succeeded' };
        save(next); setDraft({ ...next }); return;
      }
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
    if (generation === alive.current) throw new Error('任务仍在处理，稍后可在记录中继续查询。');
  }
  async function run(resume) {
    if (!token) { onLogin(); return; }
    if (!scope || lock.current) return;
    const generation = alive.current;
    lock.current = true; setBusy('正在提取文案…'); setError('');
    try {
      const sourceKey = resume ? resume.sourceKey : mode === 'link' ? parseVideoShare(share).url + ':' + speechLanguage : [file?.name, file?.size, file?.lastModified, speechLanguage].join(':');
      let record = resume || currentRecords.current.find((entry) => entry.sourceKey === sourceKey && entry.status === 'processing');
      if (!record) {
        if (uncertain.current.has(sourceKey)) throw new Error('提交未确认，请先检查已有记录，避免重复扣费。');
        let body, path, kind, title;
        if (mode === 'link') {
          const parsed = parseVideoShare(share);
          if (!caps?.platforms.includes(parsed.platform)) throw new Error('此平台的链接提取暂未开放，请上传视频或粘贴文案。');
          if (!requestKeys.current.has(sourceKey)) {
            const storageKey = scope + ':request:' + sourceKey;
            let key = localStorage.getItem(storageKey);
            if (!key) { key = crypto.randomUUID(); localStorage.setItem(storageKey, key); }
            requestKeys.current.set(sourceKey, key);
          }
          body = { source_url: parsed.url, language: speechLanguage, idempotency_key: requestKeys.current.get(sourceKey) };
          path = '/api/video-remix/tasks'; kind = 'link'; title = parsed.platform;
        } else {
          if (!file || file.size > VIDEO_AUDIO_MAX_BYTES) throw new Error('请选择不超过 100 MB 的 MP4 或 MOV 视频。');
          setBusy('正在提取音频…');
          const audio = await extractVideoAudio(file);
          if (generation !== alive.current) return;
          setBusy('正在上传识别用音频…');
          const uploaded = await uploadFile(new File([audio.blob], 'remix-audio.wav', { type: 'audio/wav' }), { source: 'video-remix' });
          if (generation !== alive.current) return;
          const audioUrl = uploaded.ok && getUploadedUrl(uploaded);
          if (!audioUrl) throw new Error('音频上传失败，请重试。');
          body = { audioUrl, language: speechLanguage }; path = '/api/shanjian/asr'; kind = 'upload'; title = file.name;
        }
        setBusy('正在提交识别任务…');
        const r = await apiFetch(path, { method: 'POST', body, timeoutMs: 40000 });
        if (generation !== alive.current) return;
        if (!r.ok || !r.data?.task_id) {
          if (kind === 'upload' && (!r.status || r.status >= 500 || r.ok)) uncertain.current.add(sourceKey);
          throw new Error(!r.status || r.status >= 500 ? '提交未确认，请先检查已有记录，避免重复扣费。' : r.message || '提交未确认，请先检查已有记录，避免重复扣费。');
        }
        record = { sourceUrl: body.source_url || '', id: String(r.data.task_id), kind, title, sourceKey, text: '', original: '', status: 'processing', createdAt: Date.now() };
        save(record);
      }
      setBusy('正在识别字幕…');
      await query(record, generation);
    } catch (e) { if (generation === alive.current) setError(/<(?:html|body|script|!doctype)/i.test(e.message) ? '文案提取失败，请重试。' : e.message); }
    finally { if (generation === alive.current) { lock.current = false; setBusy(''); } }
  }
  function handoff(rewrite) {
    if (!token) { onLogin(); return; }
    try {
      const video = remixVideoDraft(draft.text, draft.title);
      if (rewrite) onRewrite(video); else onMakeVideo(video);
    } catch (e) { setError(/<(?:html|body|script|!doctype)/i.test(e.message) ? '文案提取失败，请重试。' : e.message); }
  }
  return <div className="tts-page remix-page">
    <section className="tts-hero"><div><h1>{t("Viral Remix")}</h1><p>{t("提取口播文案，融入自己的观点，再用自己的数字人制作视频。")}</p></div><Video size={32} /></section>
    <div className="remix-columns">
      <section className="tts-compose-card remix-source" aria-busy={Boolean(busy)}>
        <h2>{t("01 · 导入视频")}</h2>
        <div className="remix-tabs"><button className={mode === 'link' ? 'is-active' : ''} disabled={Boolean(busy)} onClick={() => setMode('link')}><Link size={16} />{t("粘贴链接")}</button><button className={mode === 'upload' ? 'is-active' : ''} disabled={Boolean(busy)} onClick={() => setMode('upload')}><FileVideo size={16} />{t("上传视频")}</button></div>
        {mode === 'link' ? <><label>{t("视频分享链接")}<textarea value={share} disabled={Boolean(busy)} onChange={(e) => setShare(e.target.value)} placeholder={t("Douyin / Kuaishou / TikTok / YouTube")} /></label><p role="status">{caps === null ? t('正在检查支持的平台…') : caps.platforms.length ? caps.platforms.join(' · ') : t('链接提取暂未开放，可上传视频或直接粘贴文案。')}</p></> : <><input type="file" ref={input} hidden accept=".mp4,.mov,video/mp4,video/quicktime" onChange={(e) => { setFile(e.target.files?.[0] || null); e.target.value = ''; }} /><button className="outline-button" disabled={Boolean(busy)} onClick={() => input.current?.click()}>{t("选择视频")}</button><p translate="no">{file?.name}</p><p>{t("支持 MP4、MOV，最多 5 分钟、100 MB。")}</p></>}
        <label>{t("视频语种")}<select value={speechLanguage} disabled={Boolean(busy)} onChange={(e) => setSpeechLanguage(e.target.value)}><option value="zh-CN">{t("中文")}</option><option value="en-US">{t("English")}</option><option value="ja-JP">{t("日本語")}</option><option value="ko-KR">한국어</option><option value="es-MX">{t("Español")}</option></select></label>
        <p>{t("请使用自己的或已获授权的视频。识别按现有积分规则计费；改写与视频制作分别计费。")}</p>
        <button className="primary-button" disabled={Boolean(busy) || Boolean(token && !scope) || (mode === 'link' ? !share.trim() || !caps?.platforms.length : !file)} onClick={() => run()}>{busy ? <><RefreshCw className="is-spinning" size={16} />{t(busy)}</> : t('提取文案')}</button>
        <button className="outline-button" disabled={Boolean(busy)} onClick={() => { setDraft({ text: '', title: '', original: '', id: '' }); }}>{t("手动粘贴文案")}</button>
        {error && <p className="remix-error" role="alert">{t(error)}</p>}
      </section>
      <section className="tts-compose-card remix-editor"><h2>{t("02 · 校对与制作")}</h2><label>{t("视频标题")}<input value={draft.title} maxLength={80} disabled={Boolean(busy)} onChange={(e) => editDraft({ title: e.target.value })} /></label>
        {draft.original && <details><summary>{t("查看提取原文")}</summary><p translate="no">{draft.original}</p></details>}
        <label>{t("口播文案")}<textarea value={draft.text} maxLength={3600} disabled={Boolean(busy)} onChange={(e) => { editDraft({ text: e.target.value }); }} placeholder={t("在这里校对识别结果，或粘贴已有文案。")} /></label><small>{draft.text.length} / 3600</small>
        <div className="remix-actions"><button className="outline-button" disabled={!draft.text.trim() || Boolean(busy)} onClick={() => handoff(true)}><Bot size={16} />{t("用我的智能体改写")}</button><button className="primary-button" disabled={!draft.text.trim() || Boolean(busy)} onClick={() => handoff(false)}><Video size={16} />{t("制作数字人口播")}</button></div>
      </section>
    </div>
    <section className="tts-compose-card remix-history"><h2>{t("提取记录")}</h2><p>{t(caps?.history === 'server' ? '链接提取记录保存在账号中，上传视频记录保存在当前浏览器。处理中可继续查询，无需重新提交。' : '最近 20 条记录保存在当前浏览器，按登录会话隔离。处理中可继续查询，无需重新提交。')}</p>{records.map((record) => <div key={record.id}><span translate="no">{record.title}</span><button className="outline-button" disabled={Boolean(busy)} onClick={() => { if (record.status === 'processing') run(record); else { setDraft({ ...record }); setError(record.errorMsg || ''); if (record.sourceUrl) { setShare(record.sourceUrl); setMode('link'); } } }}>{t(record.status === 'processing' ? '继续查询' : record.status === 'failed' ? '提取失败' : '查看文案')}</button></div>)}</section>
  </div>;
}
