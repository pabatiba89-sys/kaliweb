import React,{useEffect,useRef,useState} from 'react';
import {ArrowRight,Check,Copy,Pause,Play,SlidersHorizontal,X} from 'lucide-react';
import {deskDay,deskSources,deskCandidates,verifiedEdition,deskInstruction,parseDesk} from './dailyDesk.js';
import {videoDraft} from './interview.js';
import {prepareInstructions} from './directorInstructions.js';
import {sendDirector} from './directorLab.js';
import {getAccessToken} from './api.js';
import './dailyDesk.css';

function read(key){
  try{return JSON.parse(localStorage.getItem(key));}catch{return null;}
}
function Preview({card}){
  const [playing,play]=useState(false),[frame,jump]=useState(0);
  const frames=[card.title,...(card.script.match(/[^。！？；，、\n]{1,19}[。！？；，、]?/gu)||[])];
  useEffect(()=>{
    if(!playing)return;
    const timer=setTimeout(()=>{
      if(frame>=frames.length-1){play(false);jump(0);}
      else jump(frame+1);
    },Math.max(1250,frames[frame].length*210));
    return ()=>clearTimeout(timer);
  },[playing,frame,card.script]);
  return <button className="daily-screen" style={{backgroundImage:'linear-gradient(145deg,#235950,#101a28 70%)'}}
    onClick={()=>play(!playing)} aria-label={playing?'暂停预览':'播放字幕预览'}>
    <span>喀理　/　字幕预览</span>
    <strong key={frame}>{frames[frame]}</strong>
    <span>{playing?<Pause size={18}/>:<Play size={18}/>} {playing?'暂停':'播放'}　·　静音</span>
    <progress max={frames.length} value={frame+1}/>
  </button>;
}

export default function DailyDesk(props){
  const [date,setDate]=useState(()=>deskDay());
  useEffect(()=>{
    const check=()=>{if(!document.hidden)setDate(deskDay());};
    document.addEventListener('visibilitychange',check);
    return ()=>document.removeEventListener('visibilitychange',check);
  },[]);
  return <Edition key={date} date={date} {...props}/>;
}

