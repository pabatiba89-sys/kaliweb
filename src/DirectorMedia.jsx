import React,{useRef,useState} from 'react';
import {apiFetch,uploadFile} from './api.js';
import {uploadedImage,imageTypes} from './directorImages.js';
import {mediaRequest,mediaDetail} from './directorMedia.js';

export function MakeMedia({mode,script,song,images,attachments=[],remove,composer=false,tools,onLogin,working,setWorking,created,records}){
  const image=mode==='image';
  const [selected,select]=useState(images[0]);
  const [method,setMethod]=useState(song);
  const [extra,setExtra]=useState('');
  const [legal,setLegal]=useState(false);
  const [notice,setNotice]=useState('');
  const [sent,setSent]=useState(false);
  const lock=useRef(false);
  async function run(file){
    if(lock.current||working||sent)return;
    lock.current=true;setWorking(true);setNotice('');
    try{
      if(file){
        if(!imageTypes.includes(file.type))throw Error('请选择 JPG、PNG 或 WebP 图片');
        const res=await uploadFile(file,{source:'image-generation-source'});
        if(res.authMissing||res.status===401)onLogin();
        const url=res.ok&&uploadedImage(res.data);
        if(!url)throw Error('照片上传失败，请重试');
        setExtra(url);select(url);return;
      }
      let source=selected;
      const photo=attachments.find(p=>p.preview===selected);
      if(image&&photo){
        if(!photo.url){
          const upload=await uploadFile(photo.file,{source:'image-generation-source'});
          if(upload.authMissing||upload.status===401)onLogin();
          photo.url=upload.ok&&uploadedImage(upload.data);
          if(!photo.url)throw Error('照片上传失败，请重试');
        }
        source=photo.url;
      }
      const [path,body]=mediaRequest(mode,script,method,source);
      const res=await apiFetch(path,{method:'POST',body,timeoutMs:30000});
      if(res.authMissing||res.status===401){onLogin();return;}
      if(!res.status||res.status>=500||res.status===408){
        setSent(true);setNotice('提交状态未确认，请先查看制作记录，避免重复提交。');return;
      }
      if(!res.ok)throw Error(res.message||'提交失败');
      setSent(true);
      created({mode,media:true,title:body.title||script.slice(0,24),...tools.mediaResult(mode,res,source)});
    }catch(e){setNotice(e.message);}
    finally{lock.current=false;setWorking(false);}
  }
  if(sent)return notice?<span>{notice} <button onClick={records}>查看制作记录</button></span>:null;
  return <>
    {image&&<>
      {[...new Set([...images,extra].filter(Boolean))].map((url,i)=><button className="kdl-source" key={url} aria-label={'本人照片 '+(i+1)} aria-pressed={selected===url} disabled={working} onClick={()=>select(url)}><img src={url} alt="" referrerPolicy="no-referrer"/></button>)}
      {!!attachments.length&&<button disabled={working} aria-label="移除当前照片" onClick={()=>remove(selected)}>移除</button>}
      {!composer&&<label className="kdl-upload">{selected?'换照片':'添加本人照片'}<input hidden type="file" disabled={working} accept={imageTypes.join(',')} onChange={e=>{const file=e.target.files[0];e.target.value='';if(file)run(file);}}/></label>}
      <button disabled={working} onClick={()=>setLegal(true)}>《形象信息采集与使用协议》</button>
      {legal&&<div className="kdl-panel" role="dialog" aria-label="形象信息采集与使用协议"><button onClick={()=>setLegal(false)}>返回对话</button><tools.PublicInfoPage active="legal-image" onOpen={()=>setLegal(false)}/></div>}
    </>}
    {!image&&composer&&<select aria-label="音乐输入方式" value={method} disabled={working} onChange={e=>setMethod(e.target.value)}>
      <option value="prompt">歌曲描述</option><option value="lyrics">已有歌词</option><option value="instrumental">纯音乐</option>
    </select>}
    <button className="kdl-make" disabled={working||!script.trim()||(image&&!selected)} onClick={()=>run()}>{lock.current?'处理中…':image?'同意协议并生成图片':method==='instrumental'?'生成纯音乐':'生成音乐'}</button>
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
      job.failed?<p role="alert">{job.failed}</p>:job.taskId?<><span role="status">{notice||'已提交'}</span> <button disabled={loading} onClick={refresh}>{loading?'查询中…':'刷新进度'}</button></>:<span>已提交，请查看制作记录</span>}
    <button onClick={records}>{job.mode==='music'?'音乐记录与 MV':'图片记录'}</button>
  </article>;
}
