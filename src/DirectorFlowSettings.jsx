import React,{useState,useEffect} from 'react';
import {flows,buildSettings,flowSteps} from './directorFlows.js';
import {labels} from './directorAssets.js';

export default function FlowSettings({initial,settings,save,cancel,tools}){
  const [key,setKey]=useState(initial||'oral');
  const [values,setValues]=useState(settings);
  const [catalog,setCatalog]=useState([]);
  const [loadError,setLoadError]=useState('');
  useEffect(()=>{
    let active=true;
    tools.instructionSets().then(items=>{
      if(active)setCatalog(items.map(({id,name})=>({id,name})));
    }).catch(()=>{if(active)setLoadError('无法获取指令集，请重新打开设置。');});
    return ()=>{active=false;};
  },[tools]);
  const cfg=buildSettings(key,values[key]);
  const change=patch=>setValues({...values,[key]:{...cfg,...patch}});
  const order=flowSteps(cfg).filter(k=>key!=='oral'||k!=='videoTemplate');
  function move(k,n){
    const next=cfg.order.slice(),i=next.indexOf(k),j=next.indexOf(order[order.indexOf(k)+n]);
    if(j<0)return;
    [next[i],next[j]]=[next[j],next[i]];change({order:next});
  }
  function select(title,field,options){
    return <label>{title}<select value={cfg[field]} onChange={e=>change({[field]:e.target.value})}>
      {Object.entries(options).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>;
  }
  return <div className="kdl-settings">
    <label>默认指令集（全部流程）
      <select value={values.defaultAssistant?.id||''} onChange={e=>setValues({...values,defaultAssistant:catalog.find(x=>x.id===e.target.value)||null})}>
        <option value="">不使用默认指令集</option>
        {values.defaultAssistant&&!catalog.some(x=>x.id===values.defaultAssistant.id)&&<option value={values.defaultAssistant.id}>{values.defaultAssistant.name}</option>}
        {catalog.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </label>
    {loadError&&<small role="alert">{loadError}</small>}
    <div className="kdl-tabs">{Object.entries(flows).map(([k,f])=><button key={k} aria-pressed={k===key} onClick={()=>setKey(k)}>{f.name}</button>)}</div>
    <h2>{flows[key].name}流程</h2>
    {!['music','image','dialogue','solo'].includes(key)&&<label>回车操作<select value={cfg.direct?'direct':'chat'} onChange={e=>change({direct:e.target.value==='direct'})}>
      <option value="chat">发给 AI</option><option value="direct">直接用原稿，不走对话</option></select></label>}
    {key==='music'&&select('音乐创作方式','song',{lyrics:'使用歌词',prompt:'根据描述生成',instrumental:'纯音乐'})}
    {key==='image'&&<p>先上传人物参考照，AI 会结合照片和要求生成提示词。确认后再制作图片。</p>}
    {['dialogue','solo'].includes(key)&&select('默认画幅','ratio',{'9:16':'竖屏 9:16','16:9':'横屏 16:9','1:1':'方形 1:1'})}
    {key==='ai'&&<>
      <label><input type="checkbox" checked={cfg.frame} onChange={e=>change({frame:e.target.checked})}/> 从图片首帧开始</label>
      {select('默认画幅','ratio',{'9:16':'竖屏 9:16','16:9':'横屏 16:9','1:1':'方形 1:1'})}
    </>}
    {!!order.length&&<>
      {key==='oral'?<p>数字人出镜，搭配混剪素材。封面、包装和声音必填，未指定配乐时随机选取。</p>:select('背景音乐','music',{auto:'自动配乐或使用已选音乐',pick:'手动选择',off:'关闭音乐'})}
      {key==='oral'?<label><input type="checkbox" checked={cfg.material} onChange={e=>change({material:e.target.checked})}/> 制作前手选空镜（默认按文案匹配）</label>:<p>画面仅使用所选素材，当前混剪接口需要旁白声音。</p>}
      {key!=='oral'&&<label><input type="checkbox" checked={cfg.cover} onChange={e=>change({cover:e.target.checked})}/> 制作时配置自定义封面</label>}
      <h3>选取顺序</h3>
      {order.map((k,i)=><div className="kdl-step" key={k}><span>{i+1}　{labels[k]}</span>
        <button aria-label={'上移'+labels[k]} disabled={!i} onClick={()=>move(k,-1)}>↑</button>
        <button aria-label={'下移'+labels[k]} disabled={i===order.length-1} onClick={()=>move(k,1)}>↓</button></div>)}
    </>}
    <label>给 AI 的固定要求（仅起草时使用）<textarea maxLength={500} placeholder="例如，开头直接说观点，不要旁白说明" value={cfg.instruction} onChange={e=>change({instruction:e.target.value})}/></label>
    <small>设置保存在本机当前账号。</small>
    <div className="kdl-actions"><button onClick={()=>change(buildSettings(key))}>恢复本流程默认值</button>
      <button onClick={cancel}>取消</button><button className="kdl-make" onClick={()=>save(values,key)}>保存并使用</button></div>
  </div>;
}