function Edition({date,scope,tools,loadNews,name,onLogin,make,leave}){
  const key=scope?'kali:daily:'+scope+':':'';
  const prefs=useRef(key&&read(key+'prefs')||{});
  const stored=useRef(key&&verifiedEdition(read(key+date)));
  const previous=key&&verifiedEdition(read(key+deskDay(Date.parse(date)-86400000)));
  const defaultAgent=scope&&read('director:flows:1:'+scope)?.defaultAssistant;
  const [agents,setAgents]=useState(null);
  const [agentError,setAgentError]=useState('');
  const [agentId,setAgentId]=useState(String(prefs.current.agentId??defaultAgent?.id??''));
  const [received,setReceived]=useState(0);
  const mounted=useRef(false);
  useEffect(()=>{
    if(!scope)return;
    let active=true;
    tools.instructionSets().then(list=>{if(active)setAgents(list);}).catch(e=>{
      if(active){setAgents([]);setAgentError(e.message||'智能体读取失败');}
    });
    return ()=>{active=false;};
  },[scope]);
  const [focus,setFocus]=useState(prefs.current.focus||'');
  const [auto,setAuto]=useState(!!prefs.current.auto);
  const [pool,setPool]=useState(null);
  const [edition,setEdition]=useState(stored.current||null);
  const [idx,select]=useState(0),[busy,setBusy]=useState(false),[msg,notify]=useState('');
  const [editing,edit]=useState(false);
  const dialog=useRef(null),request=useRef(null),started=useRef(false);
  const cards=edition?.cards||[];
  const card=cards[idx];
  function store(next){
    setEdition(next);
    if(key)try{localStorage.setItem(key+date,JSON.stringify(next));}catch{notify('本机无法保存，请及时复制稿件。');}
  }
  useEffect(()=>{
    let current=true;mounted.current=true;
    loadNews().then(rows=>{if(current)setPool(deskSources(rows,date));}).catch(()=>{if(current)setPool([]);});
    return ()=>{current=false;mounted.current=false;request.current?.abort();};
  },[]);
  async function generate(automatic=false){
    if(!mounted.current||request.current||!pool||!scope||date!==deskDay())return;
    const token=getAccessToken();
    if(!token)return onLogin();
    setReceived(0);
    const controller=new AbortController();request.current=controller;setBusy(true);notify('');
    try{
      const selected=String(prefs.current.agentId??defaultAgent?.id??'');
      const assistant=selected&&agents?.find(item=>String(item.id)===selected);
      if(selected&&!assistant)throw Error('已选智能体不可用，请重新选择。');
      const profile=assistant?await prepareInstructions(tools,'',null,assistant):null;
      if(!profile&&!prefs.current.focus?.trim()&&!pool.length)throw Error('未找到今天的新闻，请填写创作方向或选择智能体。');
      if(token!==getAccessToken()||controller.signal.aborted)return;
      const marker=key+'attempt';
      if(automatic){
        const saved=verifiedEdition(read(key+date));
        if(saved){setEdition(saved);return;}
        if(!read(key+'prefs')?.auto)return;
        if(read(marker)===date){notify('今天已尝试过自动撰稿。可查看对话历史，或手动重新生成。');return;}
      }
      if(automatic||prefs.current.auto)localStorage.setItem(marker,JSON.stringify(date));
      const candidates=deskCandidates(pool,prefs.current.focus);
      const content=JSON.stringify({日期:date,方向:prefs.current.focus||'',
        昨日选题:previous?.cards?.map(x=>x.title)||[],候选:candidates.map(({title,source},i)=>[i,source,title])});
      let answer='';
      const saved=await sendDirector({token,content,interview:true,instruction:[profile?.instruction,deskInstruction].filter(Boolean).join('\n'),
        signal:controller.signal,onText:t=>{answer+=t;if(mounted.current)setReceived(answer.length);},onSaved:()=>{}});
      if(controller.signal.aborted||token!==getAccessToken())return;
      const next=parseDesk(answer,candidates);
      notify('三篇稿件已保存在本机。');
      select(0);edit(false);store({conversationId:saved.conversation_id,cards:next,author:profile?.item?.name||'喀理 AI',ai:true});
    }catch(e){
      if(e.code===401&&!controller.signal.aborted)onLogin();
      if(!controller.signal.aborted)notify(e.code===401?'请重新登录。':e instanceof SyntaxError?'AI 返回格式不完整，请到对话历史查看原文。':e.message||'生成失败，请稍后重试。');
    }finally{request.current=null;if(!controller.signal.aborted)setBusy(false);}
  }
  useEffect(()=>{
    if(!pool||!agents||!key||!prefs.current.auto||started.current||edition)return;
    started.current=true;
    if(navigator.locks)navigator.locks.request(key+date,()=>generate(true));
    else generate(true);
  },[pool,agents]);
  function settings(question){
    setAgentId(String(prefs.current.agentId??defaultAgent?.id??''));

    setFocus(typeof question==='string'?[prefs.current.focus,question].filter(Boolean).join(' ').slice(-300):prefs.current.focus||'');setAuto(!!prefs.current.auto);
    dialog.current.showModal();
  }
  function save(generateNow){
    if(!key){dialog.current?.close();onLogin();return;}
    if(generateNow&&edition&&!window.confirm('重新生成会替换今天的三篇稿件，包括已修改的内容。继续吗？'))return;
    try{localStorage.setItem(key+'prefs',JSON.stringify({focus:focus.trim(),auto,agentId}));}
    catch{notify('无法保存设置，请检查浏览器存储。');dialog.current?.close();return;}
    prefs.current={focus:focus.trim(),auto,agentId};dialog.current?.close();
    notify(auto?'已开启。每天首次打开此页时准备一次。':'已保存，自动撰稿已关闭。');
    if(generateNow)generate();
  }
  function update(field,value){
    store({...edition,cards:cards.map((x,i)=>i===idx?{...x,[field]:value}:x),edited:true});
  }
  async function copy(text){
    try{await navigator.clipboard.writeText(text);notify('已复制');}catch{notify('复制失败，请选中文字手动复制。');}
  }
  const invalidAgent=!!agentId&&agents&&!agents.some(x=>String(x.id)===agentId);
  const setup=<>
    <label>创作智能体
      <select value={agentId} disabled={busy||!agents} onChange={e=>setAgentId(e.target.value)}>
        <option value="">{agents?'由喀理 AI 直接撰稿':'正在读取智能体…'}</option>
        {invalidAgent&&<option value={agentId}>原智能体不可用，请重新选择</option>}
        {agents?.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
      </select>
    </label>
    {agentError&&<small role="alert">{agentError}</small>}
    <label>今天想影响谁，解决什么问题？<textarea rows={3} disabled={busy} maxLength={300} value={focus} onChange={e=>setFocus(e.target.value)}
      placeholder="写下你的受众、业务或客户提问。留空时由 AI 根据智能体和今天的新闻选题。"/></label>
    <label><input type="checkbox" checked={auto} disabled={busy} onChange={e=>setAuto(e.target.checked)}/> 每天首次打开此页自动撰稿一次</label>
    <p>每次撰稿调用一次喀理 AI 对话，按账号规则计费并保存对话记录。内容包含创作方向、候选标题和昨日选题。不会自动制作或发布视频。</p>
    <div className="daily-actions"><button className="daily-action" disabled={busy||!pool||!agents||invalidAgent} onClick={()=>save(true)}>{busy?'AI 撰稿中…':edition?'重新生成三篇':'让 AI 写三篇'}</button>
    <button disabled={busy} onClick={()=>save(false)}>只保存设置</button></div>
  </>;
  const hour=(new Date().getUTCHours()+8)%24;
  return <div className="daily" translate="no">
    <div className="daily-bar">
      <span>喀理　 /　 今日选题　 ·　{date.replaceAll('-','.')}</span>
      <div>{edition&&<button onClick={settings} disabled={busy}><SlidersHorizontal size={15}/>创作偏好</button>}<button onClick={leave}>回工作台 <ArrowRight size={14}/></button></div>
    </div>
    <div className="daily-greeting">
      <h1>{hour<6?'夜深了':hour<12?'上午好':hour<18?'下午好':'晚上好'}{name?'，'+name:''}。</h1>
      <p>{busy?(received?'AI 正在撰稿，已接收 '+received+' 个字符…':'正在读取创作资料并等待 AI 回复…'):edition?'今天的三篇口播已备好。':pool===null?'正在读取今天的新闻…':pool.length?'已找到 '+pool.length+' 条当日线索。选好智能体后，让 AI 为你选题、写稿。':'没有可用的当日新闻，可按你的业务方向撰稿。'}</p>
      {msg&&<p role="status">{msg}</p>}
    </div>
    {!edition?<div className="daily-start">
      <div>{key?setup:getAccessToken()?<p>暂时无法识别账号，请刷新后重试。</p>:<button className="daily-action" onClick={onLogin}>登录后使用 AI 撰稿 <ArrowRight size={16}/></button>}</div>
      <aside><strong>今日新闻线索</strong>
        {deskCandidates(pool||[],focus).slice(0,5).map(item=><div key={item.title}><small>{item.source}</small>
          {item.url?<a href={item.url} target="_blank" rel="noopener noreferrer">{item.title} ↗</a>:item.title}</div>)}
        {pool&&!pool.length&&<small>暂未获取到当日线索</small>}
      </aside>
    </div>:<>
    <div className="daily-grid">
      <div className="daily-list">
        <span>{edition.author} · {edition.edited?'已编辑':'AI 初稿'}</span>
        <small>对话记录 #{edition.conversationId}</small>
        {cards.map((x,i)=><button key={i} aria-pressed={idx===i} onClick={()=>{select(i);edit(false);notify('');}}>
          <b>0{i+1}</b><span><small>{x.label}</small>{x.title||'未命名'}</span>
        </button>)}
        <button className="daily-action" onClick={settings} disabled={busy||!pool}>{busy?'正在撰稿…':'调整创作方向'}<ArrowRight size={16}/></button>
        {prefs.current.auto&&<small>已开启每日自动撰稿</small>}
      </div>
      <article>
        <div className="daily-note"><span>{card.why}</span>
          {card.source?<small>相关线索 · {card.source.source}　{card.source.url?<a href={card.source.url} target="_blank" rel="noopener noreferrer">{card.source.title} ↗</a>:card.source.title}</small>:<small>AI 自拟选题 · 无新闻引用</small>}
        </div>
        {editing?<><input aria-label="标题" value={card.title} maxLength={80} onChange={e=>update('title',e.target.value)}/><textarea aria-label="口播正文" value={card.script} maxLength={1600} rows={8} onChange={e=>update('script',e.target.value)}/></>:<><h2>{card.title}</h2><p>{card.script}</p></>}
        <small>{card.topic}　·　约 {Math.ceil(card.script.length/4.5)} 秒</small>
        <div className="daily-actions">
          <button className="daily-action" disabled={busy||!pool||!card.script.trim()||!card.title.trim()} onClick={()=>{
            if(!getAccessToken())return onLogin();
            store({...edition,cards});make(videoDraft(card));
          }}>去制作视频 <ArrowRight size={16}/></button>
          <button disabled={busy||!pool} onClick={()=>edit(!editing)}>{editing?<><Check size={15}/>完成</>:'改稿'}</button>
          <button onClick={()=>copy(card.script)}><Copy size={15}/>复制</button>
        </div>

      </article>
      <Preview key={idx+':'+card.title+':'+card.script} card={card}/>
    </div>
    <div className="daily-follow"><strong>{previous?.cards?.length?'接着昨天的稿子讲':'下一条可以讲'}</strong>
      {(previous?.cards?.length?previous.cards.slice(0,2):[card]).map((x,i)=><button key={i} disabled={busy} onClick={()=>settings(x.follow)}>{x.follow}<ArrowRight size={14}/></button>)}
    </div>
    <dialog ref={dialog}>
      <div className="daily-bar"><strong>让喀理提前备稿</strong><button aria-label="关闭" onClick={()=>dialog.current?.close()}><X size={18}/></button></div>
      {setup}
    </dialog></>}
  </div>;
}
