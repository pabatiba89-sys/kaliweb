import { useEffect, useState } from 'react';
import { lifeNotes, songBody, tracksOf } from './lifeMusicService.js';

export const emptyMusic = {title:'',lyrics:'',style:'温暖的木吉他民谣，叙事感，轻柔人声',author:'',tracks:[]};

export default function LifeMusic({project, service, run, update, busy, mode, go, storyboard, loggedIn}) {
  const music = project.music || emptyMusic;
  const {track,job,video} = music;
  const notes = lifeNotes(project);
  const [voices,setVoices] = useState([]);
  const [library,setLibrary] = useState([]);
  const [page,setPage] = useState(0);
  const [more,setMore] = useState(true);
  const [notice,setNotice] = useState('');
  useEffect(() => {setNotice('');},[track?.key,job?.state,video?.state]);
  const [voiceError,setVoiceError] = useState(false);
  const patch = values => update(old => ({...old,music:{...(old.music || emptyMusic),...values}}));
  const canVideo = !!(track?.taskId && track.audioId);
  const choose = item => patch({track:item,video:music.videos?.[item.key] || null,videoTitle:item.title});
  const unresolved = ['check','waiting'].includes(video?.state);
  const songPending = ['check','waiting'].includes(job?.state);
  useEffect(() => {
    if (!loggedIn || mode !== 'music') return;
    let active = true;
    service.voices().then(items => {if(active) setVoices(items);}).catch(() => {if(active) setVoiceError(true);});
    return () => {active=false;};
  },[loggedIn,mode,service]);

  async function loadLibrary(next) {
    const items = await service.library(next);
    setPage(next);
    setMore(items.length >= 20);
    setLibrary(items);
  }
  async function create() {
    const body = songBody(music);
    if (!window.confirm('提交一首新歌，按 AI 音乐积分规则计费，确认生成？')) return;
    patch({job:{state:'check'}});
    const id = await service.create(body);
    if(id) patch({job:{id,state:'waiting',lyrics:body.prompt}});
    else await loadLibrary(1);
  }
  async function checkSong(current, valid = () => true) {
    const item = await service.song(current.id);
    if (!valid()) return;
    const songs = tracksOf(item).map(t=>({...t, lyrics:current.lyrics || t.lyrics}));
    if(item.status.key === 'failed') patch({job:{...current,state:'failed',message:item.failReason}});
    else if(songs.length && item.status.key === 'success') {
      update(old => {
        const m = old.music;
        if (m?.job?.id !== current.id) return old;
        const tracks = [...songs,...m.tracks.filter(t => !songs.some(s=>s.key===t.key))];
        return {...old,music:{...m,tracks,job:{...current,state:'ready'},
          ...(!m.video || !['waiting','check'].includes(m.video.state) ? {track:songs[0],videoTitle:songs[0].title,video:null} : {})}};
      });
    } else setNotice('歌曲仍在处理中，可在我的音乐中核对进度。');
  }
  async function checkVideo(valid = () => true) {
    const item = await service.lookup(track, video?.id);
    if (!valid()) return;
    if (item?.videoUrl) {
      const result = {state:'ready',url:item.videoUrl};
      patch({video:result,videos:{...music.videos,[track.key]:result}});
    }
    else if (item?.status.key === 'failed') patch({video:{state:'failed',message:item.failReason}});
    else setNotice('暂时没有可播放的视频，请稍后查询。');
  }
  useEffect(() => {
    if (!loggedIn || busy || !(job?.state === 'waiting' || video?.state === 'waiting')) return;
    let active=true, timer;
    const poll = async () => {
      if (!document.hidden) {
        try {
          if (job?.state === 'waiting') await checkSong(job,()=>active);
          if (active && video?.state === 'waiting') await checkVideo(()=>active);
        } catch (e) { if(active) setNotice(e.message); }
      }
      if(active) timer=setTimeout(poll,12000);
    };
    timer=setTimeout(poll,6000);
    return () => {active=false;clearTimeout(timer);};
  },[loggedIn,busy,job?.state,job?.id,video?.state,track?.key]);

  async function makeVideo() {
    const title = music.videoTitle.trim(), author=music.author.trim();
    if (!title || !author) throw new Error('请填写 MV 名称和作者。');
    if(!window.confirm('按音乐视频规则计费，确认用所选版本制作 MV？')) return;
    patch({video:{state:'check'}});
    const id = await service.video(track,title,author);
    patch({video:{state:'waiting',id}});
  }
  const reset = field => {
    if(window.confirm('请先在 AI 音乐中核对任务。解除等待不会取消已提交的任务，再次提交可能重复扣费。确认解除？')) patch({[field]:null});
  };
  if(mode==='story') return null;
  const tracks = [...music.tracks,...library.flatMap(tracksOf)];
  if(track && !tracks.some(t=>t.key===track.key)) tracks.unshift(track);
  return <div className="agent-editor-panel life-song">
    {mode==='music' && <>
      <div className="story-pair">
        <label>歌曲名称<input value={music.title} placeholder="写给那年的自己" disabled={busy} onChange={e=>patch({title:e.target.value})}/></label>
        <label>演唱音色<select value={music.voiceId || ''} disabled={busy} onChange={e=>patch({voiceId:e.target.value})}>
          <option value="">AI 自动选择</option>
          {voices.map(v=><option key={v.voiceId} value={v.voiceId}>{v.name}</option>)}
        </select></label>
      </div>
      {voiceError && <small>歌声音色加载失败，可使用自动选择。</small>}
      <label>曲风与情绪<input value={music.style} disabled={busy} onChange={e=>patch({style:e.target.value})}/></label>
      <div className="story-row">{['民谣 · 木吉他','流行 · 钢琴抒情','摇滚 · 青春热烈','国风 · 古筝与弦乐'].map(style=>
        <button className="outline-button" key={style} disabled={busy} onClick={()=>patch({style})}>{style}</button>)}</div>
      <label>歌词<textarea value={music.lyrics} disabled={busy} placeholder="直接写歌词，或让 AI 从你的经历里提炼主歌和副歌。" onChange={e=>patch({lyrics:e.target.value})}/></label>
      <div className="story-row">
        <button className="outline-button" disabled={!notes || busy} onClick={()=>run('创作歌词',async()=>{
          if(window.confirm('按文案规则计费，生成后将替换当前歌名和歌词。继续？')) patch(await service.write(notes,music.style));
        })}>用经历写歌</button>
        <button className="primary-button" disabled={busy || songPending || unresolved || !music.lyrics.trim()} onClick={()=>run('提交歌曲',create)}>生成歌曲</button>
      </div>
    </>}
    {songPending && <div className="story-row">
      <span>{job.id ? '歌曲制作中，正在自动查询。' : '提交结果未确认，请在我的音乐中核对。'}</span>
      {job.id && <button disabled={busy} className="outline-button" onClick={()=>run('查询歌曲',()=>checkSong(job))}>查询歌曲</button>}
      <button disabled={busy} className="outline-button" onClick={()=>reset('job')}>已核对，解除等待</button>
    </div>}
    {job?.state==='failed' && <p role="alert">{job.message || '歌曲生成失败，请检查积分记录。'}</p>}
    <div className="story-row">
      <strong>选择歌曲版本</strong>
      <button className="outline-button" disabled={busy} onClick={()=>run('读取歌曲',()=>loadLibrary(1))}>我的音乐</button>
      {page>1 && <button className="outline-button" disabled={busy} onClick={()=>run('读取歌曲',()=>loadLibrary(page-1))}>上一页</button>}
      {page>0 && more && <button className="outline-button" disabled={busy} onClick={()=>run('读取歌曲',()=>loadLibrary(page+1))}>下一页</button>}
    </div>
    {page>0 && !library.length && <small>本页暂无歌曲</small>}
    {library.filter(item=>!tracksOf(item).length).map(item=><small key={item.id}>{item.title} · {item.status.label}</small>)}
    {tracks.length>0 && <select aria-label="歌曲版本" value={track?.key || ''} disabled={busy || unresolved} onChange={e=>choose(tracks.find(t=>t.key===e.target.value))}>
      <option disabled value="">请选择要使用的歌曲</option>
      {tracks.filter((t,i)=>tracks.findIndex(x=>x.key===t.key)===i).map((t,i)=><option key={t.key} value={t.key}>{i+1} · {t.title}</option>)}
    </select>}
    {track && <div className="story-row life-player">
      {track.cover && <img src={track.cover} width="64" height="64" alt="歌曲封面"/>}
      <strong>{track.title}</strong><audio controls src={track.url}/>
      <a href={track.url} target="_blank" rel="noopener noreferrer" download>下载歌曲</a>
      {mode==='music' && <button className="outline-button" disabled={busy} onClick={()=>go('mv')}>用这首歌做 MV</button>}
    </div>}
    {mode==='mv' && !track && <button className="outline-button" disabled={busy} onClick={()=>go('music')}>先创作人生音乐</button>}
    {mode==='mv' && track && <>
      <details open={!project.scenes.length || !!video}>
        <summary>快速 MV · 由音乐服务制作</summary>
        <div className="story-pair">
          <label>MV 名称<input disabled={busy || unresolved} value={music.videoTitle || ''} onChange={e=>patch({videoTitle:e.target.value})}/></label>
          <label>作者<input disabled={busy || unresolved} value={music.author} onChange={e=>patch({author:e.target.value})}/></label>
        </div>
        <div className="story-row">
          {canVideo ? <>
            <button className="outline-button" disabled={busy || unresolved || !music.author.trim() || !music.videoTitle?.trim()} onClick={()=>run('提交 MV',makeVideo)}>制作快速 MV</button>
            <button className="outline-button" disabled={busy} onClick={()=>run('查询 MV',()=>checkVideo())}>查询已有 MV</button>
          </> : <small>缺少音乐任务编号，请使用下方分镜制作。</small>}
          {unresolved && <><span>{video.state==='check'?'请核对提交结果':'正在自动查询 MV'}</span><button className="outline-button" disabled={busy} onClick={()=>reset('video')}>已核对，解除等待</button></>}
        </div>
        {video?.state==='failed' && <p role="alert">{video.message || 'MV 制作失败'}</p>}
        {video?.url && <><video controls className="story-preview" src={video.url}/><a href={video.url} target="_blank" rel="noopener noreferrer" download>下载 MV</a></>}
      </details>
      <strong>故事分镜 MV · 使用整首歌</strong>
      <small>每幕平分歌曲时长，短片循环播放，不生成旁白。可复用故事画面。合成时请保持页面在前台。</small>
      {!project.scenes.length && <button className="primary-button" disabled={busy} onClick={()=>run('生成分镜',()=>{
        if(window.confirm('将使用本集共用分镜，按文案规则计费。继续？')) return storyboard(notes || track.title,{title:track.title, lyrics:track.lyrics});
      })}>生成故事分镜</button>}
    </>}
    {notice && <small role="status">{notice}</small>}
  </div>;
}
