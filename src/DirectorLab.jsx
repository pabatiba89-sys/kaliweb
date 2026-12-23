import {resolveSelection,needsInterpretation,modelSelection,selectionInstruction} from './directorSelection.js';
import {command,detectFlow,inspectAssets,direction,currentPlan} from './directorAgent.js';
import DirectorReply from './DirectorReply.jsx';
import FlowSettings from './DirectorFlowSettings.jsx';
import {flows,buildSettings,flowSteps,missingSteps,flowInstruction} from './directorFlows.js';
import DirectorAssets from './DirectorAssets.jsx';
import {labels,chooseAsset,readyMode} from './directorAssets.js';
import {Job,ProductionPanel,QuickClip} from './DirectorProduction.jsx';
import React,{useState,useRef,useEffect} from 'react';
import {ArrowUp,Clapperboard,Plus,History,Play} from 'lucide-react';
import {apiFetch,getAccessToken} from './api.js';
import {examples,sendDirector,restoreDraft,productionPlan,productionModes} from './directorLab.js';
import './directorLab.css';

export default function DirectorLab({authed,onLogin,scope,tools,authVersion,language}){
  const configKey=scope?'director:flows:1:'+scope:null;
  const [settings,setSettings]=useState(()=>{
    try{return configKey&&JSON.parse(localStorage.getItem(configKey))||{};}catch{return {};}
  });
  const [flow,setFlow]=useState('');
  const [editing,setEditing]=useState(false);
  const [guide,setGuide]=useState(null);
  const cfg=flow?buildSettings(flow,settings[flow]):null;
  const modeForFlow=flow==='ai'&&cfg.frame?'frame':flow;
  const [brief,setBrief]=useState(null);
  const [notice,setNotice]=useState('');
  const [scanning,setScanning]=useState(false);
  const previous=useRef(null);
  function remember(next){
    previous.current=assets;
    setAssets(next);
  }
  function preferences(mode){
    return mode===modeForFlow?cfg:flows[mode]?buildSettings(mode,settings[mode]):null;
  }
  function chooseFlow(next){
    setBrief(null);
    setFlow(next);setPicker(null);setGuide(null);setError('');
  }
  function saveSettings(values,key){
    setSettings(values);setEditing(false);chooseFlow(key);
    try{
      if(!configKey)throw Error();
      localStorage.setItem(configKey,JSON.stringify(values));
    }catch{setError('设置仅本次有效，未写入浏览器。');}
  }
  function start(mode,script,picks=assets){
    const prefs=preferences(mode);
    if(prefs?.order.length){
      const missing=missingSteps(prefs,picks);
      if(missing.length){
        setGuide({mode,script});showAssets(missing);return;
      }
    }
    setGuide(null);
    open(mode,script,'',null,picks);
  }
  function pickAssets(next){
    remember(next);
    if(guide&&picker.kind!=='material'&&next[picker.kind])start(guide.mode,guide.script,next);
  }
  const [working,setWorking]=useState(false);
  const composer=useRef(null);
  const [picker,setPicker]=useState(null);
  const [assets,setAssets]=useState({});
  const savedAssets=useRef(new Map());
  function showAssets(kinds=['human'],keyword=''){
    setPicker({kind:kinds[0],kinds,keyword,key:crypto.randomUUID()});
    setError('');
  }
  function switchAssets(target){
    setNotice('');
    setGuide(null);
    if(target!==id){
      if(id)savedAssets.current.set(id,{assets,brief,flow});
      const saved=savedAssets.current.get(target);
      setAssets(saved?.assets||{});
      setFlow(saved?.flow||'');
      setBrief(saved?.brief||null);
    }else if(!id){setAssets({});setBrief(null);}
    previous.current=null;
    setPicker(null);
  }
  const [panel,setPanel]=useState(null);
  const storageKey=scope?'director:tasks:'+scope:null;
  const [jobs,setJobs]=useState(()=>{
    try{const items=storageKey&&JSON.parse(localStorage.getItem(storageKey));return Array.isArray(items)?items:[];}catch{return [];}
  });
  useEffect(()=>{
    if(storageKey)try{localStorage.setItem(storageKey,JSON.stringify(jobs));}catch{setError('本机无法保存任务，请记下任务编号。');}
  },[jobs,storageKey]);
  function open(mode,script='',imageUrl='',video=null,picks=assets){
    if(working||busy)return;
    const revision=crypto.randomUUID();
    const title=(script.split('\n')[0]||video?.title||productionModes[mode]).slice(0,30);
    setPicker(null);
    const prefs=preferences(mode);
    const chosen=prefs?.music==='off'?{...picks,music:null}:picks;
    const useCover=prefs?.cover||false;
    setPanel({mode,script,title,video,revision,song:prefs?.song,directorAssets:chosen,useBackgroundMusic:prefs?.music!=='off',useCover,
      compact:!useCover&&mode===readyMode(chosen),materials:chosen.material||[],productionType:mode,source:'videoChat',
      prompt:{revision,text:script,ratio:prefs?.ratio,source:imageUrl?'image-story':'director',imageUrl}});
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
    stash();switchAssets(null);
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
        switchAssets(target);setRows(messages);setId(target);setCheck(false);setList(null);
      }else{
        setList(data.list||[]);setPage(n);setMore(n*20<Number(data.total));
      }
    }catch(e){setError(e.message);}finally{end();}
  }
  async function applySelection(batch,fromModel=false){
    const plan=currentPlan(rows);
    const prior=guide?.mode||modeForFlow||plan?.suggested||brief?.mode;
    const batchMode=batch.names.human||batch.names.videoTemplate?'oral':
      batch.names.mixTemplate||prior==='mix'||detectFlow(batch.request)==='mix'?'mix':'oral';
    const config=preferences(batchMode);
    setPicker(null);
    setNotice('正在匹配指定资产…');
    const {next,issues,selected}=await resolveSelection(tools.assets,batch,config,assets);
    remember(next);
    setFlow(batchMode);
    setBrief(null);
    setNotice(selected.length?'已选择'+selected.join('、')+' · 可说“换回刚才的”恢复':'');
    const blocking=issues.filter(x=>x.key!=='music'||batch.names.music||config.music==='pick');
    if(issues.length) setNotice(issues.map(x=>x.message).join('，')+(blocking.length?'':'，配乐由制作端自动匹配'));
    if(blocking.length){
      const key=blocking[0].key;
      showAssets([key],batch.names[key]==='随机'?'':batch.names[key]||'');
      if(!fromModel)setInput(batch.request);
      return;
    }
    setInput('');
    setGuide(null);
    if(!batch.request&&!fromModel){
      const script=guide?.script||plan?.script;
      if(script&&(guide||batch.make||batch.random)&&['oral','mix','professional','materialPackage'].includes(guide?.mode||plan?.suggested)){
        start(batchMode,script,next);
      }else if(!script)setNotice(old=>old+' · 请粘贴原稿或告诉我视频主题');
      return;
    }
    return {next,batchMode};
  }
  async function send(forceChat=false,message=input){
    let content=message.trim();
    if(!content||check||working||lock.current)return;
    const intent=!forceChat&&command(content,picker);
    let picks=assets,batchMode='';
    setNotice('');
    if(intent?.selection){
      if(!begin())return;
      const batch=intent.selection;
      try{
        const result=await applySelection(batch);
        if(!result)return;
        picks=result.next;
        batchMode=result.batchMode;
        content=batch.request;
      }catch(e){
        setNotice('');
        if(Number(e.code)===401)onLogin();
        else setError('资产查询失败，请重试');
        return;
      }finally{end();}
    }else if(intent){
      setInput(guide&&cfg?.direct?guide.script:'');setError('');
      if(intent.make){
        const plan=currentPlan(rows);
        if(guide)start(guide.mode,guide.script);
        else if(plan)start(modeForFlow||plan.suggested,plan.script);
        else setError('还没有可制作的定稿。请先生成制作稿或粘贴原稿。');
      }else if(intent.undo){
        if(previous.current)remember(previous.current);
        else setError('本次对话还没有可以恢复的选择。');
      }else if(intent.close){setGuide(null);setPicker(null);}
      else if(intent.kinds)showAssets(intent.kinds,intent.keyword);
      else setPicker(({kind,kinds,key,keyword})=>({kind,kinds,key,keyword,...intent,action:crypto.randomUUID()}));
      return;
    }
    const interpret=!batchMode&&!forceChat&&needsInterpretation(content);
    if(!interpret&&!batchMode&&guide){setError('请先完成当前资产选择，或收起后继续。');return;}
    if(!interpret&&!batchMode&&cfg?.direct&&!forceChat){start(modeForFlow,content);return;}
    if(!begin())return;
    setPicker(null);
    const controller=new AbortController();
    abort.current=controller;
    let reply='',meta,submitted=false;
    const render=()=>setRows([...rows,{role:'user',content},{role:'assistant',content:reply,meta}]);
    setInput('');render();
    try{
      const informational=/^(?:请问|为什么|什么是|如何|怎么)|有什么区别|分析一下/.test(content);
      const mode=batchMode||flow||(informational?'':detectFlow(content)||brief?.mode||currentPlan(rows)?.suggested||'');
      const prefs=preferences(mode);
      const query=[content,...rows.filter(r=>r.role==='user').slice(-2).map(r=>r.content)].join(' ').slice(0,2400);
      let report={hints:{},summary:''};
      if(mode==='oral'||mode==='mix'){
        setScanning(true);
        report=await inspectAssets(tools.assets,prefs,picks,query,controller.signal);
        if(controller.signal.aborted)return;
        setScanning(false);
      }
      const nextBrief={mode,...report};
      submitted=true;
      await sendDirector({instruction:(flows[mode]?flowInstruction(mode,prefs):'')+direction(mode,report.summary,query)+(interpret?selectionInstruction:""),token:getAccessToken(),id,content,signal:controller.signal,
        onText:part=>{reply+=part;render();},
        onSaved:value=>{setBrief(nextBrief);drafts.current.delete(id);meta=value;setId(value.conversation_id);render();}});
      if(interpret&&!controller.signal.aborted){
        const selection=modelSelection(reply,content);
        if(selection){
          try{await applySelection(selection,true);}
          catch(e){setNotice('对话已保存，资产选择失败，请重试选择。');if(Number(e.code)===401)onLogin();}
        }else if(reply.includes('<资产选择>'))setNotice('选择条件不明确，未更改资产。');
      }
    }catch(e){
      if(controller.signal.aborted)return;
      if(e.code===401)onLogin();
      if(!meta)setInput(content);
      const uncertain=submitted&&(!e.code||[409,404,500].includes(e.code));
      if(!meta)setRows(reply?[...rows,{role:'user',content},{role:'assistant',content:reply,incomplete:true}]:rows);
      if(uncertain)setCheck(true);
      setError(meta?'后台已确认保存，请查看历史，不要重复发送。':uncertain?
        '会话状态待核对，请打开历史对话确认后继续，避免重复扣分。':e.message);
    }finally{setScanning(false);end();}
  }
  if(!authed)return <section className="kdl"><div className="kdl-intro">
    <h2>AI 导演实验室</h2><button onClick={onLogin}>登录后开始创作</button>
  </div></section>;
  function results(after){
    return jobs.filter(j=>j.conversation===id&&Math.min(j.after,rows.length)===after).slice().reverse().map(j=>
      <Job key={j.key} job={j} tools={tools} open={open} update={next=>setJobs(old=>old.map(x=>x.key===next.key?next:x))}/>);
  }
  const assetCommand=command(input,picker);


  const plan=currentPlan(rows);
  const activeMode=modeForFlow||plan?.suggested||brief?.mode;
  const pending=flows[activeMode]?missingSteps(preferences(activeMode),assets):[];
  const suggestions=Object.entries(brief?.hints||{}).filter(([k])=>activeMode===brief.mode&&!(k==='material'?assets.material?.length:assets[k]));
  const directMode=readyMode(assets)||(assets.human?'oral':assets.mixTemplate||assets.material?.length?'mix':'oral');
  const directScript=input.trim()||plan?.script;
  const assetKinds=flow?[...new Set([...flowSteps(cfg),...(cfg.music==='auto'?['music']:[]),...(flow==='oral'?['material']:[])])]:Object.keys(labels);
  const hasPicks=Object.values(assets).some(v=>Array.isArray(v)?v.length:v);
  return <><section className={'kdl'+(!rows.length&&!list?' kdl-start':'')}>
    <header><span className="kdl-logo"><Clapperboard size={19}/></span> AI 导演实验室
      <button disabled={busy||working} onClick={()=>{setEditing(!editing);setPicker(null);setGuide(null);}}>流程设置</button>
      <button disabled={busy||working} onClick={()=>list?setList(null):history()}><History size={15}/>{list?'返回对话':'历史'}</button>
      <button disabled={busy||working} onClick={reset}><Plus size={15}/>新对话</button>
    </header>
    {editing?<FlowSettings initial={flow} settings={settings} save={saveSettings} cancel={()=>setEditing(false)}/>:<>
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
      {!rows.length&&!picker&&<div className="kdl-stage">
        <div className="kdl-lens" aria-hidden="true"><i/><b/></div>
        <div className="kdl-caption"><span>KALI　/　DIRECTOR</span>
          <h2>{flow?flows[flow].name:"今天想拍什么？"}</h2>
          <p>{flow?flows[flow].hint:"说个想法，或者直接贴入口播稿。"}</p>
        </div>
        <div className="kdl-samples">{Object.entries(examples).filter(([k])=>!flow||k===({oral:"数字人",music:"音乐MV",image:"图片",mix:"素材混剪",ai:"AI视频"})[flow]).map(([k,v])=>
          <button disabled={busy||working} key={k} onClick={()=>{setInput(v);composer.current?.focus();}}>{k}示例</button>)}</div>
      </div>}
      {results(0)}
      {rows.map((r,i)=>{
        const {suggested,script,display}=productionPlan(r.content.split('<资产选择>')[0].trimEnd(),rows[i-1]?.content);
        const resume=i===rows.length-1&&!script&&plan&&r.content.includes('<资产选择>');
        return <React.Fragment key={i}>{r.role==='user'?<p className="kdl-user">{r.content}</p>:
        <article>{display?<DirectorReply key={id+':'+i} text={display}
          active={!script&&!busy&&!r.incomplete&&i===rows.length-1}
          disabled={working||check||!!guide} note={input} materials={assets.material?.length||0}
          openAssets={()=>showAssets(['material'])} confirm={message=>send(true,message)}/>:scanning?'正在检查可用资产…':busy?'正在构思…':''}
          {resume&&!busy&&<button className="kdl-make" disabled={working} onClick={()=>start(modeForFlow||plan.suggested,plan.script)}>继续制作上一版稿件</button>}
          {r.incomplete&&<small>回复未完成，保存状态未确认</small>}
          {r.meta&&<small>第 {r.meta.round_no} 轮 · 消耗 {r.meta.credits_used} 积分 · 剩余 {r.meta.credits_remaining} 积分</small>}
          {!busy&&!r.incomplete&&i===rows.length-1&&brief?.summary&&<details className="kdl-report">
            <summary>{flows[activeMode]?.name||'本轮资产'} · {pending.length?'还需选择'+pending.map(k=>labels[k]).join('、'):'查看资产检查结果'}{suggestions.length?' · 有推荐':''}</summary>
            <p>生成前检查 · {brief.summary}</p>
            {suggestions.map(([k,item])=><button key={k} disabled={working||!!guide} onClick={()=>remember({...assets,[k]:item})}>
              选用{labels[k]} · {(Array.isArray(item)?item[0]:item).title}</button>)}
            {suggestions.length>1&&<button disabled={working||!!guide} onClick={()=>remember({...assets,...Object.fromEntries(suggestions)})}>采用全部推荐</button>}
          </details>}
          {!busy&&!r.incomplete&&script&&i===rows.length-1&&<div className="kdl-actions">
            <button disabled={working} className="kdl-make" onClick={()=>start(modeForFlow||suggested,script)}>{pending.length?'选择'+labels[pending[0]]+' →':'制作 · '+productionModes[modeForFlow||suggested]}</button>
            <select disabled={working} aria-label="其他制作方式" value="" onChange={e=>start(e.target.value,script)}>
              <option value="" disabled>其他制作方式</option>
              {Object.entries(productionModes).map(([key,name])=><option key={key} value={key}>{name}</option>)}
            </select></div>}
          {activeMode==="ai"&&!busy&&!r.incomplete&&script&&i===rows.length-1&&<QuickClip ratioDefault={cfg?.ratio} key={flow+cfg?.ratio+id+':'+i} script={script} created={created} working={setWorking}/>}
        </article>}{results(i+1)}</React.Fragment>;
      })}
    </div>}
    {check&&!list&&<div>
      <button disabled={busy||working} onClick={()=>history(1,id)}>{id?'重新读取当前会话':'核对最近对话'}</button>
      {input&&<button disabled={busy||working} onClick={()=>{if(confirm('请先核对后台历史。若已保存，再发会再次扣分。确认恢复编辑？')){setCheck(false);setError('');}}}>恢复编辑</button>}
    </div>}
    {!list&&notice&&<small role="status">{notice}</small>}
    {error&&<p role="alert">{error}</p>}
    {!list&&guide&&picker&&<div className="kdl-next">请选择{labels[picker.kind]} <button onClick={()=>{setGuide(null);open(guide.mode,guide.script);}}>去完整制作页补充</button>
      {picker.kind==='material'&&<button disabled={!assets.material?.length} onClick={()=>start(guide.mode,guide.script)}>选好了，继续</button>}</div>}
    {!list&&picker&&<DirectorAssets key={picker.key} request={picker} tools={tools} onLogin={onLogin}
      change={kind=>showAssets([kind])} close={()=>{setPicker(null);setGuide(null);}} assets={assets} save={pickAssets}/>}
    {!list&&hasPicks&&<div className="kdl-selected">
      {Object.entries(assets).flatMap(([kind,value])=>(Array.isArray(value)?value:[value]).filter(Boolean).map(x=>
        <button key={kind+':'+(x.audioId||x.id||x.url)} title="点击移除" disabled={busy||working} onClick={()=>remember(chooseAsset(assets,kind,x))}>{labels[kind]} · {x.title} ×</button>))}
    </div>}
    {!list&&<footer><textarea rows={1} ref={composer} disabled={busy||working||check} aria-label="创作需求" maxLength={16000} value={input} onChange={e=>setInput(e.target.value)}
      placeholder={picker?'输入「选第2个」或「下一页」':id?'继续修改这条方案…':'输入想法、粘贴原稿，或试试「调取我的数字人」'}
      onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing&&e.keyCode!==229){e.preventDefault();send();}}}/>
      <div className="kdl-send">
        <select aria-label="创作流程" disabled={working||busy} value={flow} onChange={e=>chooseFlow(e.target.value)}>
          <option value="">自动</option>
          {Object.entries(flows).map(([key,item])=><option key={key} value={key}>{item.name}</option>)}
        </select>
        {!picker&&assetKinds.length>0&&<select aria-label="选择资产" disabled={working||busy} value="" onChange={e=>showAssets([e.target.value])}>
          <option disabled value="">＋资产</option>
          {assetKinds.map(k=>{
            const item=assets[k],count=Array.isArray(item)?item.length:Number(!!item);
            return <option key={k} value={k}>{labels[k]}{count?' ('+count+')':''}</option>;
          })}
        </select>}
        <span className="kdl-spacer"/>
        {!guide&&!assetCommand&&directScript&&!check&&!busy&&!cfg?.direct&&input.trim()&&<button className="kdl-direct" disabled={working} onClick={()=>start(modeForFlow||directMode,directScript)}><Play size={14}/>{flow?'用原稿制作':directMode==='mix'?'原稿混剪':'原稿口播'}</button>}
        <button disabled={busy||working||check||!input.trim()} aria-label="发送" title="发送" onClick={()=>send()}>{assetCommand?.selection?.request?'选择并发给 AI':assetCommand?'免费执行':needsInterpretation(input)?'AI 识别 · 1 分':cfg?.direct?'下一步':null}<ArrowUp size={17}/></button>
      </div></footer>}
    <small>查资产不扣对话积分 · AI 对话每轮 1 分，需至少 2 分 · 制作另计</small></>}
  </section>
    {panel&&<ProductionPanel key={panel.revision} draft={panel} tools={tools} language={language} authVersion={authVersion}
      onLogin={onLogin} open={open} close={()=>setPanel(null)} created={created}
      ask={text=>{setPanel(null);setInput(text);}}/>}
  </>;
}
