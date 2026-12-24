import { useEffect, useRef, useState } from 'react';
import { FileVideo, RefreshCw, Video, Bot, Link, UploadCloud, ScanText, Sparkles, ArrowRight, Pause, Play } from 'lucide-react';
import { apiFetch, getAccessToken, uploadFile, advanceVideoRemixTask } from './api.js';
import { extractVideoAudio, VIDEO_AUDIO_MAX_BYTES } from './videoAudio.js';
import { parseVideoShare, remixTranscript, remixVideoDraft, remixPlatforms, remixStage, mergeRemixHistory, remixDraftFields, remixUnavailableReasons } from './videoRemix.js';
import { translateStatic, useLocaleCatalog } from './i18n';
import { remixEnglish } from './videoRemixCopy.js';
import './videoRemix.css';

export default function VideoRemixPage({ manualProgress=false, authVersion, language, onLogin, onMakeVideo, onRewrite, getUploadedUrl }) {
  const catalog = useLocaleCatalog(language);
  const surface = useRef(null);
  const [motionPaused, setMotionPaused] = useState(false);
  const [motionActive, setMotionActive] = useState(true);
  useEffect(() => {
    let intersects = true;
    const update = () => setMotionActive(intersects && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => { intersects = entry.isIntersecting; update(); });
    if (surface.current) observer.observe(surface.current);
    document.addEventListener('visibilitychange', update); update();
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', update); };
  }, []);
  const t = (text) => translateStatic(text, language, catalog) !== text ? translateStatic(text, language, catalog) : language === 'zh-CN' ? text : remixEnglish[text] || text;
  const token = getAccessToken();
  const [scope, setScope] = useState('');
  const [records, setRecords] = useState([]);
  const [share, setShare] = useState('');
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [mode, setMode] = useState('upload');
  const [caps, setCaps] = useState(null);
  const [serviceLoading, setServiceLoading] = useState(false);
  const [serviceError, setServiceError] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState(false);
  const [saveState, setSaveState] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [draft, setDraft] = useState({ text: '', title: '', topic: '', original: '', id: '' });
  const [speechLanguage, setSpeechLanguage] = useState(['zh-CN', 'en-US', 'ja-JP', 'ko-KR', 'es-MX'].includes(language) ? language : 'en-US');
  const alive = useRef(0);
  const lock = useRef(false);
  const stepController = useRef(null);
  const currentRecords = useRef([]);
  const requestKeys = useRef(new Map());
  const uncertain = useRef(new Set());
  const input = useRef(null);
  const editTimers = useRef(new Map());
  const serviceRequest = useRef(0);
  const historyRequest = useRef(0);
  const cloudEdits = useRef(new Map());
  const pendingSaves = useRef(new Map());
  useEffect(() => {
    const generation = ++alive.current;
    setScope(''); setRecords([]); currentRecords.current = []; setDraft({ text: '', title: '', topic: '', original: '', id: '' }); setError(''); setBusy(''); setFile(null); setShare('');
    lock.current = false; requestKeys.current.clear(); uncertain.current.clear();
    setHistoryError(false); setHistoryLoading(false); setSaveState('');
    if (token) crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)).then(async (hash) => {
      if (alive.current !== generation) return;
      const key = 'kali-remix-' + Array.from(new Uint8Array(hash)).map((v) => v.toString(16).padStart(2, '0')).join('');
      let saved = [];
      try { saved = JSON.parse(localStorage.getItem(key) || '[]'); } catch { /* corrupted browser storage */ }
      saved = Array.isArray(saved) ? saved.filter((r) => r?.id && typeof r.text === 'string').slice(0, 20) : [];
      currentRecords.current = saved; setRecords(saved); setScope(key);
      await refreshHistory(generation, key);
      if (alive.current !== generation) return;
      saved = currentRecords.current;
      const latest = saved.find((r) => r.status !== 'processing' && r.text);
      if (latest) setDraft((value) => value.id || value.text || value.title ? value : remixDraftFields(latest));
    });
    refreshService(generation);
    return () => {
      alive.current++;
      stepController.current?.abort();
      editTimers.current.forEach(clearTimeout);
      editTimers.current.clear();
      cloudEdits.current.clear();
    };
  }, [authVersion, token]);

  function selectFile(candidate) {
    if (!candidate) return;
    if (!/\.(mp4|mov)$/i.test(candidate.name) || candidate.size > VIDEO_AUDIO_MAX_BYTES) {
      setError('请选择不超过 100 MB 的 MP4 或 MOV 视频。'); return;
    }
    setFile(candidate); setError('');
  }
  async function refreshService(generation = alive.current) {
    const requestId = ++serviceRequest.current;
    setServiceLoading(true);
    const result = await apiFetch('/api/video-remix/capabilities', { auth: false, timeoutMs: 10000 });
    if (generation !== alive.current || requestId !== serviceRequest.current) return;
    const valid = result.ok && Array.isArray(result.data?.platforms);
    setCaps(valid ? { ...result.data, platforms: result.data.platforms.filter((key) => key in remixPlatforms) } : { platforms: [] });
    setServiceError(!valid); setServiceLoading(false);
  }
  async function refreshHistory(generation = alive.current, storageScope = scope) {
    if (!token) return;
    const requestId = ++historyRequest.current;
    setHistoryLoading(true);
    const remote = await apiFetch('/api/video-remix/tasks', { timeoutMs: 10000 });
    if (generation !== alive.current || requestId !== historyRequest.current) return;
    if (remote.ok && Array.isArray(remote.data?.items)) {
      const next = mergeRemixHistory(remote.data.items, currentRecords.current);
      currentRecords.current = next; setRecords(next);
      try { localStorage.setItem(storageScope, JSON.stringify(next)); } catch { /* keep in memory */ }
      setHistoryError(false);
    } else setHistoryError(true);
    setHistoryLoading(false);
  }
  async function persistDraft(record, generation = alive.current) {
    clearTimeout(editTimers.current.get(record.id)); editTimers.current.delete(record.id);
    const body = cloudEdits.current.get(record.id) || { edited_text: record.text, edited_title: record.title.slice(0, 80), edited_topic: record.topic || '' };
    cloudEdits.current.delete(record.id);
    setSaveState('正在保存校对稿…');
    const previous = pendingSaves.current.get(record.id) || Promise.resolve();
    const pending = previous.catch(() => {}).then(() => generation === alive.current
      ? apiFetch('/api/video-remix/tasks/' + encodeURIComponent(record.id), { method: 'PATCH', body, timeoutMs: 10000 }) : null);
    pendingSaves.current.set(record.id, pending);
    const result = await pending;
    if (pendingSaves.current.get(record.id) === pending) pendingSaves.current.delete(record.id);
    if (generation !== alive.current || !result) return;
    if (result.ok) {
      const current = currentRecords.current.find((r) => r.id === record.id);
      if (current?.text === body.edited_text && current?.title === body.edited_title && (current?.topic || '') === body.edited_topic) {
        save({ ...current, dirty: false });
        setDraft((value) => value.id === record.id && value.text === body.edited_text && value.title === body.edited_title && (value.topic || '') === body.edited_topic ? { ...value, dirty: false } : value);
        setSaveState('校对稿已保存');
      }
    } else setSaveState('校对稿已保存在本机，云端保存失败，请稍后重试。');
  }
  function editDraft(patch) {
    const editable = draft.status !== 'failed';
    const next = { ...draft, ...patch, id: editable && draft.id || 'local-' + crypto.randomUUID(), kind: editable ? draft.kind : 'manual', status: 'succeeded', dirty: true };
    setDraft(next); if (scope) save(next);
    if (next.kind === 'link' && scope) {
      cloudEdits.current.set(next.id, { edited_text: next.text, edited_title: next.title.slice(0, 80), edited_topic: next.topic || '' });
      clearTimeout(editTimers.current.get(next.id));
      const generation = alive.current;
      editTimers.current.set(next.id, setTimeout(() => persistDraft(next, generation), 700));
    } else setSaveState(scope ? '校对稿已保存在本机' : '');
  }
  function openRecord(record) {
    setDraft(remixDraftFields(record)); setError(record.errorMsg || ''); setSaveState('');
    if (record.sourceUrl) { setShare(record.sourceUrl); setMode('link'); }
  }
  function retryRecord(record) {
    // Only an explicitly failed task gets a new idempotency key.
    if (record.status !== 'failed' || !record.sourceUrl) return;
    const keys = [record.sourceKey || record.sourceUrl + ':' + speechLanguage];
    for (const key of keys) { localStorage.removeItem(scope + ':request:' + key); requestKeys.current.delete(key); }
    setShare(record.sourceUrl); setMode('link'); setError('');
    setSaveState('链接已填回，请确认语种后重新提取。');
  }
  function save(record) {
    const next = [record, ...currentRecords.current.filter((r) => r.id !== record.id)].slice(0, 20);
    currentRecords.current = next; setRecords(next);
    try { localStorage.setItem(scope, JSON.stringify(next)); } catch { setError('浏览器未能保存记录，请复制文案留存。'); }
  }
  async function query(record, generation) {
    const path = record.kind === 'link' ? '/api/video-remix/tasks/' : '/api/shanjian/asr/';
    for (let n = 0; n < 40 && generation === alive.current; n++) {
      let r;
      if (record.kind === 'link' && caps?.execution_mode === 'web') {
        const controller = new AbortController();
        stepController.current = controller;
        r = await advanceVideoRemixTask(record.id, { signal: controller.signal });
        if (stepController.current === controller) stepController.current = null;
      } else r = await apiFetch(path + encodeURIComponent(record.id), { params: manualProgress || n % 5 === 4 ? { refresh: 1 } : {}, timeoutMs: 23000 });
      if (generation !== alive.current) return;
      if (!r.ok) throw new Error(r.message || '暂时无法查询，请稍后继续查询。');
      if (record.kind === 'link') {
        save({ ...record, stage: r.data?.stage });
        setBusy(remixStage(r.data || { status: 'processing' }));
      }
      if (r.data?.status === 'failed') {
        if (record.sourceKey) { localStorage.removeItem(scope + ':request:' + record.sourceKey); requestKeys.current.delete(record.sourceKey); }
        save({ ...record, status: 'failed', errorMsg: r.data.error_msg || '' }); throw new Error(r.data.error_msg || '文案提取失败，请重试。'); }
      if (r.data?.status === 'succeeded') {
        const text = remixTranscript(r.data);
        if (!text) { save({ ...record, status: 'failed' }); throw new Error('未识别出人声文案，请检查视频或手动粘贴文案。'); }
        const next = remixDraftFields({ ...record, text: r.data.edited_text ?? text, original: text, title: r.data.edited_title ?? r.data.title ?? record.title, topic: r.data.edited_topic ?? record.topic, status: 'succeeded' });
        save(next); setDraft({ ...next }); return;
      }
      if (manualProgress) break;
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
        record = { sourceUrl: body.source_url || '', id: String(r.data.task_id), kind, title, sourceKey, stage: r.data.stage, text: '', original: '', status: 'processing', createdAt: Date.now() };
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
      const video = remixVideoDraft(draft.text, draft.title, draft.topic);
      if (rewrite) onRewrite(video); else onMakeVideo(video);
    } catch (e) { setError(/<(?:html|body|script|!doctype)/i.test(e.message) ? '文案提取失败，请重试。' : e.message); }
  }
  return <div ref={surface} className={'tts-page remix-page' + (motionPaused || !motionActive ? ' is-motion-paused' : '')}>
    <section className="tts-hero remix-hero"><button type="button" className="remix-motion-toggle" onClick={() => setMotionPaused((value) => !value)} aria-label={t(motionPaused ? '开启动效' : '暂停动效')} title={t(motionPaused ? '开启动效' : '暂停动效')} aria-pressed={motionPaused}>{motionPaused ? <Play size={14} /> : <Pause size={14} />}</button><div className="remix-hero-copy"><span className="remix-eyebrow"><Sparkles size={14} aria-hidden="true" />{t("AI 创作工作台")}</span><h1>{t("Viral Remix")}</h1><p>{t("提取口播文案，融入自己的观点，再用自己的数字人制作视频。")}</p><div className="remix-pipeline"><span className={file || share ? 'is-ready' : ''}><FileVideo size={15} />{t('上传视频')}</span><ArrowRight size={14} aria-hidden="true" /><span className={busy ? 'is-working' : draft.text ? 'is-ready' : ''}><ScanText size={15} />{t('提取文案')}</span><ArrowRight size={14} aria-hidden="true" /><span><Video size={15} />{t('制作数字人口播')}</span></div></div><div className="remix-orbit" aria-hidden="true"><div className="remix-orbit-ring" /><span className="remix-orbit-satellite"><FileVideo size={20} /></span><span className="remix-orbit-core"><Sparkles size={36} /></span><span className="remix-orbit-satellite"><ScanText size={20} /></span></div></section>
    <div className="remix-columns">
      <section className="tts-compose-card remix-source" aria-busy={Boolean(busy)}>
        <h2><UploadCloud size={20} aria-hidden="true" />{t("01 · 导入视频")}</h2>
        <div className="remix-tabs"><button className={mode === 'upload' ? 'is-active' : ''} disabled={Boolean(busy)} onClick={() => setMode('upload')}><FileVideo size={16} />{t("上传视频")}</button><button className={mode === 'link' ? 'is-active' : ''} disabled={Boolean(busy)} onClick={() => setMode('link')}><Link size={16} />{t("粘贴链接")}</button></div>
        {mode === 'link' ? <><label>{t("视频分享链接")}<textarea value={share} disabled={Boolean(busy)} onChange={(e) => setShare(e.target.value)} placeholder={t("Douyin / Kuaishou / TikTok / YouTube")} /></label><div className="remix-service" aria-busy={serviceLoading}>
          <div className="remix-service-heading"><strong>{t('链接提取服务')}</strong><button className="outline-button" disabled={serviceLoading || Boolean(busy)} onClick={() => refreshService()}><RefreshCw size={14} className={serviceLoading ? 'is-spinning' : ''} />{t('刷新服务状态')}</button></div>
          <div className="remix-platforms">{Object.entries(remixPlatforms).map(([key, label]) => <span key={key} className={caps?.platforms.includes(key) ? 'is-available' : ''}>{t(label)} · {t(caps?.platforms.includes(key) ? '可提取' : '暂未开放')}</span>)}</div>
          <p role="status">{serviceLoading ? t('正在检查支持的平台…') : serviceError ? t('暂时无法连接提取服务，请刷新重试。') : !caps?.platforms.length ? t('服务端尚未开放链接提取，可刷新状态、上传视频或粘贴文案。') : t('粘贴分享链接或整段分享文字，提取后可校对并制作。')}</p>
          {!caps?.platforms.length && Array.isArray(caps?.unavailable_reasons) && <ul className="remix-unavailable">{caps.unavailable_reasons.filter((code) => Object.hasOwn(remixUnavailableReasons, code)).map((code) => <li key={code}>{t(remixUnavailableReasons[code])}</li>)}</ul>}
          {Number.isFinite(caps?.recognition_credits) && <p>{t('语音识别积分：')}{caps.recognition_credits}{t(' / 次；改写与视频制作分别计费。')}</p>}
        </div></> : <><input type="file" ref={input} hidden accept=".mp4,.mov,video/mp4,video/quicktime" onChange={(e) => { selectFile(e.target.files?.[0]); e.target.value = ''; }} /><button type="button" className={'remix-dropzone' + (dragging ? ' is-dragging' : '') + (file ? ' has-file' : '')} disabled={Boolean(busy)} onClick={() => input.current?.click()} onDragOver={(e) => { e.preventDefault(); if (!busy) setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); if (!busy) selectFile(e.dataTransfer.files?.[0]); }}><span className="remix-drop-icon"><UploadCloud size={32} /></span><strong>{t(file ? '更换视频' : '选择视频')}</strong><span className="remix-file-name" translate="no">{file?.name}</span><span>{t('点击选择或拖入视频')}</span><span className="remix-file-spec">MP4 / MOV <i /> 5 MIN <i /> 100 MB</span><span className="remix-signal" aria-hidden="true">{[12,22,16,34,25,42,30,19,38,26,44,24,15,31,21,36,17,28,13].map((height, index) => <i key={index} style={{ '--bar-height': height + 'px', '--bar-delay': index * -0.12 + 's' }} />)}</span></button><p className="remix-limit">{t("支持 MP4、MOV，最多 5 分钟、100 MB。")}</p><div className="remix-service remix-extension"><p>{t('可安装「社媒助手」浏览器插件，将视频下载到本地后再上传。')}</p><a href="https://socialext.com/download" target="_blank" rel="noopener noreferrer">{t('下载浏览器插件')} ↗</a></div></>}
        <label>{t("视频语种")}<select value={speechLanguage} disabled={Boolean(busy)} onChange={(e) => setSpeechLanguage(e.target.value)}><option value="zh-CN">{t("中文")}</option><option value="en-US">{t("English")}</option><option value="ja-JP">{t("日本語")}</option><option value="ko-KR">한국어</option><option value="es-MX">{t("Español")}</option></select></label>
        <p>{t("请使用自己的或已获授权的视频。识别按现有积分规则计费；改写与视频制作分别计费。")}</p>
        <button className="primary-button" disabled={Boolean(busy) || Boolean(token && !scope) || (mode === 'link' && serviceLoading) || (mode === 'link' ? !share.trim() || !caps?.platforms.length : !file)} onClick={() => run()}>{busy ? <><RefreshCw className="is-spinning" size={16} />{t(busy)}</> : t('提取文案')}</button>
        <button className="outline-button" disabled={Boolean(busy)} onClick={() => { setDraft({ text: '', title: '', topic: '', original: '', id: '' }); }}>{t("手动粘贴文案")}</button>
        {error && <p className="remix-error" role="alert">{t(error)}</p>}
      </section>
      <section className="tts-compose-card remix-editor"><h2><ScanText size={20} aria-hidden="true" />{t("02 · 校对与制作")}</h2><label>{t("视频标题")}<input value={draft.title} maxLength={80} disabled={Boolean(busy)} onChange={(e) => editDraft({ title: e.target.value })} /></label>
        <label>{t('话题（选填）')}<input value={draft.topic || ''} maxLength={80} disabled={Boolean(busy)} onChange={(e) => editDraft({ topic: e.target.value })} placeholder={t('例如：#AI #智能体 #商业认知')} /></label>
        {draft.original && <details><summary>{t("查看提取原文")}</summary><p translate="no">{draft.original}</p></details>}
        <label>{t("口播文案")}<textarea value={draft.text} maxLength={3600} disabled={Boolean(busy)} onChange={(e) => { editDraft({ text: e.target.value }); }} placeholder={t("在这里校对识别结果，或粘贴已有文案。")} /></label><small>{draft.text.length} / 3600</small>
        {saveState && <p role="status">{t(saveState)}</p>}
        {draft.kind === 'link' && draft.dirty && <button className="outline-button" disabled={Boolean(busy)} onClick={() => persistDraft(draft)}>{t('保存校对稿')}</button>}
        <div className="remix-actions"><button className="outline-button" disabled={!draft.text.trim() || Boolean(busy)} onClick={() => handoff(true)}><Bot size={16} />{t("用我的智能体改写")}</button><button className="primary-button" disabled={!draft.text.trim() || Boolean(busy)} onClick={() => handoff(false)}><Video size={16} />{t("制作数字人口播")}</button></div>
      </section>
    </div>
    <section className="tts-compose-card remix-history">
      <header className="remix-service-heading"><h2>{t("提取记录")}</h2><button className="outline-button" disabled={!token || !scope || historyLoading || Boolean(busy)} onClick={() => refreshHistory()}><RefreshCw size={14} className={historyLoading ? 'is-spinning' : ''} />{t('刷新记录')}</button></header>
      <p>{t(caps?.history === 'server' ? '链接提取记录保存在账号中，上传视频记录保存在当前浏览器。处理中可继续查询，无需重新提交。' : '最近 20 条记录保存在当前浏览器，按登录会话隔离。处理中可继续查询，无需重新提交。')}</p>
      {historyError && <p className="remix-error" role="alert">{t('云端记录加载失败，已保留本机记录，请刷新重试。')}</p>}
      {!records.length && <p>{t(historyLoading ? '正在加载记录…' : token ? '暂无提取记录' : '登录后查看提取记录')}</p>}
      {records.map((record) => <div key={record.id} className="remix-history-row"><div className="remix-record-info"><strong translate="no">{record.title}</strong><small>{t(remixStage(record))}</small>{record.status === 'failed' && record.errorMsg && <p className="remix-error" translate="no">{record.errorMsg}</p>}</div><div className="remix-actions"><button className="outline-button" disabled={Boolean(busy)} onClick={() => record.status === 'processing' ? run(record) : openRecord(record)}>{t(record.status === 'processing' ? '继续查询' : record.status === 'failed' ? '查看详情' : '查看文案')}</button>{record.status === 'failed' && record.sourceUrl && <button className="outline-button" disabled={Boolean(busy)} onClick={() => retryRecord(record)}>{t('重新提取')}</button>}</div></div>)}
    </section>
  </div>;
}
