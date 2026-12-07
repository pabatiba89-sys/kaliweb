import React, { useEffect, useRef, useState } from 'react';
import { ScanFace, AudioLines, Mic, Users, Clapperboard, Music2, Image, ArrowRight } from 'lucide-react';
import './creator-home.css';

const formats = [
  ['read', '单人口播', '打开真人拍摄台词', Mic],
  ['dialogue', '双人对话', '改编成两人的问答', Users],
  ['oral', '数字人口播', '用形象和声音播报', ScanFace],
  ['professional', '数字人视频', '进入分镜制作', Clapperboard],
  ['music', '音乐制作', '带入歌曲创作描述', Music2],
  ['image', '图片制作', '带入画面描述', Image],
];

export default function CreatorHome({ authed, onLogin, loadAssets, train, generate, produce, session, update }) {
  const { idea = '', detail = '', draft, stage = 'home' } = session;
  const [assets, setAssets] = useState({});
  const [revision, refresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [format, setFormat] = useState('oral');
  const request = useRef(null);
  const recorder = useRef(null);
  const [listening, setListening] = useState(false);
  const SpeechInput = window.SpeechRecognition || window.webkitSpeechRecognition;
  const dictate = () => {
    if (recorder.current) { recorder.current.stop(); return; }
    const recognition = new SpeechInput();
    recognition.lang = document.documentElement.lang || 'zh-CN';
    recognition.onresult = event => update({ idea: [idea, event.results[0][0].transcript].filter(Boolean).join(' ') });
    recognition.onerror = () => setError('语音输入暂不可用，可以直接打字。');
    recognition.onend = () => { recorder.current = null; if (alive.current) setListening(false); };
    recorder.current = recognition;
    try { recognition.start(); setListening(true); }
    catch { recognition.onend(); recognition.onerror(); }
  };
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; request.current?.abort(); recorder.current?.abort(); };
  }, []);
  useEffect(() => {
    let active = true;
    if (authed) {
      setAssets({});
      for (const kind of ['human', 'voice']) {
        loadAssets(kind).catch(() => ({ label: '暂时无法读取' })).then(result => {
          if (active) setAssets(current => ({ ...current, [kind]: result }));
        });
      }
    }
    return () => { active = false; };
  }, [authed, revision, loadAssets]);

  const run = async action => {
    if (!authed) return onLogin();
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError('');
    try { await action(controller.signal); }
    catch (e) { if (alive.current) setError(e.message || '暂时无法完成，请再试一次'); }
    finally { request.current = null; if (alive.current) setBusy(false); }
  };
  const ask = () => run(async signal => {
    const reply = await generate({
      agent: { purpose: 'home-interview' }, topic: idea, messages: [], signal,
      prompt: '用对方的语言，围绕下面这个话题问一个简短、具体的问题，帮助他讲出自己的经历或判断。只输出问题。话题：' + idea,
    });
    if (!signal.aborted) update({ question: reply.text, detail: '', stage: 'chat' });
  });
  const compose = () => run(async signal => {
    const reply = await generate({ prompt: [idea, session.question, detail, '根据以上真实材料写一段口语化文案，保留我的判断，不编造经历。'].filter(Boolean).join('\n'), topic: idea, messages: [], signal });
    if (!signal.aborted) update({ draft: reply.script, stage: 'edit' });
  });
  const go = stage => { setError(''); update({ stage }); };
  const field = (key, value) => update({ draft: { ...draft, [key]: value } });
  return <section className="creator-home">
    <header><span className="creator-mark">K</span><strong>个人品牌内容工作台</strong></header>
    {stage === 'home' && <>
      <h1>今天想讲点什么？</h1>
      <div className="creator-assets">{[['human', '我的数字人', ScanFace], ['voice', '我的声音', AudioLines]].map(([kind,label,Icon]) =>
        <div key={kind}><Icon size={25}/><div><strong>{label}</strong><small>{authed ? assets[kind]?.label || '正在查看…' : '登录后查看'}</small></div>
        <button onClick={() => authed ? train(kind, assets[kind]?.manage) : onLogin()}>{assets[kind]?.manage ? '查看资产' : kind === 'human' ? '准备形象' : '克隆声音'}</button></div>)}</div>
      {authed && <button className="creator-link" onClick={() => refresh(n => n + 1)}>刷新资产状态</button>}
      <label>说一个客户最近问过你的问题<textarea value={idea} placeholder="比如，为什么同样一面柜子，报价差这么多？" onChange={e => update({ idea:e.target.value })}/></label>
      {SpeechInput && <button disabled={busy} className="creator-link" onClick={dictate}><Mic size={16}/> {listening ? '结束口述' : '语音输入'}</button>}
      <button className="primary-button" disabled={busy || listening || !idea.trim()} onClick={ask}>{busy ? '正在准备问题…' : '开始聊天'} <ArrowRight size={16}/></button>
      {draft && <button className="creator-link" onClick={() => go('edit')}>继续上次的草稿</button>}
    </>}
    {stage === 'chat' && <>
      <h1>聊出一份文案</h1><blockquote>{idea}</blockquote>
      <label>{session.question || '你平时会怎么回答？'}<textarea value={detail} onChange={e => update({ detail:e.target.value })} placeholder="可以讲一个细节，或直接用上面的话起草。"/></label>
      <button disabled={busy} className="primary-button" onClick={compose}>{busy ? '正在整理…' : '生成文案'}</button>
      <button disabled={busy} className="creator-link" onClick={() => go('home')}>返回首页</button>
    </>}
    {stage === 'edit' && draft && <>
      <h1>这段话像你吗？</h1>
      {Object.entries({title:'标题',topic:'话题',content:'正文'}).map(([key,label]) => <label key={key}>{label}{key === 'content' ? <textarea rows={6} value={draft[key]} onChange={e=>field(key,e.target.value)}/> : <input value={draft[key]} onChange={e=>field(key,e.target.value)}/>}</label>)}
      <button className="primary-button" disabled={!draft.content.trim()} onClick={()=>go('make')}>就用这版 <ArrowRight size={16}/></button>
      <button className="creator-link" onClick={()=>go('chat')}>补充想法</button><button className="creator-link" onClick={()=>go('home')}>返回首页</button>
    </>}
    {stage === 'make' && draft && <>
      <h1>这份文案要做成什么？</h1><p>{draft.title}</p>
      <div className="creator-formats">{formats.map(([id,label,hint,Icon]) => <button disabled={busy} aria-pressed={id===format} key={id} onClick={()=>setFormat(id)}><Icon/><strong>{label}</strong><small>{hint}</small></button>)}</div>
      {['oral','professional'].includes(format) && [['human','形象'],['voice','声音']].map(([kind,label]) =>
        assets[kind]?.label === '待准备' && <button key={kind} className="creator-link" onClick={()=>train(kind,false)}>准备我的{label}</button>)}
      {['music','image'].includes(format) && <p>下一步会根据定稿生成创作描述，可在制作页修改。</p>}
      <button disabled={busy} className="primary-button" onClick={()=>format==='read' ? go('read') : run(signal=>produce(format,draft,assets,signal))}>{busy ? '正在打开…' : '带着文案去制作'} <ArrowRight size={16}/></button>
      <button disabled={busy} className="creator-link" onClick={()=>go('edit')}>返回文案</button>
    </>}
    {stage === 'read' && draft && <><h1>{draft.title}</h1><article className="creator-script">{draft.content}</article><button className="outline-button" onClick={()=>go('make')}>返回作品选择</button></>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
