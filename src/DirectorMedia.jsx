import {imageReceipt,refreshImage} from './directorImageProgress.js';
import React,{useRef,useState} from 'react';
import {apiFetch} from './api.js';
import {mediaRequest,mediaDetail} from './directorMedia.js';

export function MakeMedia({mode,script,song,images,submitRef,changePhoto,tools,onLogin,working,setWorking,created,records}){
  const image=mode==='image';
  const [selected,select]=useState(images[0]);
  const [legal,setLegal]=useState(false);
  const [notice,setNotice]=useState('');
  const [sent,setSent]=useState(false);
  const lock=useRef(false);
  async function run(){
    if(lock.current||working||sent)return;
    lock.current=true;setWorking(true);setNotice('');
    try{
      const source=selected;
      const [path,body]=mediaRequest(mode,script,song,source);
      const res=await apiFetch(path,{method:'POST',body,timeoutMs:30000});
      if(res.authMissing||res.status===401){onLogin();return;}
      if(!res.status||res.status>=500||res.status===408){
        setSent(true);setNotice('提交状态未确认，请先查看制作记录，避免重复提交。');return;
      }
      if(!res.ok)throw Error(res.message||'提交失败');
      setSent(true);
      created({mode,media:true,title:body.title||script.slice(0,24),...(image?imageReceipt(res.data,source):tools.mediaResult(mode,res))});
    }catch(e){setNotice(e.message);}
    finally{lock.current=false;setWorking(false);}
  }
  if(sent)return notice?<span>{notice} <button onClick={records}>查看制作记录</button></span>:null;
  return <>
    {image&&<>
      {[...new Set(images)].map((url,i)=><button className="kdl-source" key={url} aria-label={'本人照片 '+(i+1)} aria-pressed={selected===url} disabled={working} onClick={()=>select(url)}><img src={url} alt="" referrerPolicy="no-referrer"/></button>)}
      <button disabled={working} onClick={changePhoto}>{selected?'换照片':'添加本人照片'}</button>
      <button disabled={working} onClick={()=>setLegal(true)}>《形象信息采集与使用协议》</button>
      {legal&&<div className="kdl-panel" role="dialog" aria-label="形象信息采集与使用协议"><button onClick={()=>setLegal(false)}>返回对话</button><tools.PublicInfoPage active="legal-image" onOpen={()=>setLegal(false)}/></div>}
    </>}
    <button ref={submitRef} className="kdl-make" disabled={working||!script.trim()||(image&&!selected)} onClick={()=>run()}>{lock.current?'处理中…':image?'同意协议并生成图片':song==='instrumental'?'生成纯音乐':'生成音乐'}</button>
    {notice&&<small role="alert">{notice}</small>}
  </>;
}

export function MediaJob({job,tools,update,records,open}){
  const [notice,setNotice]=useState('');
  const [loading,setLoading]=useState(false);
  const pending=useRef(false);
  async function refresh(){
    if(pending.current)return;
    pending.current=true;
    setLoading(true);
    try{
      if(job.mode==='image'){
        const next=await refreshImage(apiFetch,job);
        update(next);setNotice('处理中');return;
      }
      const res=await apiFetch(...mediaDetail(job.mode,job.taskId));
      if(!res.ok)throw Error('未查到进度，请查看制作记录');
      const result=tools.mediaResult(job.mode,res);
      update({...job,...result,taskId:job.taskId});setNotice('处理中');
    }catch(e){setNotice(e.message);}
    finally{pending.current=false;setLoading(false);}
  }
  return <article className="kdl-result">
    <small>{job.mode==='image'?'图片':'音乐'} · {job.title}</small>
    {job.url?<><a href={job.url} target="_blank" rel="noreferrer"><img className="kdl-output" src={job.url} alt="生成图片"/></a>
      <button onClick={()=>open('frame',job.title,job.url)}>用图做视频</button></>:
      job.urls?.length?job.urls.map(url=><audio key={url} controls preload="none" src={url}/>):
      job.failed?<p role="alert">{job.failed}</p>:(job.taskId||job.recordId)?<><span role="status">{notice||'已提交'}</span> <button disabled={loading} onClick={refresh}>{loading?'查询中…':'刷新进度'}</button></>:<span>已提交，请查看制作记录</span>}
    <button onClick={records}>{job.mode==='music'?'音乐记录与 MV':'图片记录'}</button>
  </article>;
}
