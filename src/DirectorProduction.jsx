import React,{useEffect,useState,useRef} from 'react';
import {productionModes} from './directorLab.js';

export function ProductionPanel({draft,tools,authVersion,language,onLogin,close,open,created,ask,remix,rewrite}){
  const {VideoCreatorPage,AIVideoLabPage,MusicStudioPage,ImageStudioPage,AIVideoPackagingPage,PublicInfoPage}=tools;
  const [legal,setLegal]=useState(false);
  const {mode,script}=draft;
  const [extract,setExtract]=useState(false);
  const label=draft.prompt?.sceneCode?draft.title:productionModes[mode];
  const common={authVersion,language,onLogin,onDirectorTask:created,onBack:close,
    onOpenBilling:()=>window.open('/app/zh-cn/billing/','_blank','noopener')};
  return <div className="kdl-panel" role="dialog" aria-label={label}>
    <div className="kdl-tools"><button onClick={close}>← 返回对话</button><strong>{label}</strong>
      {draft.prompt?.sceneCode==='V1001'&&<button onClick={()=>setExtract(!extract)}>{extract?'返回镜头复刻':'提取文案'}</button>}
      </div>
    {legal&&<div><button onClick={()=>setLegal(false)}>返回图片制作</button><PublicInfoPage active="legal-image" onOpen={()=>setLegal(false)}/></div>}
    {extract&&<tools.VideoRemixPage manualProgress authVersion={authVersion} language={language} getUploadedUrl={tools.getUploadedUrl}
      onLogin={onLogin} onMakeVideo={remix} onRewrite={rewrite}/>}
    <div hidden={legal||extract}>
    {mode==='image'?<ImageStudioPage {...common} directorMode initialPrompt={script} onOpenInfo={()=>setLegal(true)}
      onUseForDigitalHuman={item=>open('frame',script,item.url)}/>:
    mode==='music'?<MusicStudioPage {...common} directorDraft={draft} onOpenLyrics={()=>ask('请根据当前方案写一首歌，只给出歌词。')}/>:
    mode==='realman'?<AIVideoPackagingPage {...common} sourceVideo={draft.video}/>:
    ['ai','frame'].includes(mode)?<AIVideoLabPage {...common} imageEntry={mode==='frame'} promptDraft={draft.prompt}
      onOpenPackaging={item=>open('realman',script,'',item)}
      onOpenPromptAssistant={(_,ctx)=>ask('请优化这段视频提示词：'+ctx.prompt)}/>:
    <VideoCreatorPage {...common} productionType={mode} usePrefill={draft} backLabel="返回对话"/>}
    </div>
  </div>;
}

export function Job({job,tools,update,open}){
  const [refreshing,setRefreshing]=useState(false);
  const [notice,setNotice]=useState('');
  const pending=useRef(false);
  const mounted=useRef(false);
  const trackable=!!(job.taskId||job.recordId||job.track?.audioId);
  useEffect(()=>{
    mounted.current=true;
    return ()=>{mounted.current=false;};
  },[]);
  async function refresh(){
    if(pending.current||!trackable||job.url||job.failed)return;
    pending.current=true;
    setRefreshing(true);
    try{
      const item=await tools.inspect(job);
      if(!mounted.current)return;
      if(item?.status?.key==='failed'){
        update({...job,failed:item.failureReason||item.failReason||item.error||'制作失败'});
      }else if(item?.videoUrl){
        update({...job,url:item.videoUrl});
      }else{
        setNotice(item?.status?.label||'等待后台更新');
      }
    }catch(e){
      if(mounted.current)setNotice(e.message||'查询失败，请稍后手动刷新');
    }finally{
      pending.current=false;
      if(mounted.current)setRefreshing(false);
    }
  }
  return <article className="kdl-result">
    <small>{productionModes[job.mode]} · {job.title}</small>
    {job.url?<><video controls playsInline preload="metadata" src={job.url}/>
      <a href={job.url} target="_blank" rel="noreferrer" download>打开或下载视频</a>
      <button onClick={()=>open('realman','', '',{videoUrl:job.url,title:job.title})}>加字幕与包装</button></>:
    job.failed?<p role="alert">{job.failed}</p>:!trackable?<p>已提交，后台未返回任务编号。请在制作记录核对，勿重复提交。</p>:
    <><p role="status">{notice||'已提交，等待成片'} · {job.taskId||job.recordId||job.track.audioId}</p>
      <button disabled={refreshing} onClick={refresh}>{refreshing?'查询中…':'刷新进度'}</button>
      <small>可稍后手动刷新，或等待系统通知</small></>}
  </article>;
}

import {apiFetch} from './api.js';
import {quoteClip} from './directorLab.js';
import {AI_VIDEO_DEFAULT_MODEL_KEY,buildAIVideoPayload} from './aiVideo.js';

export function QuickClip({script,created,working,ratioDefault}){
  const [prompt,setPrompt]=useState(script);
  const [ratio,setRatio]=useState(ratioDefault||'9:16');
  const [duration,setDuration]=useState(5);
  const [quote,setQuote]=useState(null);
  const [message,setMessage]=useState('');
  const [pending,setPending]=useState(false);
  const [done,setDone]=useState(false);
  const lock=useRef(false);
  function change(setter,value){setter(value);setQuote(null);setMessage('');}
  async function run(){
    if(lock.current||done||!prompt.trim())return;
    lock.current=true;setPending(true);setMessage('');working(true);
    try{
      if(!quote){
        const payload=buildAIVideoPayload({model:AI_VIDEO_DEFAULT_MODEL_KEY,mode:'text-to-video',prompt,duration,resolution:'480p',aspectRatio:ratio,generateAudio:true});
        setQuote(await quoteClip(apiFetch,payload));
      }else{
        setDone(true);
        const data=await quote.submit();
        created({mode:'ai',title:prompt.slice(0,42),taskId:data?.task_id||data?.taskId});
      }
    }catch(e){
      setMessage(e.message+(quote?'。请先核对 AI 视频任务记录，避免重复扣费。':''));
    }finally{working(false);lock.current=false;setPending(false);}
  }
  return <details className="kdl-quick">
    <summary>直接生成 AI 短片</summary>
    <textarea disabled={pending||done} value={prompt} aria-label="短片画面描述" onChange={e=>change(setPrompt,e.target.value)}/>
    <div className="kdl-actions">
      <select disabled={pending||done} aria-label="短片时长" value={duration} onChange={e=>change(setDuration,Number(e.target.value))}>
        {[5,10,15].map(n=><option key={n} value={n}>{n} 秒</option>)}
      </select>
      <select disabled={pending||done} aria-label="画幅" value={ratio} onChange={e=>change(setRatio,e.target.value)}>
        <option value="9:16">竖屏 9:16</option><option value="16:9">横屏 16:9</option>
      </select>
      <button className="kdl-make" disabled={pending||done||!prompt.trim()} onClick={run}>
        {pending?'处理中…':done?'已发起提交':quote?'确认生成 · 预计 '+quote.price+' 积分':'查看制作报价'}</button>
    </div>
    <small>{AI_VIDEO_DEFAULT_MODEL_KEY} · 480p · 带声音 · 生成单条短片</small>
    {message&&<p role="alert">{message}</p>}
  </details>;
}
