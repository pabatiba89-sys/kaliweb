import {useState} from 'react';
import {scenes} from './videoScenePresets.js';
import './videoScenes.css';

const labels={images:'人物照',frame:'产品图',videos:'参考视频',audios:'声音'};
const formats={images:'image/*',frame:'image/*',videos:'video/*',audios:'audio/*'};
const symbols=['▶','◎','♫','↗','◇','◐'];

export default function VideoScenes({initialCode,imageEntry,videos,scope,upload,apply,more,disabled,onLogin}) {
  const key='kali:video-scenes:'+scope;
  const [saved,setSaved]=useState(()=>{try{return scope && JSON.parse(localStorage.getItem(key)) || [];}catch{return [];}});
  const [limit,setLimit]=useState(3);
  const [mine,setMine]=useState(false);
  const [query,setQuery]=useState('');
  const preset=scenes.find(s=>s.code===initialCode);
  const [selected,setSelected]=useState(preset?.code||'');
  const [prompt,setPrompt]=useState(preset?.prompt||'');
  const [assets,setAssets]=useState({});
  const [loading,setLoading]=useState('');
  const [error,setError]=useState('');
  const list=scenes.filter(s=>(!mine || saved.includes(s.code)) && [s.code,s.title,s.prompt].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a,b)=>Number(!b.slots.length===!imageEntry)-Number(!a.slots.length===!imageEntry));
  function favorite(code){
    if(!scope)return onLogin();
    const next=saved.includes(code)?saved.filter(c=>c!==code):[...saved,code];
    try{localStorage.setItem(key,JSON.stringify(next));setSaved(next);}catch{setError('收藏保存失败，请检查本机存储。');}
  }
  async function pick(event,slot){
    const file=event.target.files[0];
    event.target.value='';
    if(!file)return;
    setLoading(slot);setError('');
    try{
      const asset=await upload(file,slot);
      if(asset)setAssets(old=>({...old,[slot]:asset}));
    }catch(e){setError(e.message);}
    finally{setLoading('');}
  }
  const select=(scene,video)=>{
    if(selected!==scene.code)setPrompt(scene.prompt);
    setSelected(scene.code);setError('');
    if(video)setAssets(old=>({...old,videos:{url:video.videoUrl,name:video.prompt,duration:video.duration}}));
  };
  const active=scenes.find(s=>s.code===selected);
  const clips=videos.filter(v=>v.videoUrl && v.duration>0);
  return <section className="video-scenes">
    <header><div><h2>爆款同款</h2><small>选效果，换素材，确认积分后生成。请仅使用本人或已获授权的素材。</small></div>
      <div>{['全部模板','我的收藏'].map((name,i)=><button key={name} aria-pressed={mine===!!i} onClick={()=>setMine(!!i)}>{name}</button>)}</div>
    </header>
    <input type="search" placeholder="搜索五位模板码或效果名称" value={query} onChange={e=>setQuery(e.target.value)}/>
    {active && <article className="vs-edit">
      <header><strong>{active.title}</strong><button disabled={!!loading} onClick={()=>setSelected('')}>关闭</button></header>
      <label>同款描述<textarea rows={3} value={prompt} onChange={event=>setPrompt(event.target.value)}/></label>
      {active.slots.some(k=>k==='images') && <small>模型根据参考素材重新生成画面，人物相似度和口型同步效果可能有偏差。</small>}
      <div className="vs-files">{active.slots.map(slot=><label key={slot}>
        <strong>{labels[slot]}</strong>
        {assets[slot] && (slot==='videos'?<video controls playsInline src={assets[slot].url}/>:slot==='audios'?<audio controls src={assets[slot].url}/>:<img src={assets[slot].url} alt={labels[slot]}/>)}
        <input type="file" accept={formats[slot]} disabled={!!loading} onChange={e=>pick(e,slot)}/>
        <small>{loading===slot?'上传中…':assets[slot]?.name}</small>
      </label>)}</div>
      {active.slots.includes('videos') && clips.length>0 && <select aria-label="从成片库选择" disabled={!!loading} value={assets.videos?.url || ''} onChange={e=>select(active,clips.find(v=>v.videoUrl===e.target.value))}>
        <option value="" disabled>或从成片库选择</option>{clips.map(v=><option key={v.id} value={v.videoUrl}>{v.prompt.slice(0,48)}</option>)}</select>}
      <button className="primary-button" disabled={disabled || !prompt.trim() || !!loading || active.slots.some(k=>!assets[k])} onClick={()=>{
        try{apply({...active,prompt:prompt.trim()},Object.fromEntries(active.slots.map(k=>[k,assets[k]])));}catch(e){setError(e.message);}
      }}>带入创作并试算积分</button>
    </article>}
    {error && <p role="alert">{error}</p>}
    {!active && !mine && !query && clips.length>0 && <><h3>从我的成片做同款</h3><div className="vs-grid">{clips.slice(0,limit).map(v=><article key={v.id}>
      <video controls playsInline preload="metadata" src={v.videoUrl}/><strong>{v.prompt.slice(0,48)}</strong>
      <footer>{scenes.slice(0,2).map(s=><button disabled={!!loading} key={s.code} onClick={()=>{select(s,v);document.querySelector('.video-scenes').scrollIntoView();}}>{s.title}</button>)}</footer>
    </article>)}</div>{(limit<clips.length || more) && <button onClick={()=>{if(limit>=clips.length)more();setLimit(limit+6);}}>加载更多成片</button>}</>}
    <h3>效果模板</h3>
    <div className="vs-grid">{list.map(s=><article key={s.code}>
      <div className={'vs-art vs-'+s.code}><b>{symbols[scenes.indexOf(s)]}</b><strong>{s.title}</strong></div>
      <header><code>{s.code}</code><small>{s.slots.map(k=>labels[k]).join(' + ') || '无需上传'}</small></header>
      <footer><button aria-pressed={saved.includes(s.code)} onClick={()=>favorite(s.code)}>{saved.includes(s.code)?'已收藏':'收藏'}</button>
        <button disabled={!!loading} onClick={()=>{select(s);document.querySelector('.video-scenes').scrollIntoView({block:'start'});}}>使用模板 ↗</button></footer>
    </article>)}</div>
    {!list.length && <p>{mine?'没有匹配的收藏，试试全部模板。':'没有找到匹配模板。'}</p>}
  </section>;
}
