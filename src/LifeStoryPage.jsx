import './lifeStory.css';
import { Interview, Cast, Filmstrip } from './StoryStudio';
import { planEpisode, castNotes, shotInputs } from './lifeStoryPlan';
import { useEffect, useRef, useState } from 'react';
import { apiFetch, getAccessToken, uploadFile } from './api';
import { buildAIVideoPayload, AI_VIDEO_DEFAULT_MODEL_KEY } from './aiVideo';
import { exportLifeStory } from './lifeStoryExport';

const fresh = () => ({ experience: '', title: '', photo: '', speaker: '', scenes: [], episodes: [] });
const endpoints = {
  image: '/api/image-generation',
  video: '/api/ai-video',
  voice: '/api/ai-voice/tts',
};
const dataOf = (response) => {
  if (!response.ok) throw new Error(response.message || '请求失败，请稍后查看任务状态。');
  return response.data || {};
};

export default function LifeStoryPage({ onLogin, askQuestion, generateScript, getUploadedUrl, getVoices, normalizeVideo, normalizeVoice, scope }) {
  const key = 'kali-life-story:' + scope;
  const [project, setProject] = useState(() => {
    try { return scope && JSON.parse(localStorage.getItem(key)) || fresh(); } catch { return fresh(); }
  });
  const [selected, select] = useState(0);
  const cast = project.cast || [];
  const [voices, setVoices] = useState([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const [preview, setPreview] = useState(null);
  const querying = useRef(false);
  const cursor = useRef(0);
  const stopped = useRef(false);
  useEffect(() => () => { stopped.current = true; }, []);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);
  const lock = useRef(false);
  const abort = useRef(null);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (!scope || !getAccessToken()) return;
    let active = true;
    getVoices().then(items => { if (active) setVoices(items); }).catch(() => { if (active) setError("声音加载失败，请刷新后重试。"); });
    return () => { active = false; };
  }, [scope, getVoices]);

  function update(fn) {
    setPreview(null);
    setProject(old => {
      const next = fn(old);
      if (scope) {
        try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Keep the active project usable if storage is full. */ }
      }
      return next;
    });
  }
  const set = (field, value) => update(old => ({ ...old, [field]: value }));
  const sceneUpdate = (id, patch) => update(old => ({
    ...old, scenes: old.scenes.map(scene => scene.id === id ? { ...scene, ...patch } : scene),
  }));
  async function run(label, action) {
    if (lock.current) return;
    if (!getAccessToken()) { onLogin(); return; }
    lock.current = true;
    setBusy(label);
    setError('');
    try { await action(); }
    catch (e) { setError(e.message || '操作失败。'); }
    finally { lock.current = false; setBusy(''); }
  }

  function upload(event, save) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    run('上传照片', async () => {
      if (file.size > 10 * 1024 * 1024 || !['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('请上传 10 MB 以内的 JPG、PNG 或 WebP 图片。');
      const uploaded = await uploadFile(file);
      const url = uploaded.ok && getUploadedUrl(uploaded);
      if (!url) throw new Error('照片上传失败。');
      save(url);
    });
  }

  async function storyboard(notes) {
    const continuity = project.episodes.at(-1);
    const result = await generateScript(notes, continuity, castNotes(cast));
    let parsed;
    try { parsed = JSON.parse(result.replace(/^\s*```(?:json)?\s*|\s*```\s*$/gi, '')); }
    catch { throw new Error('剧本格式有误，请检查积分记录后再试。'); }
    if (!Array.isArray(parsed.scenes) || !parsed.scenes.length || parsed.scenes.length > 6 ||
      parsed.scenes.some(scene => typeof scene.narration !== 'string' || !scene.narration.trim() || typeof scene.prompt !== 'string' || !scene.prompt.trim())) {
      throw new Error('剧本缺少完整分镜。');
    }
    update(old => ({ ...old, experience: notes, answer: "", title: String(parsed.title || '人生故事').slice(0,80),
      scenes: parsed.scenes.map(scene => ({ id: crypto.randomUUID(), kind: 'video', person: cast.some(p => p.id === scene.person) ? scene.person : '', narration: scene.narration, prompt: scene.prompt })) }));
  }

  async function submit(scene, slot, confirmed = false) {
    const { speaker, photo, prompt } = shotInputs(project, scene);
    if (!(slot === 'voice' ? scene.narration : scene.prompt).trim()) throw new Error('请先填写这一幕的内容。');
    const kind = slot === 'voice' ? 'voice' : scene.kind;
    if (slot === 'voice' && !speaker) throw new Error('请先选择已完成的克隆声音。');
    if (kind === 'image' && !photo) throw new Error('当前图片接口需要人物参考照，请先上传照片。');
    if (!confirmed && !window.confirm('生成会按现有积分规则计费，确认提交这一幕？')) return;
    const body = kind === 'voice'
      ? { speakerId: speaker, text: scene.narration, language: 'zh-CN', speedRatio: 1, volume: 1, codec: 'mp3', returnSubtitle: true }
      : kind === 'image'
        ? { personImageUrl: photo, prompt: prompt, aspectRatio: '2:3' }
        : buildAIVideoPayload({ model: AI_VIDEO_DEFAULT_MODEL_KEY, mode: photo ? 'first-last-frame' : 'text-to-video',
          firstFrameUrl: photo, prompt: prompt, duration: 5, resolution: '480p', aspectRatio: '9:16', generateAudio: false });
    sceneUpdate(scene.id, { [slot]: { kind, status: 'submitting' } });
    const response = await apiFetch(endpoints[kind] + (kind === 'voice' ? '' : '/create'), { method: 'POST', body, timeoutMs: 90000 }).catch(() => ({ ok: false }));
    const data = response.data || {};
    const id = data.task_id || data.taskId;
    if (!response.ok || !id) {
      sceneUpdate(scene.id, { [slot]: { kind, status: 'uncertain' } });
      throw new Error(response.message || '提交结果未确认，请先到对应工具的任务记录核对。');
    }
    sceneUpdate(scene.id, { [slot]: { kind, id, status: 'processing', ...(slot === 'visual' ? { prompt: prompt, photo: photo } : {}), narration: slot === 'voice' ? scene.narration : undefined, speaker: slot === 'voice' ? speaker : undefined } });
  }

  async function refresh(scene, slot) {
    const task = scene[slot];
    const path = endpoints[task.kind] + (task.kind === 'voice' ? '/' : '/tasks/') + encodeURIComponent(task.id);
    const data = dataOf(await apiFetch(path, { params: { refresh: 1 }, timeoutMs: 50000 }));
    const normalized = task.kind === 'voice' ? normalizeVoice(data) : task.kind === 'video' ? normalizeVideo(data) : null;
    const url = normalized?.audioUrl || normalized?.videoUrl || data.result_urls?.[0] || '';
    const status = url ? 'success' : normalized?.status?.key || data.status;
    const failed = ['failed','error','failure'].includes(status);
    if (failed || url) sceneUpdate(scene.id, { [slot]: { ...task, url, status: failed ? 'failed' : 'success' } });
    if (failed) throw new Error(data.error_msg || normalized?.error || '这一幕生成失败，可以重试。');
  }

  function taskAction(scene, slot, label) {
    const task = scene[slot];
    if (task?.id && task.status === 'processing') return <span>{label}生成中…</span>;
    if (['submitting','uncertain'].includes(task?.status)) return <button type="button" disabled={Boolean(busy)}
      onClick={() => { if (window.confirm('确认已在任务记录核对？清除记录后才能重新提交。')) sceneUpdate(scene.id, { [slot]: null }); }}>清除待核对状态</button>;
    return <button type="button" disabled={Boolean(busy)} onClick={() => run('提交中', () => submit(scene, slot))}>{task?.url ? '重做' : '生成'}{label}</button>;
  }

  async function download() {
    const controller = new AbortController();
    abort.current = controller;
    try {
      const blob = await exportLifeStory(project.scenes, setProgress, controller.signal);
      const url = URL.createObjectURL(blob);
      setPreview({ url, extension: blob.type.includes('mp4') ? '.mp4' : '.webm' });
    } finally { abort.current = null; setProgress(0); }
  }

  const plan = planEpisode(project);
  const missing = plan.filter(job => job.state === 'missing');
  const waiting = plan.filter(job => job.state === 'waiting');
  const pending = waiting.length > 0 || plan.some(job => job.state === 'check');
  const done = plan.filter(job => job.state === 'ready').length;
  const ready = plan.length > 0 && done === plan.length;
  useEffect(() => {
    if (busy || !waiting.length || !getAccessToken()) return;
    let active = true;
    let timer;
    async function poll() {
      if (!active) return;
      if (!querying.current && !document.hidden) {
        const job = waiting[cursor.current++ % waiting.length];
        querying.current = true;
        try { await refresh(job.scene, job.slot); }
        catch (e) { if (active) setError(e.message); }
        finally { querying.current = false; }
      }
      if (active) timer = setTimeout(poll, 6000);
    }
    timer = setTimeout(poll, 4000);
    return () => { active = false; clearTimeout(timer); };
  }, [waiting.map(j => j.scene[j.slot].id).join(','), busy]);

  async function produce() {
    if (project.scenes.some(scene => !shotInputs(project,scene).speaker)) throw new Error('请先选择自己的声音。没有可用声音时，请先在数字人资产中克隆声音。');
    if (project.scenes.some(s => !s.prompt.trim() || !s.narration.trim())) throw new Error('请补全每幕的画面和旁白。');
    if (missing.some(j => j.kind === 'image' && !shotInputs(project,j.scene).photo)) throw new Error('AI 图片需要人物参考照，请先上传。');
    const counts = Object.entries({video:'段短片',image:'张图片',voice:'段配音'}).flatMap(([kind,label]) => {
      const count = missing.filter(j => j.kind === kind).length;
      return count ? [count + label] : [];
    });
    if (!window.confirm('将生成' + counts.join('、') + '，按各项积分规则分别计费。已修改的素材将被替换。确认提交？')) return;
    stopped.current = false;
    for (const job of missing) {
      if (stopped.current) break;
      setBusy('提交第 ' + (job.index + 1) + ' 幕' + (job.slot === 'voice' ? '配音' : '画面'));
      await submit(job.scene, job.slot, true);
    }
  }
  return <section className="agent-edit-page life-story">
    <header className="story-hero">
      <small>人生故事　/　第 {project.episodes.length + 1} 集</small>
      <h1>{project.title || (project.episodes.length ? '后来，又发生了什么？' : '哪一刻，你一直记到今天？')}</h1>
      {project.episodes.length > 0 && !plan.length && <p>接着《{project.episodes.at(-1).title}》讲下去，沿用上一集的人物照和声音。</p>}
      {!plan.length ? '从一个瞬间讲起。写下当时在哪里、谁在场、发生了什么。' : ready ? '画面与声音已就绪，可以预览整集。' : '先读一遍旁白，改掉不像你会说的话，再开始制作。'}
    </header>
    <div className="agent-editor-panel">
      <Cast cast={cast} scenes={project.scenes} voices={voices} busy={Boolean(busy)} upload={upload} update={update}/>
      <details>
        <summary>默认人物参考照{project.photo ? ' · 已上传' : '（选填）'}</summary>
        <p>未指定出镜人物时使用。生成短片时照片会用作首帧。</p>
        <input type="file" aria-label="默认人物参考照" accept="image/jpeg,image/png,image/webp" disabled={Boolean(busy)} onChange={e => upload(e, url => set('photo',url))}/>
        {project.photo && <div className="story-row"><img src={project.photo} alt="人物参考照片" width="80" /><button className="outline-button" disabled={Boolean(busy)} onClick={() => set('photo','')}>移除</button></div>}
      </details>
      {!plan.length ? <Interview project={project} update={update} run={run} busy={Boolean(busy)} askQuestion={askQuestion} storyboard={storyboard}/>
        : <details><summary>回看本集口述记录</summary><p style={{whiteSpace:'pre-wrap'}}>{project.experience}</p></details>}
      {busy && <p role="status">{busy}{progress ? ` · 第 ${progress} 幕，请保持页面打开` : '…'}</p>}
      {error && <p role="alert">{error}</p>}
    </div>
    {project.scenes.length > 0 && <div className="agent-editor-panel">
      <label><span>本集标题</span><input value={project.title} onChange={e => set('title', e.target.value)} disabled={Boolean(busy)} /></label>
      <label><span>本集默认声音</span>
        <select value={project.speaker} disabled={Boolean(busy)} onChange={e => set('speaker', e.target.value)}>
          <option value="">请选择已完成的克隆声音</option>
          {voices.map(voice => <option key={voice.speakerId} value={voice.speakerId}>{voice.title}</option>)}
        </select>
      </label>
      <div className="story-bar">
        <progress value={done} max={plan.length} /> 已就绪 {done} / {plan.length}
        {waiting.length > 0 && <span role="status">正在自动查询 {waiting.length} 项任务</span>}
        {busy.startsWith('提交第') && <button className="outline-button" onClick={() => { stopped.current = true; }}>停止后续提交</button>}
        {!pending && !ready && <button className="primary-button" disabled={Boolean(busy)} onClick={() => run('准备制作', produce)}>{done ? '补齐本集素材' : '制作整集'}</button>}
        {ready && !preview && <button className="primary-button" disabled={Boolean(busy)} onClick={() => run('合成视频', download)}>合成并预览</button>}
        {preview && <a className="primary-button" href={preview.url} download={project.title + preview.extension}>下载本集</a>}
      </div>
      {preview && <video className="story-preview" controls playsInline src={preview.url} />}
      <Filmstrip scenes={project.scenes} plan={plan} selected={selected} select={select}/>
      {project.scenes.map((scene, i) => selected === i && <fieldset className="story-shot" key={scene.id} disabled={Boolean(busy)}>
        <legend>第 {i + 1} 幕</legend>
        <div className="story-pair">
          <label>出镜人物<select value={scene.person || ''} onChange={e => sceneUpdate(scene.id,{person:e.target.value})}>
            <option value="">默认参考照或文字描述</option>
            {cast.map((p,j) => <option value={p.id} key={p.id}>{p.name || '人物 ' + (j+1)}</option>)}
          </select></label>
          <label>谁来讲<select value={scene.narrator || ''} onChange={e => sceneUpdate(scene.id,{narrator:e.target.value})}>
            <option value="">本集默认声音</option>
            {cast.map((p,j) => <option value={p.id} key={p.id} disabled={!p.speaker}>{p.name || '人物 ' + (j+1)}{!p.speaker && '（未绑定声音）'}</option>)}
          </select></label>
        </div>
        <label><span>画面描述</span><textarea value={scene.prompt} onChange={e => sceneUpdate(scene.id, { prompt: e.target.value })} /></label>
        <label><span>旁白</span><textarea value={scene.narration} onChange={e => sceneUpdate(scene.id, { narration: e.target.value })} /></label>
        <select aria-label="画面类型" value={scene.kind} disabled={pending || Boolean(busy)}
          onChange={e => sceneUpdate(scene.id, { kind: e.target.value })}>
          <option value="video">AI 短片</option><option value="image">AI 图片</option>
        </select>
        {plan.some(j => j.index === i && j.state === 'missing' && scene[j.slot]?.url) && <small>下方含旧版素材，补齐后才能导出。</small>}
        {taskAction(scene, 'visual', '画面')} {taskAction(scene, 'voice', '配音')}
        {scene.visual?.url && (scene.visual.kind === 'video' ? <video controls src={scene.visual.url} width="200" /> : <img alt="生成画面" src={scene.visual.url} width="200" />)}
        {scene.voice?.url && <audio controls src={scene.voice.url} />}
      </fieldset>)}
      {!ready && <p>每幕都需要画面和与当前旁白、声音一致的配音，才能导出。</p>}

      {progress > 0 && <button onClick={() => abort.current?.abort()}>取消导出</button>}
      <button className="outline-button" disabled={pending || Boolean(busy)} onClick={() => {
        if (!window.confirm('保存当前分镜到本机，并开始下一集？')) return;
        select(0);
        update(old => ({ ...fresh(), cast, photo: old.photo, speaker: old.speaker,
          episodes: [...old.episodes, { title: old.title, experience: old.experience, scenes: old.scenes }] }));
      }}>开始下一集</button>
    </div>}
    <div className="story-history">
      {project.episodes.map((episode, i) => <details key={i}><summary>第 {i + 1} 集 · {episode.title}</summary>
        {episode.scenes.map(scene => <p key={scene.id}>{scene.narration}</p>)}
      </details>)}
    </div>
  </section>;
}
