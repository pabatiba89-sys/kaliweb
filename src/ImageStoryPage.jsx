import {useEffect,useRef,useState} from 'react';
import {Paperclip,X,Plus,ArrowUp,ArrowRight,Sparkles,Image as ImageIcon,FileText,Video,History,LoaderCircle,ExternalLink} from 'lucide-react';
import {getAccessToken, apiFetch, uploadFile} from './api.js';
import {readRemixStep} from './videoRemix.js';
import {useLocaleCatalog,translateStatic} from './i18n';
import {imageStoryPrompt,parseImageStory} from './imageStory.js';
import './imageStory.css';

export default function ImageStoryPage({language,authVersion,onLogin,onAvatar,onAIVideo,getUploadedUrl}) {
 const catalog=useLocaleCatalog(language);const t=(v)=>translateStatic(v,language,catalog);
 const [project,setProject]=useState({image:'',facts:'',title:'',topic:'',text:'',versions:[]});
 const [scope,setScope]=useState('');const [request,setRequest]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 const [caps,setCaps]=useState(null);const imageFile=useRef(null);
 const [messages,setMessages]=useState([]);const [tab,setTab]=useState('script');
 const picker=useRef(null);const blob=useRef('');const controller=useRef(null);const generation=useRef(0);
 const token=getAccessToken();
 useEffect(()=>{const id=++generation.current;setScope('');setMessages([]);setError('');setBusy(false);imageFile.current=null;
  apiFetch('/api/image-story/capabilities',{auth:false,timeoutMs:10000}).then(r=>{if(id===generation.current)setCaps(r.ok&&r.data?.vision?r.data:{vision:false});});setProject({image:'',facts:'',title:'',topic:'',text:'',versions:[]});
  if(token)crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)).then(hash=>{if(id!==generation.current)return;const key='kali-image-story-'+Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved&&typeof saved.text==='string')setProject({image:saved.imageUrl||'',imageUrl:saved.imageUrl||'',pendingKey:saved.pendingKey||'',analysis:saved.analysis||null,videoPrompt:saved.videoPrompt||'',facts:String(saved.facts||''),title:String(saved.title||''),topic:String(saved.topic||''),text:saved.text,versions:Array.isArray(saved.versions)?saved.versions.filter(v=>v&&typeof v.text==='string').slice(0,12):[]});}catch{}setScope(key);});
  return()=>{generation.current++;controller.current?.abort();if(blob.current)URL.revokeObjectURL(blob.current);};
 },[token,authVersion]);
 function change(patch){setProject(old=>{const next={...old,...patch};if(scope)try{localStorage.setItem(scope,JSON.stringify({...next,image:''}));}catch{}return next;});}
 function select(file){if(!file)return;if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>10*1024*1024){setError('请选择10MB以内的JPG、PNG或WebP图片。');return;}if(blob.current)URL.revokeObjectURL(blob.current);blob.current=URL.createObjectURL(file);imageFile.current=file;change({image:blob.current,imageUrl:'',analysis:null,videoPrompt:''});setError('');}
 function removeAttachment(){
  if(blob.current)URL.revokeObjectURL(blob.current);
  blob.current='';imageFile.current=null;
  change({image:'',imageUrl:'',analysis:null,videoPrompt:''});setError('');
 }
 async function generate(){if(caps?.vision)return generateVision();if(!token){onLogin();return;}if(busy||!scope)return;const id=generation.current;
  let prompt;try{prompt=imageStoryPrompt(project.facts,request||t('写一条适合短视频的口播文案。'),project.text)+'\n输出语言：'+language+'；段落标签固定使用“标题：”“话题：”“正文：”，标签后的内容使用所要求的语言。';}catch(e){setError(e.message);return;}
  setBusy(true);setError('');setMessages(old=>[...old,{role:'user',text:request||t('根据图片说明生成文案')}]);const abort=new AbortController();controller.current=abort;
  let idle;const reset=()=>{clearTimeout(idle);idle=setTimeout(()=>abort.abort(),300000);};reset();
  try{const base=import.meta.env.VITE_API_BASE_URL||'';const response=await fetch(base+'/api/chat/stream',{method:'POST',signal:abort.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({content:prompt,messages:[{role:'user',content:prompt}],topic:project.title||'图片创作',language})});
   if(!response.ok)throw new Error('文案服务暂时不可用，请稍后重试。');if(!response.headers.get('content-type')?.includes('text/event-stream'))throw new Error('文案服务未返回有效内容，请稍后重试。');
   const reader=response.body.getReader();const decoder=new TextDecoder();let buffer='',answer='';
   try{while(true){const {value,done}=await reader.read();if(done)break;reset();buffer=(buffer+decoder.decode(value,{stream:true})).replace(/\r\n/g,'\n');if(buffer.length>1048576||answer.length>50000)throw new Error('文案服务返回内容过长。');let end;while((end=buffer.indexOf('\n\n'))>=0){const block=buffer.slice(0,end);buffer=buffer.slice(end+2);for(const line of block.split('\n')){if(!line.startsWith('data:'))continue;const raw=line.slice(5).trim();if(!raw||raw==='[DONE]')continue;let data;try{data=JSON.parse(raw);}catch{continue;}if(data.error||data.code>=400)throw new Error('文案生成失败，请稍后重试。');const piece=data.choices?.[0]?.delta?.content;if(typeof piece==='string')answer+=piece;}}}}finally{reader.releaseLock();}
   if(id!==generation.current)return;if(!answer.trim()||/<(?:html|script|body|!doctype)/i.test(answer))throw new Error('文案服务未返回有效内容，请稍后重试。');
   const result=parseImageStory(answer);change({...result,videoPrompt:'',versions:[{...result,id:Date.now()},...project.versions].slice(0,12)});setMessages(old=>[...old,{role:'assistant',text:[result.title,result.topic,result.text].filter(Boolean).join('\n\n')}]);setRequest('');setTab('script');
  }catch(e){if(id===generation.current)setError(e.name==='AbortError'?'生成等待已结束，请先检查积分记录后再试。':e.message);}finally{clearTimeout(idle);if(id===generation.current)setBusy(false);}
 }
 function applyVisual(data){
  const result=data.result;if(!result)throw new Error('图片服务未返回有效结果。');
  const draft={title:result.title,topic:result.topic,text:result.text,videoPrompt:result.video_prompt};
  change({...draft,imageUrl:data.image_url||'',analysis:{observations:result.observations,uncertainties:result.uncertainties,questions:result.questions},videoPrompt:result.video_prompt,pendingKey:'',versions:[{...draft,id:Date.now()},...project.versions].slice(0,12)});
  setMessages(old=>[...old,{role:'assistant',text:[result.title,result.topic,result.text,...(result.questions||[])].filter(Boolean).join('\n\n')}]);setRequest('');setTab('script');
 }
 async function checkPending(){if(!project.pendingKey||busy)return;const id=generation.current;setBusy(true);setError('');try{const r=await apiFetch('/api/image-story/requests/'+encodeURIComponent(project.pendingKey),{timeoutMs:15000});if(id!==generation.current)return;if(!r.ok)throw new Error('暂时无法确认任务，请稍后再查。');if(r.data.status==='succeeded')applyVisual(r.data);else if(r.data.status==='failed'){change({pendingKey:''});setError(r.data.error_msg||'图片创作失败，请检查积分记录。');}else setError('任务仍在处理，请稍后继续查询。');}catch(e){if(id===generation.current)setError(e.message);}finally{if(id===generation.current)setBusy(false);}}
 async function generateVision(){
  if(!token){onLogin();return;}if(busy||!scope)return;if(project.pendingKey){setError('请先检查上次图片创作任务，避免重复扣费。');return;}
  if(!imageFile.current){setError('请重新选择参考图片后生成。');return;}
  const id=generation.current;const key=crypto.randomUUID();const file=imageFile.current;const abort=new AbortController();controller.current=abort;
  change({pendingKey:key});setBusy(true);setError('');setMessages(old=>[...old,{role:'user',text:request||t('看图生成文案')}]);let idle;const reset=()=>{clearTimeout(idle);idle=setTimeout(()=>abort.abort(),45000);};const total=setTimeout(()=>abort.abort(),620000);reset();
  try{const form=new FormData();form.append('image',file);form.append('facts',project.facts);form.append('brief',request);form.append('previous',project.text);form.append('language',language);form.append('idempotency_key',key);
   const base=import.meta.env.VITE_API_BASE_URL||'';const response=await fetch(base+'/api/image-story/generate',{method:'POST',signal:abort.signal,headers:{Authorization:'Bearer '+token,Accept:'text/event-stream'},body:form});reset();
   // A non-accepted validation response creates no paid job; uncertain streams retain the key.
   if(!response.ok&&[400,401,403,413,429,503].includes(response.status)){if(id===generation.current)change({pendingKey:''});}
   const data=await readRemixStep(response,reset);if(id!==generation.current)return;
   if(data.status==='succeeded')applyVisual(data);else if(data.status==='failed'){change({pendingKey:''});setError(data.error_msg||'图片创作失败，请检查积分记录。');}else setError('任务仍在处理，请稍后继续查询。');
  }catch(e){if(id===generation.current)setError(e.name==='AbortError'?'请先检查上次图片创作任务，避免重复扣费。':e.message);}finally{clearTimeout(idle);clearTimeout(total);if(id===generation.current)setBusy(false);}
 }
 async function aiVideo(){if(!token){onLogin();return;}if(busy)return;const id=generation.current;setBusy(true);setError('');try{let url=project.imageUrl;if(!url){if(!imageFile.current)throw new Error('请重新选择参考图片后生成。');const uploaded=await uploadFile(imageFile.current,{source:'image-story'});if(id!==generation.current)return;url=uploaded.ok&&getUploadedUrl(uploaded);if(!url)throw new Error('图片上传失败，请重试。');change({imageUrl:url});}onAIVideo({source:'image-story',text:project.videoPrompt||project.text||request,imageUrl:url,revision:Date.now()});}catch(e){if(id===generation.current)setError(e.message);}finally{if(id===generation.current)setBusy(false);}}
 function avatar(){if(!token){onLogin();return;}if(!project.text.trim()||project.text.length>3600){setError('请先确认3600字以内的口播文案。');return;}onAvatar({source:'image-story',productionType:'oral',title:project.title,topic:project.topic,script:project.text,content:project.text,createdAt:Date.now()});}
 return <div className="image-story-page">
  <header className="is-header"><div><span><Sparkles size={14}/>{t('图片创作台')}</span><h1>{project.title||t('让一张图片，成为一个故事。')}</h1></div><span className="is-project-note">{t('独立创作空间')}</span></header>
  <div className="is-layout">
   <aside className="is-chat"><header><Sparkles size={17}/><strong>{t('创作对话')}</strong></header><div className="is-chat-scroll"><div className="is-assistant-message">{t('先放入一张图片，告诉我你想表达什么。文案、话题和制作方案会保留在右侧画布。')}</div><div className="is-service-note">{t(caps?.vision?'图片理解已接入，生成时会上传图片并依据图片及补充信息创作。':'自动图片理解尚未接入。请填写图片说明，当前文案仅依据你提供的信息生成。')}</div>{messages.map((m,i)=><div key={i} className={'is-message '+m.role}><small>{t(m.role==='user'?'我的要求':'创作助手')}</small><p>{m.text}</p></div>)}{busy&&<p role="status"><LoaderCircle className="is-spinning" size={16}/>{t('正在创作文案…')}</p>}</div><div className="is-composer" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy&&!project.pendingKey)select(e.dataTransfer.files[0]);}}>
    <input hidden ref={picker} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{select(e.target.files[0]);e.target.value='';}}/>
    {project.image&&<div className="is-attachment-preview">
      <img src={project.image} alt={t('参考图片')}/>
      <span>{imageFile.current?.name||t('参考图片')}</span>
      <button type="button" disabled={busy||Boolean(project.pendingKey)} aria-label={t('移除附件')} onClick={removeAttachment}><X size={14}/></button>
    </div>}
    <textarea disabled={busy} value={request} onChange={e=>setRequest(e.target.value)} maxLength={2000} placeholder={t('例如：开头更有吸引力，控制在30秒左右。')}/><div className="is-attachment-tools"><button type="button" disabled={busy||Boolean(project.pendingKey)} onClick={()=>picker.current?.click()}><Paperclip size={16}/>{t('上传附件')}</button><small>JPG / PNG / WebP · 10 MB</small></div>
    <footer><small>{caps?.vision&&Number.isFinite(caps.generation_credits)?caps.generation_credits+' '+t('积分 / 次'):t('生成文案按现有积分规则计费')}</small><button disabled={busy||Boolean(token&&!scope)||Boolean(project.pendingKey)||(caps?.vision?!project.image:!project.facts.trim())} onClick={generate} aria-label={t('生成文案')}><ArrowUp size={19}/></button></footer>{project.pendingKey&&<button className="is-check-task" disabled={busy} onClick={checkPending}>{t('检查上次任务')}</button>}</div></aside>
   <main className="is-canvas"><div className="is-canvas-title"><span>{t('创作画布')}</span><span>01 <ArrowRight size={12}/>02<ArrowRight size={12}/>03</span></div>
    <section className="is-source"><div className="is-section-title"><span>01</span><h2>{t('图片与灵感')}</h2></div><div className={'is-source-grid'+(project.image?'':' is-source-empty')}>{project.image&&<div className="is-image-drop has-image"><img src={project.image} alt={t('参考图片')}/></div>}<label>{t('图片说明')}<textarea value={project.facts} disabled={busy} onChange={e=>change({facts:e.target.value})} maxLength={4000} placeholder={t('描述图片主体、图中文字、产品特点，以及不能编造的信息。')}/><small>{t('草稿保存在当前浏览器。生成或进入视频制作时，图片会上传到现有存储服务。')}</small></label></div>{project.analysis&&<div className="is-visual-facts"><h3>{t('图片理解')}</h3>{['observations','uncertainties','questions'].map(key=>project.analysis[key]?.length>0&&<div key={key}><strong>{t(key==='observations'?'观察到的内容':key==='uncertainties'?'尚不能确认':'需要补充的信息')}</strong><ul>{project.analysis[key].map((text,i)=><li key={i}>{text}</li>)}</ul></div>)}</div>}</section>
    <section className="is-output"><div className="is-section-title"><span>02</span><h2>{t('文案与方案')}</h2></div><div className="is-tabs"><button className={tab==='script'?'active':''} onClick={()=>setTab('script')}><FileText size={15}/>{t('文案')}</button><button className={tab==='versions'?'active':''} onClick={()=>setTab('versions')}><History size={15}/>{t('版本记录')}</button></div>{tab==='script'?<div className="is-editor"><label>{t('标题')}<input maxLength={80} value={project.title} disabled={busy} onChange={e=>change({title:e.target.value})}/></label><label>{t('话题')}<input value={project.topic} maxLength={80} disabled={busy} onChange={e=>change({topic:e.target.value})} placeholder="#AI #生活灵感"/></label><label className="is-script-field">{t('口播文案')}<textarea disabled={busy} value={project.text} onChange={e=>change({text:e.target.value})} maxLength={3600} placeholder={t('文案将在这里出现，也可以直接编辑已有文案。')}/><small>{project.text.length} / 3600</small></label></div>:<div className="is-versions">{!project.versions.length&&<p>{t('生成后可在这里恢复历史版本。')}</p>}{project.versions.map((v,i)=><button key={v.id} disabled={busy} onClick={()=>{change({title:v.title,topic:v.topic,text:v.text,videoPrompt:v.videoPrompt||''});setTab('script');}}><span>V{project.versions.length-i}</span><strong>{v.title||t('文案')}</strong><ArrowRight size={14}/></button>)}</div>}</section>
   </main>
   <aside className="is-production"><div className="is-section-title"><span>03</span><h2>{t('制作视频')}</h2></div><div className="is-production-card"><Video size={23}/><h3>{t('数字人口播')}</h3><p>{t('确认文案后，选择自己的数字人和声音进入制作。')}</p><button disabled={busy||!project.text.trim()} onClick={avatar}>{t('使用这版文案')}<ArrowRight size={15}/></button></div><div className="is-production-card"><ImageIcon size={23}/><h3>{t('AI 图生视频')}</h3><p>{t('携带参考图片与镜头提示词进入AI视频工坊，确认参数后制作。')}</p><button disabled={busy} onClick={aiVideo}>{t('打开视频工坊')}<ExternalLink size={14}/></button></div><p className="is-cost-note">{t('视频制作单独计费。此页只交接草稿，不自动提交制作或发布。')}</p></aside>
  </div>{error&&<div className="is-error" role="alert">{t(error)}<button onClick={()=>setError('')}>×</button></div>}
 </div>;
}
