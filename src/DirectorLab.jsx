import React,{useState,useRef,useEffect} from 'react';
import {ArrowUp,Clapperboard} from 'lucide-react';
import {apiFetch} from './api.js';
import {demo,examples,validPlan} from './directorLab.js';
import './directorLab.css';

const live=import.meta.env.VITE_DIRECTOR_API!=='false';
export default function DirectorLab({scope,authed,onLogin}) {
  const key='director:bailian:'+live+':'+scope;
  const [turns,setTurns]=useState(()=>{
    try {const rows=JSON.parse(sessionStorage.getItem(key)); if(scope&&Array.isArray(rows)&&rows.every(validPlan))return rows;}catch{}
    return [];
  });
  const [input,setInput]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const feed=useRef(null);
  const current=turns.at(-1);
  useEffect(()=>{
    if(scope)try{sessionStorage.setItem(key,JSON.stringify(turns));}catch{setError('草稿未能保存，请保留当前页面。');}
    if(feed.current) feed.current.scrollTop=feed.current.scrollHeight;
  },[turns,busy,scope,key]);

  async function send(){
    const message=input.trim();
    if(!message||busy)return;
    setBusy(true);setError('');
    try{
      let data;
      if(live){
        const res=await apiFetch(window.location.origin+'/api/director/chat',{method:'POST',timeoutMs:60000,
          body:{request_id:crypto.randomUUID(),message,project:current?.project??null}});
        if(res.authMissing || res.status===401){onLogin();throw Error('请重新登录后再发送。');}
        if(res.data?.reason==='profile_unavailable')throw Error('暂时无法核验账号，请稍后重试，无需重新登录。');
        if(!res.ok)throw Error(({503:'百炼服务尚未配置',429:'请求过于频繁，请稍后再试'}[res.status]||'百炼请求失败，已保留输入。'));
        data=res.data;
      }else data=demo(message,current?.project);
      if(!validPlan(data))throw Error('返回的方案格式不完整，已保留原稿。');
      setTurns([...turns,{message,reply:data.reply,project:data.project,cost:data.usage?.cost_cny}]);
      setInput('');
    }catch(e){setError(e.message);}
    finally{setBusy(false);}
  }
  if(!authed) return <section className="kdl"><div className="kdl-intro">
    <h2>AI 导演实验室</h2><p>登录后即可创作视频方案和分镜。</p>
    <button onClick={onLogin}>登录后开始创作</button>
  </div></section>;
  return <section className="kdl">
    <header><Clapperboard size={21}/> AI 导演实验室
      <small>{live?'阿里云百炼 · 仅策划':'本地演示 · 不消耗积分'}</small>
      <button disabled={busy||!current} onClick={()=>{if(confirm('清空本次对话与方案？')){setTurns([]);setInput('');setError('');}}}>清空对话</button>
    </header>
    <div ref={feed} className="kdl-feed" aria-live="polite">
      {!current&&<div className="kdl-intro"><small>KALI / DIRECTOR LAB</small>
        <h2>今天想拍什么？</h2><p>说说拍给谁看、手头有什么素材。先看分镜，再聊修改。</p>
        {Object.entries(examples).map(([k,v])=><button disabled={busy} key={k} onClick={()=>setInput(v)}>{k}</button>)}
      </div>}
      {turns.map(({message,reply,project:p,cost},i)=><div key={i}>
        <p className="kdl-user">{message}</p><p>{reply}</p>
        <article><small>方案 V{i+1}　·　{p.type}　/　{p.seconds} 秒　/　{p.ratio}</small>
          <p>{p.brief}</p>
          {p.shots.map((shot,j)=><div key={j}><small>{String(j+1).padStart(2,'0')}</small>　{shot}</div>)}
          {!!p.notes.length&&<details><summary>修改记录</summary>{p.notes.map((n,j)=><p key={j}>{n}</p>)}</details>}
          {live&&<small>{Number.isFinite(cost)?'本轮模型成本 ¥'+cost.toFixed(5):'本轮成本未返回'}</small>}
        </article></div>)}
      {busy&&<p>正在整理分镜…</p>}
    </div>
    {error&&<p role="alert">{error}</p>}
    <footer><textarea disabled={busy} aria-label="创作需求" maxLength={3000} value={input} onChange={e=>setInput(e.target.value)}
      placeholder={current?'例如，改成45秒，第二个镜头换成茶园航拍':'描述你的想法，或点击上方示例…'}
      onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing&&e.keyCode!==229){e.preventDefault();send();}}}/>
      <button disabled={busy||!input.trim()} aria-label="发送" onClick={send}><ArrowUp/></button></footer>
    <small>仅生成文字方案，暂不制作视频。{scope?'草稿保存在当前标签页。':'离开页面后草稿不保留。'}</small>
  </section>;
}
