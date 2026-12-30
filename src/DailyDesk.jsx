import React,{useEffect,useRef,useState} from 'react';
import {ArrowRight,Check,Copy,Pause,Play,SlidersHorizontal,X} from 'lucide-react';
import {deskDay,deskSources,deskPicks,deskInstruction,parseDesk} from './dailyDesk.js';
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
  return <button className="daily-screen" style={{backgroundImage:'linear-gradient(#0005,transparent 30%,#031723d9 80%),url(/films/'+card.art+'.webp)'}}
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
  const stored=useRef(key&&read(key+date));
  const previous=key&&read(key+deskDay(Date.parse(date)-86400000));
  const assistant=scope&&read('director:flows:1:'+scope)?.defaultAssistant;
  const mounted=useRef(false);
  const [focus,setFocus]=useState(prefs.current.focus||'');
  const [auto,setAuto]=useState(!!prefs.current.auto);
  const [pool,setPool]=useState(null);
  const [edition,setEdition]=useState(stored.current||null);
  const [idx,select]=useState(0),[busy,setBusy]=useState(false),[msg,notify]=useState('');
  const [editing,edit]=useState(false);
  const dialog=useRef(null),request=useRef(null),started=useRef(false);
  const cards=edition?.cards||deskPicks(pool||[],date,prefs.current.focus);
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
    const controller=new AbortController();request.current=controller;setBusy(true);notify('');
    try{
      const profile=assistant?await prepareInstructions(tools,'',{id:assistant.id,name:assistant.name}):null;
      if(token!==getAccessToken()||controller.signal.aborted)return;
      const marker=key+'attempt';
      if(automatic){
        const saved=read(key+date);
        if(saved){setEdition(saved);return;}
        if(!read(key+'prefs')?.auto)return;
        if(read(marker)===date){notify('今天已尝试过自动撰稿。可查看对话历史，或手动重新生成。');return;}
        localStorage.setItem(marker,JSON.stringify(date));
      }
      const sample=deskPicks(pool,date,prefs.current.focus).map(x=>x.source).filter(Boolean);
      const candidates=[...new Set([...sample,...pool])].slice(0,32);
      const content=JSON.stringify({日期:date,方向:prefs.current.focus||'个人品牌与商业观察',
        昨日选题:previous?.cards?.map(x=>x.title)||[],候选:candidates.map(({title,source},i)=>[i,source,title])});
      let answer='';
      await sendDirector({token,content,interview:true,instruction:[profile?.instruction,deskInstruction].filter(Boolean).join('\n'),
        signal:controller.signal,onText:t=>{answer+=t;},onSaved:()=>{}});
      if(controller.signal.aborted||token!==getAccessToken())return;
      const next=parseDesk(answer,candidates);
      notify('三篇稿件已保存在本机。');
      select(0);edit(false);store({cards:next,author:profile?.item?.name||'喀理 AI',ai:true});
    }catch(e){
      if(!controller.signal.aborted)notify(e.code===401?'请重新登录。':e instanceof SyntaxError?'AI 返回内容不完整，已保留原稿。':e.message||'准备失败，已保留原稿。');
    }finally{request.current=null;if(!controller.signal.aborted)setBusy(false);}
  }
  useEffect(()=>{
    if(!pool||!key||!prefs.current.auto||started.current||edition)return;
    started.current=true;
    if(navigator.locks)navigator.locks.request(key+date,()=>generate(true));
    else generate(true);
  },[pool]);
  function settings(question){
    setFocus(typeof question==='string'?[prefs.current.focus,question].filter(Boolean).join(' ').slice(-300):prefs.current.focus||'');setAuto(!!prefs.current.auto);
    dialog.current.showModal();
  }
  function save(generateNow){
    if(!key){dialog.current.close();onLogin();return;}
    if(generateNow&&edition&&!window.confirm('重新生成会替换今天的三篇稿件，包括已修改的内容。继续吗？'))return;
    try{localStorage.setItem(key+'prefs',JSON.stringify({focus:focus.trim(),auto}));}
    catch{notify('无法保存设置，请检查浏览器存储。');dialog.current.close();return;}
    prefs.current={focus:focus.trim(),auto};dialog.current.close();
    notify(auto?'已开启。每天首次打开此页时准备一次。':'已保存，自动撰稿已关闭。');
    if(generateNow)generate();
  }
  function update(field,value){
    store({...edition,cards:cards.map((x,i)=>i===idx?{...x,[field]:value}:x),edited:true});
  }
  async function copy(text){
    try{await navigator.clipboard.writeText(text);notify('已复制');}catch{notify('复制失败，请选中文字手动复制。');}
  }
  const hour=(new Date().getUTCHours()+8)%24;
  return <div className="daily" translate="no">
    <div className="daily-bar">
      <span>喀理　 /　 今日选题　 ·　{date.replaceAll('-','.')}</span>
      <div><button onClick={settings} disabled={busy}><SlidersHorizontal size={15}/>创作偏好</button><button onClick={leave}>回工作台 <ArrowRight size={14}/></button></div>
    </div>
    <div className="daily-greeting">
      <h1>{hour<6?'夜深了':hour<12?'上午好':hour<18?'下午好':'晚上好'}{name?'，'+name:''}。</h1>
      <p>{busy?'正在为你写三篇口播，完成后会保存在本机。':edition?.ai?'今天的三篇口播已备好。选一条，改成你想说的话。':pool===null?'正在查看今天的新闻与媒体榜单…':pool.length?'三篇编辑样稿，配上今天的相关报道。':'暂时没有合适的当日线索，先看三篇常备稿。'}</p>
    </div>
    <div className="daily-grid">
      <div className="daily-list">
        <span>{edition?.ai?edition.author+' · AI 初稿':'喀理编辑样稿'}</span>
        {cards.map((x,i)=><button key={i} aria-pressed={idx===i} onClick={()=>{select(i);edit(false);notify('');}}>
          <b>0{i+1}</b><span><small>{x.label}</small>{x.title||'未命名'}</span>
        </button>)}
        <button className="daily-action" onClick={settings} disabled={busy||!pool}>{busy?'正在撰稿…':edition?.ai?'调整创作方向':'按我的风格写三篇'}<ArrowRight size={16}/></button>
        {prefs.current.auto&&<small>已开启每日自动撰稿</small>}
      </div>
      <article>
        <div className="daily-note"><span>{card.why}</span>
          {card.source?<small>相关线索 · {card.source.source}　{card.source.url?<a href={card.source.url} target="_blank" rel="noopener noreferrer">{card.source.title} ↗</a>:card.source.title}</small>:<small>常备选题 · 无新闻引用</small>}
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
        <small role="status">{msg}</small>
      </article>
      <Preview key={idx+':'+card.title+':'+card.script} card={card}/>
    </div>
    <div className="daily-follow"><strong>{previous?.cards?.length?'接着昨天的稿子讲':'下一条可以讲'}</strong>
      {(previous?.cards?.length?previous.cards.slice(0,2):[card]).map((x,i)=><button key={i} disabled={busy} onClick={()=>settings(x.follow)}>{x.follow}<ArrowRight size={14}/></button>)}
    </div>
    <dialog ref={dialog}>
      <div className="daily-bar"><strong>让喀理提前备稿</strong><button aria-label="关闭" onClick={()=>dialog.current.close()}><X size={18}/></button></div>
      {!key?getAccessToken()?<p>暂时无法识别账号，请刷新后再设置，以免混用稿件。</p>:<><p>登录后，按你的创作方向和默认智能体写三篇口播。</p><button className="daily-action" onClick={()=>{dialog.current.close();onLogin();}}>登录</button></>:<>
      <label>你想影响谁？最想聊什么？<textarea rows={3} maxLength={300} value={focus} onChange={e=>setFocus(e.target.value)} placeholder="例如，面向中小企业主，聊 AI 获客。习惯先算账，再提建议。"/></label>
      <p>{assistant?'使用默认智能体 · '+assistant.name:'未设置默认智能体，将按上面的说明撰稿。'}</p>
      <label><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/> 每天首次打开今日选题时，自动撰稿一次</label>
      <p>仅限此设备和账号，按北京时间计算。每次撰稿调用一次 AI 对话，按账号规则计费并保存对话记录。会发送创作方向、候选标题和昨日选题。不会自动制作或发布视频。</p>
      <div className="daily-actions"><button className="daily-action" disabled={!pool} onClick={()=>save(true)}>保存并生成三篇</button><button onClick={()=>save(false)}>只保存设置</button></div>
      </>}
    </dialog>
  </div>;
}
