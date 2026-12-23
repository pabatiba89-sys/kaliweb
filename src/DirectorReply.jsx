import React,{useState} from 'react';

export function parseReply(text){
  const blocks=[];
  for(const raw of text.split(/\r?\n/)){
    const line=raw.replace(/\*\*/g,'').trim().replace(/^[-*•]\s*/,'');
    const m=line.match(/^【(单选|多选)】(.{1,80}?)[：:](.+)$/);
    if(m){
      const options=[...new Set(m[3].split(/[|｜]/).map(x=>x.trim()).filter(Boolean))];
      if(options.length>=2&&options.length<=8&&options.every(x=>x.length<=100)){
        blocks.push({label:m[2],multi:m[1]==='多选',options});
        continue;
      }
    }
    const box=line.match(/^(?:☐|□|▢|⬜|\[\s?\])\s*(.{1,120})$/u);
    if(box){
      if(!blocks.at(-1)?.legacy)blocks.push({legacy:true,label:'可选内容',multi:true,options:[]});
      const {options}=blocks.at(-1);
      if(!options.includes(box[1]))options.push(box[1]);
    }else blocks.push({raw});
  }
  return blocks;
}

export function toggle(items,value,multi){
  return items.includes(value)?items.filter(x=>x!==value):multi?[...items,value]:[value];
}

export default function DirectorReply({text,active,disabled,note,materials,openAssets,confirm}){
  const [answers,setAnswers]=useState({});
  const blocks=parseReply(text);
  const showAssets=/空镜|实拍素材|素材库/.test(text);
  const lines=blocks.flatMap((b,i)=>answers[i]?.length?[b.label+'：'+answers[i].join('、')]:[]);
  if(materials)lines.push('已选空镜素材 '+materials+' 条，请预留镜头。');
  if(note.trim())lines.push('补充：'+note.trim());
  const request=[...lines,'其余按推荐方案，直接给出完整制作稿。'].join('\n');
  return <>{blocks.map((b,i)=>{
    if(active&&b.options)return <fieldset key={i} disabled={disabled} className="kdl-question">
      <legend>{b.label} · {b.multi?'可多选':'单选'}</legend>
      {b.options.map(value=>{
        const checked=answers[i]?.includes(value)||false;
        return <button key={value} aria-pressed={checked} onClick={()=>setAnswers(prev=>({...prev,[i]:toggle(prev[i]||[],value,b.multi)}))}>
          {checked?'✓ ':''}{value}</button>;
      })}
    </fieldset>;
    const line=b.raw??(b.label+'：'+b.options.join(' / '));
    return <span key={i}>{line.split(/(\*\*[^*]+\*\*)/g).map((part,j)=>j%2?<strong key={j}>{part.slice(2,-2)}</strong>:part)}{i<blocks.length-1?'\n':''}</span>;
  })}
  {active&&(blocks.some(b=>b.options)||showAssets||/请确认|请.*回复/.test(text))&&<div className="kdl-answer">
    {showAssets&&<button disabled={disabled} onClick={openAssets}>{materials?'已选 '+materials+' 条空镜 · 更换':'从素材库选空镜'}</button>}
    <button disabled={disabled||request.length>16000} onClick={()=>confirm(request)}>
      {lines.length?'确认并生成制作稿':'按推荐方案生成制作稿'} · 1 积分</button>
    {note.trim()&&<small>会一并发送输入框里的补充内容</small>}
    {request.length>16000&&<small>请缩短补充内容</small>}
  </div>}</>;
}
