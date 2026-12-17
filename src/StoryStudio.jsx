import { shotState } from './lifeStoryPlan';

export function Interview({ project, update, askQuestion, run, busy, storyboard }) {
  const { experience, questions = [], answer = '' } = project;
  const question = questions.at(-1);
  const notes = [experience.trim(), answer.trim() && [question, answer.trim()].filter(Boolean).join('\n')].filter(Boolean).join('\n\n');
  const patch = values => update(old => ({...old, ...values}));
  async function ask() {
    const next = (await askQuestion({ experience: notes, questions })).trim();
    if (!next || next.length > 120) throw new Error('没有获得有效追问，已保留原文，可直接生成分镜。');
    patch({ experience: notes, questions: [...questions, next], answer: '' });
  }
  return <div className="story-interview">
    {question && <details><summary>回看与修改采访记录</summary>
      <textarea aria-label="采访记录" disabled={busy} value={experience} onChange={e => patch({experience:e.target.value})} />
    </details>}
    <label><strong>{question || '把记得的片段写下来，几句话就够了。'}</strong>
      <textarea disabled={busy} maxLength={5000} value={question ? answer : experience}
        placeholder={question ? '记不清可以跳过，直接生成分镜。' : '那年我第一次离开家，站在车站门口……'}
        onChange={e => patch({[question ? 'answer' : 'experience']:e.target.value})} />
    </label>
    <small>AI 追问和生成分镜均通过文案服务处理，按现有规则计费。可直接生成分镜。</small>
    <div className="story-row">
      <button className="outline-button" disabled={busy || !(question ? answer : experience).trim()}
        onClick={() => run('采访中', ask)}>AI 接着问</button>
      <button className="primary-button" disabled={busy || !notes}
        onClick={() => run('生成剧本', () => storyboard(notes))}>生成剧本和分镜</button>
      {question && <button className="outline-button" disabled={busy} onClick={() => patch({experience:notes, questions:[], answer:''})}>改为直接写</button>}
    </div>
  </div>;
}

export function Cast({ cast, update, voices, busy, upload, scenes }) {
  function change(id, values) {
    update(old => ({...old, cast:old.cast.map(p => p.id === id ? {...p, ...values} : p)}));
  }
  return <details className="story-cast">
    <summary>人物档案 · {cast.length}　<small>可选，下一集继续用</small></summary>
    <p>每个年龄阶段可单独建档。请仅使用本人或已获授权的照片和声音。</p>
    {cast.map((p,i) => <fieldset className="story-shot" key={p.id} disabled={busy}>
      <legend>{p.name || '人物 ' + (i+1)}</legend>
      <div className="story-pair">
        <label>称呼与年龄<input maxLength={40} placeholder="爸爸 · 35 岁" value={p.name} onChange={e => change(p.id,{name:e.target.value})}/></label>
        <label>外形与衣着<input maxLength={180} placeholder="戴眼镜，蓝色工装" value={p.look} onChange={e => change(p.id,{look:e.target.value})}/></label>
        <label>参考照片<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => upload(e, photo => change(p.id,{photo}))}/></label>
        <label>人物声音<select value={p.speaker} onChange={e => change(p.id,{speaker:e.target.value})}>
          <option value="">暂不绑定</option>
          {voices.map(v => <option key={v.speakerId} value={v.speakerId}>{v.title}</option>)}
        </select></label>
      </div>
      {p.photo && <div className="story-row"><img src={p.photo} alt={p.name} width="72"/><button onClick={() => change(p.id,{photo:''})}>移除照片</button></div>}
      <button disabled={scenes.some(s => s.person === p.id || s.narrator === p.id)} onClick={() => {
        if (window.confirm('移除这份人物档案？')) update(old => ({...old,cast:old.cast.filter(item => item.id !== p.id)}));
      }}>移除档案</button>
    </fieldset>)}
    <button className="outline-button" disabled={busy} onClick={() => update(old => ({...old,cast:[...cast,{id:crypto.randomUUID(), name:'',look:'',photo:'',speaker:''}]}))}>＋ 添加人物</button>
  </details>;
}

export function Filmstrip({scenes, plan, selected, select}) {
  return <nav className="story-strip" aria-label="切换分镜">
    {scenes.map((scene,i) => <button key={scene.id} aria-current={selected === i ? 'step' : undefined} onClick={() => select(i)}>
      <span className="story-frame">
        {scene.visual?.url ? scene.visual.kind === 'video'
          ? <video muted preload="metadata" src={scene.visual.url}/> : <img alt="" src={scene.visual.url}/>
          : <b>{String(i+1).padStart(2,'0')}</b>}
        <small>{shotState(plan.filter(job => job.index === i))}</small>
      </span>
      <strong>第 {i+1} 幕</strong>
      <span>{scene.narration}</span>
    </button>)}
  </nav>;
}
