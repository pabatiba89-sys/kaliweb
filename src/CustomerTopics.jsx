import React,{useState} from 'react';
import {ArrowUpRight,X} from 'lucide-react';
import {customerTopics} from './customerTopics.js';
import './customerTopics.css';

export default function CustomerTopics({dialog,hasDraft,insert,disabled}){
  const [question,setQuestion]=useState('');
  const [business,setBusiness]=useState('');
  const [evidence,setEvidence]=useState('');
  const [error,setError]=useState('');
  const ideas=customerTopics(question,business,evidence);
  function useIdea(idea){
    if(!insert(idea.brief)){setError('原稿和选题合计超过 16000 字，请先精简原稿。');return;}
    setError('');
    dialog.current.close();
  }
  return <dialog ref={dialog} className="customer-topics" aria-labelledby="topics-title" translate="no">
    <header>
      <h2 id="topics-title">把一次咨询，变成三条视频</h2>
      <button type="button" aria-label="关闭" onClick={()=>dialog.current.close()}><X size={19}/></button>
    </header>
    <label>客户最近问了什么？
      <input autoComplete="off" value={question} maxLength={150} onChange={e=>setQuestion(e.target.value)}
        placeholder="只写问题，隐去姓名和联系方式"/>
    </label>
    {!question&&<div className="topic-samples">
      {['为什么你们的报价更贵？','多久能做好？','怎么选才适合我？'].map(q=>
        <button key={q} onClick={()=>setQuestion(q)}>{q}</button>)}
    </div>}
    <div className="topic-context">
      <label>产品或服务（选填）<input value={business} maxLength={40} onChange={e=>setBusiness(e.target.value)} placeholder="例如，企业数字人视频"/></label>
      <label>你能提供的真实细节（选填）<input value={evidence} maxLength={400} onChange={e=>setEvidence(e.target.value)} placeholder="例如，报价里含两次改稿"/></label>
    </div>
    <p role="status">{ideas.length?'选题预览 · 选一条带回输入框，确认后再发给 AI。':'输入问题或点上面的例子，预览三种拍法。'}</p>
    {ideas.map(idea=><section key={idea.stage}>
      <div><small>{idea.stage}</small><h3>{idea.title}</h3>
        <p>{idea.method}{idea.cta}</p><p>发布后，{idea.metric}。</p>
      </div>
      <button type="button" disabled={disabled} onClick={()=>useIdea(idea)}>{hasDraft?'追加选题':'用这个选题'} <ArrowUpRight size={15}/></button>
    </section>)}
    {error&&<p role="alert">{error}</p>}
  </dialog>;
}
