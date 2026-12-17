import { useEffect, useRef, useState } from 'react';
import { apiFetch, getAccessToken } from './api';
import { quickPayload, quickResult } from './lifeQuick';

const names = {story:'故事短片',music:'歌曲',mv:'MV'};
const stages = {story:'正在生成有声短片',music:'正在创作歌曲',mv:'正在制作 MV'};
async function videoApi(path, options) {
  const response = await apiFetch('/api/ai-video/'+path,options);
  if(!response.ok) throw new Error(response.message || '暂时无法连接视频服务');
  return response.data || {};
}

export default function QuickLife({scope, service, normalizeVideo, upload, busy, onLogin, initial, openEditor}) {
  const key = 'kali-life-quick:'+scope;
  const [draft,setDraft] = useState(()=>{
    try { if(scope) { const stored = JSON.parse(localStorage.getItem(key)); if(stored) return stored; } } catch {}
    return {photo:initial.photo, text:initial.experience, mode:initial.mode || 'story', history:[]};
  });
  const {photo,text,mode,job,history} = draft;
  const [working,setWorking] = useState(false);
  const [message,setMessage] = useState('');
  const active = useRef(false);
  const token = getAccessToken();
  const lock = useRef(false);
  useEffect(()=>{active.current=true;return ()=>{active.current=false;};},[]);
  const disabled = busy || working || !!job;
  function save(values) {
    const next = {...draft,...values};
    setDraft(next);
    if(scope) {
      try { localStorage.setItem(key,JSON.stringify(next)); }
      catch { setMessage('无法保存进度，请清理浏览器存储空间后重试。'); return false; }
    }
    return true;
  }
  async function submit(stage, action, track) {
    if (!active.current || !token || token !== getAccessToken() || !save({job:{stage:'check',mode,track}})) return;
    const id = await action();
    if (!id) throw new Error('未收到任务编号，请核对生成记录。');
    save({job:{stage,mode,id,track}});
  }
  async function start() {
    if(!getAccessToken()){onLogin();return;}
    if(!scope){setMessage('账号信息未加载，请重新登录。');return;}
    if(lock.current || disabled) return;
    lock.current=true;
    setWorking(true);
    setMessage('');
    try {
      const body = quickPayload(draft);
      if(mode==='story'){
        const quote = await videoApi('quote',{method:'POST',body,timeoutMs:20000});
        if(quote.affordable===false) throw new Error('积分不足，需要 '+quote.charged_credits+' 积分。');
        if(quote.charged_credits==null) throw new Error('未能计算积分，请稍后重试。');
        if(!active.current || !window.confirm('制作 10 秒有声短片，预计消耗 '+quote.charged_credits+' 积分。继续？')) return;
        await submit('story',async()=>{
          const data = await videoApi('create',{method:'POST',body,timeoutMs:90000});
          return data.task_id || data.taskId;
        });
      } else {
        if(!window.confirm(mode==='mv'?'将生成一首歌，再自动用第一个可用版本制作 MV。歌曲和 MV 各计费一次，确认继续？':'将按 AI 音乐规则计费一次，确认生成歌曲？'))return;
        await submit('music',()=>service.create(body));
      }
    } catch(e){setMessage(e.message);}
    finally{lock.current=false;setWorking(false);}
  }
  useEffect(()=>{
    if(!job || !stages[job.stage] || !getAccessToken())return;
    let stopped=false, timer;
    async function poll(){
      if(stopped)return;
      if(!document.hidden && !lock.current){
        lock.current=true;
        try {
          const next=await quickResult(job,service,async id=>normalizeVideo(await videoApi('tasks/'+encodeURIComponent(id),{params:{refresh:1},timeoutMs:50000})));
          if(stopped)return;
          setMessage('');
          if(next.stage==='next'){
            const track=next.track;
            const send = async () => {
              if(stopped || !active.current || token !== getAccessToken())return;
              const saved = JSON.parse(localStorage.getItem(key));
              if(saved?.job?.stage!=='music' || saved.job.id!==job.id) {
                if(saved) setDraft(saved);
                return;
              }
              setWorking(true);
              try { await submit('mv',()=>service.video(track,(track.title || '人生音乐').slice(0,80),''),track); }
              catch(e){if(active.current)setMessage(e.message);}
              finally{if(active.current)setWorking(false);}
            };
            if (navigator.locks) await navigator.locks.request(key,send);
            else await send();
          } else if(next!==job)save({job:next});
        } catch(e){if(!stopped)setMessage(e.message);}
        finally{lock.current=false;}
      }
      if(!stopped)timer=setTimeout(poll,10000);
    }
    timer=setTimeout(poll,3500);
    return ()=>{stopped=true;clearTimeout(timer);};
  },[job,service]);
  function reset() {
    if(job.stage==='check' && !window.confirm('请先核对任务记录。已提交的任务不会取消，重新制作可能重复扣费。确认返回？'))return;
    save({job:null,history:job.stage==='ready' ? [{...job,text,photo},...history].slice(0,20):history});
    setMessage('');
  }
  const result = item => item.mode==='music' ? <audio controls src={item.url}/> : <video className="story-preview" controls playsInline src={item.url}/>;
  return <div className="life-quick">
    <div className="life-intro"><small>时光作品集</small><h1>一张照片，一段回忆</h1></div>
    <div className="life-card">
      {!token && <button className="outline-button" onClick={onLogin}>登录后上传照片并制作</button>}
      <div className="life-inputs">
        <label className="life-photo">
          {photo ? <img src={photo} alt="已选照片"/> : <b aria-hidden="true">＋</b>}
          <span>{photo?'更换照片':'上传一张照片'}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled}
            onChange={e=>upload(e,url=>save({photo:url}))}/>
        </label>
        <textarea aria-label="写下这段回忆" disabled={disabled || !token} value={text} maxLength={1000}
          onChange={e=>save({text:e.target.value})} placeholder="这张照片背后，藏着什么故事？&#10;&#10;比如，那年我第一次离开家。车开了，爸爸还站在原地冲我挥手。"/>
      </div>
      {!job && <div className="life-actions">
        <select disabled={disabled} aria-label="作品类型" value={mode} onChange={e=>save({mode:e.target.value})}>
          <option value="story">有声短片 · 10 秒</option><option value="music">人生歌曲</option><option value="mv">歌曲 + MV</option>
        </select>
        <button className="primary-button" disabled={disabled || !photo || !text.trim()} onClick={start}>{working?'正在提交…':'开始制作'}</button>
      </div>}
      {mode==='mv' && !job && <small>照片与文字用于创作歌曲，MV 由音乐服务配画面。请保持此页打开，完成后可下载。</small>}
      {job && <div className="life-result" role="status">
        {stages[job.stage] && <><strong>{stages[job.stage]}…</strong><small>可稍后在本机返回查看进度。</small></>}
        {job.stage==='ready' && <><strong>{names[mode]}已完成</strong>{result(job)}<a href={job.url} download target="_blank" rel="noreferrer">下载{names[mode]}</a></>}
        {job.track && mode==='mv' && <audio controls src={job.track.url}/>}
        {job.stage==='failed' && <span>{job.message}</span>}
        {job.stage==='check' && <span>提交结果待核对。请先在{mode==='story'?'图生视频':'AI 音乐'}中查看记录。</span>}
        {['ready','failed','check'].includes(job.stage) && <button className="outline-button" disabled={working} onClick={reset}>{job.stage==='ready'?'再做一个':'返回编辑'}</button>}
      </div>}
      {message && <p role="alert">{message}</p>}
    </div>
    <div className="life-actions">
      <button className="life-more" disabled={busy || working || !!stages[job?.stage]} onClick={()=>openEditor(draft)}>高级编辑</button>
      {history.length>0 && <details><summary>最近作品 · {history.length}</summary>{history.map(item=><div className="life-result" key={item.id}><p>{item.text}</p>{result(item)}</div>)}</details>}
    </div>
  </div>;
}
