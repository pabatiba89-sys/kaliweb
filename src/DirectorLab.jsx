import {Job,ProductionPanel,QuickClip} from './DirectorProduction.jsx';
import React,{useState,useRef,useEffect} from 'react';
import {ArrowUp,Clapperboard} from 'lucide-react';
import {apiFetch,getAccessToken} from './api.js';
import {examples,sendDirector,restoreDraft,productionPlan,productionModes} from './directorLab.js';
import './directorLab.css';

export default function DirectorLab({authed,onLogin,scope,tools,authVersion,language}){
  const [working,setWorking]=useState(false);
  const [panel,setPanel]=useState(null);
  const storageKey=scope?'director:tasks:'+scope:null;
  const [jobs,setJobs]=useState(()=>{
    try{const items=storageKey&&JSON.parse(localStorage.getItem(storageKey));return Array.isArray(items)?items:[];}catch{return [];}
  });
  useEffect(()=>{
    if(storageKey)try{localStorage.setItem(storageKey,JSON.stringify(jobs));}catch{setError('本机无法保存任务，请记下任务编号。');}
  },[jobs,storageKey]);
  function open(mode,script='',imageUrl='',video=null){
    if(working||busy)return;
    const revision=crypto.randomUUID();
    const title=(script.split('\n')[0]||video?.title||productionModes[mode]).slice(0,30);
    setPanel({mode,script,title,video,revision,productionType:mode,source:'videoChat',
      prompt:{revision,text:script,source:imageUrl?'image-story':'director',imageUrl}});
  }
  function created(task){
    const next={...task,key:crypto.randomUUID(),conversation:id,after:rows.length};
    setJobs(old=>[next,...old].slice(0,100));setPanel(null);
    requestAnimationFrame(()=>{if(feed.current)feed.current.scrollTop=feed.current.scrollHeight;});
  }
  const [rows,setRows]=useState([]);
  const [id,setId]=useState(null);
  const [input,setInput]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [list,setList]=useState(null);
  const [page,setPage]=useState(1);
  const [more,setMore]=useState(false);
  const [check,setCheck]=useState(false);
  const drafts=useRef(new Map());
  const feed=useRef(null), lock=useRef(false), abort=useRef(null);
  useEffect(()=>()=>abort.current?.abort(),[]);
  useEffect(()=>{if(feed.current)feed.current.scrollTop=feed.current.scrollHeight;},[rows,busy]);
  function begin(){
    if(lock.current)return false;
    lock.current=true;setBusy(true);setError('');return true;
  }
  function end(){lock.current=false;setBusy(false);}
  function stash(){
    if(input.trim())drafts.current.set(id,{text:input,uncertain:check});
    else drafts.current.delete(id);
  }
  function reset(){
    stash();
    const pending=drafts.current.get(null);
    setInput(pending?.text||'');setCheck(!!pending?.uncertain);
    setRows([]);setId(null);setList(null);setError('');
  }
  async function history(n=1,target=null){
    if(!begin())return;
    try{
      const result=await apiFetch('/api/chat/conversations'+(target?'/'+target:''),{
        params:target?{}:{page:n,page_size:20},timeoutMs:15000});
      if(!result.ok){
        if(result.authMissing||result.status===401||Number(result.raw?.code)===401)onLogin();
        throw Error(result.message||'无法读取历史对话');
      }
      const data=result.data;
      if(target){
        const messages=data.messages.filter(x=>['user','assistant'].includes(x.role)&&typeof x.content==='string');
        stash();
        setInput(restoreDraft(drafts.current,target,messages));
        if(id===null&&check)restoreDraft(drafts.current,null,messages);
        setRows(messages);setId(target);setCheck(false);setList(null);
      }else{
        setList(data.list||[]);setPage(n);setMore(n*20<Number(data.total));
      }
    }catch(e){setError(e.message);}finally{end();}
  }
  async function send(){
    const content=input.trim();
    if(!content||check||working||!begin())return;
    const controller=new AbortController();
    abort.current=controller;
    let reply='',meta;
    const render=()=>setRows([...rows,{role:'user',content},{role:'assistant',content:reply,meta}]);
    setInput('');render();
    try{
      await sendDirector({token:getAccessToken(),id,content,signal:controller.signal,
        onText:part=>{reply+=part;render();},
        onSaved:value=>{drafts.current.delete(id);meta=value;setId(value.conversation_id);render();}});
    }catch(e){
      if(controller.signal.aborted)return;
      if(e.code===401)onLogin();
      if(!meta)setInput(content);
      const uncertain=!e.code||[409,404,500].includes(e.code);
      if(!meta)setRows(reply?[...rows,{role:'user',content},{role:'assistant',content:reply,incomplete:true}]:rows);
      if(uncertain)setCheck(true);
      setError(meta?'后台已确认保存，请查看历史，不要重复发送。':uncertain?
        '会话状态待核对，请打开历史对话确认后继续，避免重复扣分。':e.message);
    }finally{end();}
  }
  if(!authed)return <section className="kdl"><div className="kdl-intro">
    <h2>AI 导演实验室</h2><button onClick={onLogin}>登录后开始创作</button>
  </div></section>;
  function results(after){
    return jobs.filter(j=>j.conversation===id&&Math.min(j.after,rows.length)===after).slice().reverse().map(j=>
      <Job key={j.key} job={j} tools={tools} open={open} update={next=>setJobs(old=>old.map(x=>x.key===next.key?next:x))}/>);
  }
  return <><section className="kdl">
    <header><Clapperboard size={21}/> AI 导演实验室
      <button disabled={busy||working} onClick={()=>list?setList(null):history()}>{list?'返回对话':'历史对话'}</button>
      <button disabled={busy||working} onClick={reset}>新对话</button>
    </header>
    {list?<div className="kdl-feed kdl-history">
      <small>最近对话 · 含文案助手记录</small>
      {!list.length&&<p>暂无历史对话</p>}
      {list.map(item=>{
        const target=Number(item.conversation_id??item.id);
        return <button key={target} disabled={busy||!Number.isSafeInteger(target)||target<=0}
          onClick={()=>history(page,target)}>{item.title||item.topic||'对话 '+target}</button>;
      })}
      <button disabled={busy||page===1} onClick={()=>history(page-1)}>上一页</button>
      <button disabled={busy||!more} onClick={()=>history(page+1)}>下一页</button>
    </div>:<div ref={feed} className="kdl-feed" aria-live="polite">
      {!rows.length&&<div className="kdl-intro"><small>KALI / DIRECTOR LAB</small>
        <h2>今天想拍什么？</h2><p>说说你想拍给谁看，或者从一个例子开始。</p>
        {Object.entries(examples).map(([k,v])=><button disabled={busy||working} key={k} onClick={()=>setInput(v)}>{k}</button>)}
      </div>}
      {results(0)}
      {rows.map((r,i)=>{
        const {suggested,script,display}=productionPlan(r.content,rows[i-1]?.content);
        return <React.Fragment key={i}>{r.role==='user'?<p className="kdl-user">{r.content}</p>:
        <article>{display||(busy?'正在构思…':'')}
          {r.incomplete&&<small>回复未完成，保存状态未确认</small>}
          {r.meta&&<small>第 {r.meta.round_no} 轮 · 消耗 {r.meta.credits_used} 积分 · 剩余 {r.meta.credits_remaining} 积分</small>}
          {!busy&&!r.incomplete&&script&&<div className="kdl-actions">
            <button disabled={working} className="kdl-make" onClick={()=>open(suggested,script)}>制作 · {productionModes[suggested]}</button>
            <select disabled={working} aria-label="其他制作方式" value="" onChange={e=>open(e.target.value,script)}>
              <option value="" disabled>其他制作方式</option>
              {Object.entries(productionModes).map(([key,name])=><option key={key} value={key}>{name}</option>)}
            </select></div>}
          {!busy&&!r.incomplete&&script&&i===rows.length-1&&<QuickClip key={id+':'+i} script={script} created={created} working={setWorking}/>}
        </article>}{results(i+1)}</React.Fragment>;
      })}
    </div>}
    {check&&!list&&<div>
      <button disabled={busy||working} onClick={()=>history(1,id)}>{id?'重新读取当前会话':'核对最近对话'}</button>
      {input&&<button disabled={busy||working} onClick={()=>{if(confirm('请先核对后台历史。若已保存，再发会再次扣分。确认恢复编辑？')){setCheck(false);setError('');}}}>恢复编辑</button>}
    </div>}
    {error&&<p role="alert">{error}</p>}
    {!list&&<footer><textarea disabled={busy||working||check} aria-label="创作需求" maxLength={16000} value={input} onChange={e=>setInput(e.target.value)}
      placeholder={id?'继续修改这条方案…':'描述你的想法…'}
      onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing&&e.keyCode!==229){e.preventDefault();send();}}}/>
      <button disabled={busy||working||check||!input.trim()} aria-label="发送" onClick={send}><ArrowUp/></button></footer>}
    <small>每轮成功消耗 1 积分，发送前至少需 2 积分。视频、图片和音乐另计积分。</small>
  </section>
    {panel&&<ProductionPanel key={panel.revision} draft={panel} tools={tools} language={language} authVersion={authVersion}
      onLogin={onLogin} open={open} close={()=>setPanel(null)} created={created}
      ask={text=>{setPanel(null);setInput(text);}}/>}
  </>;
}
