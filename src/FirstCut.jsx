import React,{useEffect,useRef,useState} from 'react';
import {ArrowRight,Pause,Play,Volume2,X,Shuffle} from 'lucide-react';
import {getAccessToken} from './api.js';
import {sendDirector} from './directorLab.js';
import {videoDraft} from './interview.js';
import {sampleCut,parseCut,cutInstruction} from './firstCut.js';
import './firstCut.css';

const steps=['开场','展开','收尾','整条试听'];
const questions=['哪一句能让你停下来？','你会怎么讲明白？','你希望观众带走什么？','听听连起来像不像你。'];
export default function FirstCut({initial,onLogin,make,leave}){
  const [cut,setCut]=useState(initial?.cut||sampleCut);
  const [step,setStep]=useState(initial?3:0),[picks,setPicks]=useState(initial?.picks||[0,0,0]);
  const [playing,setPlaying]=useState(-1),[caption,setCaption]=useState('');
  const [prompt,setPrompt]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const dialog=useRef(null), utterance=useRef(null),request=useRef(null);
  const lines=cut.pairs.map((pair,i)=>pair[picks[i]]);
  const valid=lines.every(line=>line.trim());
  function stop(){
    if(utterance.current){utterance.current=null;window.speechSynthesis?.cancel();}
    setPlaying(-1);setCaption('');
  }
  useEffect(()=>()=>{request.current?.abort();if(utterance.current){utterance.current=null;window.speechSynthesis?.cancel();}},[]);
  function listen(index,all=false){
    stop();setError('');
    if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){setError('当前浏览器不支持朗读。可直接编辑和使用文案。');return;}
    function speak(i){
      const line=all?lines[i]:cut.pairs[step][i];
      const voice=new window.SpeechSynthesisUtterance(line);
      voice.lang='zh-CN';voice.rate=1;
      utterance.current=voice;setCaption(line);setPlaying(i);
      voice.onend=()=>{if(utterance.current!==voice)return;utterance.current=null;if(all&&i<2)speak(i+1);else stop();};
      voice.onerror=()=>{if(utterance.current===voice){utterance.current=null;stop();setError('未能朗读，请检查设备中文语音支持。');}};
      window.speechSynthesis.speak(voice);
    }
    speak(index);
  }
  function goto(i){stop();setError('');setStep(i);}
  function pick(i){setPicks(picks.map((n,j)=>j===step?i:n));goto(step+1);}
  async function generate(e){
    e.preventDefault();
    if(request.current||!prompt.trim())return;
    const token=getAccessToken();
    if(!token){dialog.current.close();onLogin();return;}
    const controller=new AbortController();request.current=controller;setBusy(true);setError('');
    let text='';
    try{
      await sendDirector({token,content:prompt.trim(),interview:true,instruction:cutInstruction,signal:controller.signal,
        onText:chunk=>{text+=chunk;},onSaved:()=>{}});
      if(controller.signal.aborted)return;
      const result=parseCut(text);
      setCut(result);setPicks([0,0,0]);goto(0);dialog.current.close();
    }catch(err){
      if(controller.signal.aborted)return;
      if(err.code===401){dialog.current.close();onLogin();}
      else setError(err instanceof SyntaxError?'返回的选题格式有误，请重试。':err.message||'生成失败，请重试。');
    }finally{request.current=null;setBusy(false);}
  }
  const current=caption||(step===3?cut.title:lines[step]);
  return <section className="cut" translate="no">
    <div className="cut-top"><strong>喀理　/　口播试镜</strong><button onClick={leave}>返回工作台 <ArrowRight size={15}/></button></div>
    <div className="cut-body">
      <div className="cut-stage">
        <nav aria-label="创作步骤">{steps.map((name,i)=><button key={name} aria-current={step===i?'step':undefined} onClick={()=>goto(i)}>{name}</button>)}</nav>
        <h1>{questions[step]}</h1>
        <div className="cut-topic"><span>{cut.sample?'示例':'主题'} · {cut.title}</span><button onClick={()=>{stop();setError('');dialog.current.showModal();}}><Shuffle size={14}/>换我的主题</button></div>
        {step<3?cut.pairs[step].map((line,i)=><div key={i} className="cut-option" data-speaking={playing===i}>
          <button className="cut-pick" onClick={()=>pick(i)} disabled={!line.trim()}>
            <small>{i?'B':'A'}</small><span>{line||'请在整条试听中补全文案'}</span><ArrowRight size={18}/>
          </button>
          <button className="cut-play" aria-label={'试听'+(i?'B':'A')} onClick={()=>playing===i?stop():listen(i)} disabled={!line.trim()}>{playing===i?<Pause size={18}/>:<Volume2 size={18}/>}</button>
        </div>):<div className="cut-edit">{lines.map((line,i)=><label key={i}>{steps[i]}
          <textarea rows={i===1?3:2} maxLength={600} value={line} onChange={e=>{
            stop();const pairs=cut.pairs.map(pair=>pair.slice());pairs[i][picks[i]]=e.target.value;
            setCut({...cut,pairs});
          }}/>
        </label>)}</div>}
        {step===3?<div className="cut-final">
          <button disabled={!valid} onClick={()=>playing>=0?stop():listen(0,true)}>{playing>=0?<Pause size={16}/>:<Play size={16}/>} {playing>=0?'停止试听':'听完整稿'}</button>
          <button disabled={!valid} onClick={()=>{stop();if(!getAccessToken())return onLogin();make(videoDraft({...cut,script:lines.join('\n')}),{cut,picks});}}>去制作数字人视频 <ArrowRight size={16}/></button>
        </div>:<p>点击句子选用，点喇叭试听。随时可以回到上一段重选。</p>}
        {error&&!dialog.current?.open&&<p role="alert">{error}</p>}
      </div>
      <aside className="cut-screen" data-custom={!cut.sample}>
        <div>口播预览 <span>9:16</span></div>
        <strong className={current.length>45?'long':''}>{current}</strong>
        <footer><span>{playing>=0?'设备朗读中':'示意画面 · 设备朗读'}</span>
          <div>{lines.map((_,i)=><i key={i} className={i<=(step===3&&playing>=0?playing:step)?'lit':''}/>)}</div>
        </footer>
      </aside>
    </div>
    <dialog ref={dialog} onCancel={e=>{if(busy)e.preventDefault();}} onClose={()=>setError('')}>
      <form onSubmit={generate}>
        <div className="cut-top"><strong>用你的问题试一条</strong><button type="button" aria-label="关闭" onClick={()=>{request.current?.abort();dialog.current.close();}}><X size={18}/></button></div>
        <textarea autoFocus required maxLength={500} rows={4} placeholder="例如：客户问，为什么同样是做视频，你们的报价高一倍？" value={prompt} onChange={e=>setPrompt(e.target.value)} disabled={busy}/>
        <p>发送到喀理 AI 对话并保留记录。生成成功后将替换当前试稿，不会提交视频制作。</p>
        {error&&<p role="alert">{error}</p>}
        <button className="cut-generate" disabled={busy||!prompt.trim()}>{busy?'正在写两种讲法…':getAccessToken()?'生成两种讲法':'登录后生成'}</button>
      </form>
    </dialog>
  </section>;
}
