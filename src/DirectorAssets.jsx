import React,{useState,useRef,useEffect} from 'react';
import {labels,assetKey,chooseAsset} from './directorAssets.js';

export default function DirectorAssets({pointerOnly=false,tools,request,change,assets,save,onLogin,close}){
  const kind=request.kind;
  const [items,setItems]=useState([]);
  const [filter,setFilter]=useState(request.keyword||'');
  const [notice,setNotice]=useState('');
  const [more,setMore]=useState(false);
  const [loading,setLoading]=useState(false);
  const next=useRef({page:1}),locked=useRef(false),alive=useRef(true);
  const panel=useRef(null),sentinel=useRef(null),lastEmpty=useRef(null);
  const visible=items.filter(x=>{
    const term=filter.trim().toLowerCase();
    const gender=String(x.meta||'').split(' · ')[0].toLowerCase();
    if(kind==='voice'&&['女','男'].includes(term)&&['female','male','女','男','女声','男声'].includes(gender))
      return term==='女'?['female','女','女声'].includes(gender):['male','男','男声'].includes(gender);
    return [x.title,x.meta,...(x.tags||[])].join(' ').toLowerCase().includes(term);
  });
  const selected=kind==='material'?assets.material||[]:[assets[kind]].filter(Boolean);
  function choose(item){save(chooseAsset(assets,kind,item));setNotice('');}
  async function load(){
    if(locked.current||!alive.current)return;
    locked.current=true;setLoading(true);setNotice('');
    try{
      const page=await tools.assets(kind,next.current);
      if(!alive.current)return;
      const seen=new Set(items.map(assetKey));
      const fresh=page.items.filter(x=>!seen.has(assetKey(x))&&seen.add(assetKey(x)));
      // A page containing only non-video materials can still lead to usable clips.
      const emptyKey=page.items.length===0?page.filteredPageKey:null;
      const advanced=fresh.length>0||(emptyKey!=null&&emptyKey!==lastEmpty.current);
      lastEmpty.current=emptyKey;
      setItems([...items,...fresh]);setMore(Boolean(page.more&&advanced));
      next.current={page:next.current.page+1,cursor:page.cursor};
    }catch(e){if(alive.current){if(e.code===401)onLogin();setNotice(e.message||'资产读取失败');}}
    finally{locked.current=false;if(alive.current)setLoading(false);}
  }
  useEffect(()=>{alive.current=true;load();return()=>{alive.current=false;};},[]);
  useEffect(()=>{
    if(request.more){if(more)load();else setNotice('没有更多记录');}
    if(request.index!=null){
      const item=visible[request.index-1];
      if(item)choose(item);else setNotice('当前列表没有这个编号，请按显示的序号选择。');
    }
  },[request.action]);
  useEffect(()=>{
    const root=panel.current, target=sentinel.current;
    if(!root||!target||loading||notice||!more)return;
    let active=true;
    const requestNext=()=>{
      if(!active)return;
      active=false;
      load();
    };
    if(typeof IntersectionObserver==='undefined'){
      const check=()=>{if(root.scrollHeight-root.scrollTop-root.clientHeight<=160)requestNext();};
      root.addEventListener('scroll',check);
      check();
      return ()=>{active=false;root.removeEventListener('scroll',check);};
    }
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting))requestNext();
    },{root,rootMargin:'0px 0px 160px 0px'});
    observer.observe(target);
    return ()=>{active=false;observer.disconnect();};
  },[items,more,loading,notice,filter]);
  return <section ref={panel} className="kdl-assets">
    <div className="kdl-tabs">{[...new Set([...request.kinds,...Object.keys(labels)])].map(k=>
      <button key={k} aria-pressed={k===kind} onClick={()=>change(k)}>{labels[k]}</button>)}
      <button onClick={close}>收起</button></div>
    {!pointerOnly&&<small>可输入“选第2个”{kind==='material'?' · 素材库视频可多选，需自行确认画面':''}</small>}
    <input type="search" aria-label="筛选已加载资产" placeholder="筛选已加载的名称和标签" value={filter} onChange={e=>setFilter(e.target.value)}/>
    <div className="kdl-candidates">{visible.map((x,i)=>{
      const chosen=selected.some(y=>assetKey(y)===assetKey(x));
      const video=x.video||(kind==='material'?x.url:x.demoType==='video'?x.demo:'');
      return <div key={assetKey(x)}>
        {video?<video src={video} controls playsInline preload="none" poster={x.cover||undefined}/>:x.cover?<img loading="lazy" src={x.cover} alt=""/>:null}
        <strong>{i+1}. {x.title}</strong>
        {x.audioUrl&&<audio controls preload="none" src={x.audioUrl}/>}
        <button aria-pressed={chosen} onClick={()=>choose(x)}>{chosen?'已选 · 移除':'选用'}</button>
      </div>;
    })}</div>
    {loading?'正在读取资产…':notice?<span role="status">{notice} <button onClick={load}>重新查询</button></span>:!visible.length?'当前没有匹配项':''}
    {more&&!loading&&!notice&&<div ref={sentinel} aria-hidden="true" style={{height:1}}/>}
  </section>;
}
