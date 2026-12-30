import {chatContent} from './directorImages.js';
export const examples = {
  oral: '用数字人讲清楚，为什么越忙越没进步？做成30秒口播',
  mix: '把通勤和办公素材剪成短片，聊聊忙碌和高效的区别',
  ai: '镜头从迷宫里升到高空，让人一眼看清出口在哪',
  image: '用我的照片做一张「跳出惯性思维」主题海报',
  music: '写一首民谣，唱出从盲目跟风到独立思考的转变',
  dialogue:'两位合伙人讨论，为什么有人越努力，反而离目标越远？',
  solo:'一个人面对镜头，用生活中的例子讲清什么是沉没成本'
};

const role = '你是喀理 AI 视频导演。自然对话，沿用已确认的创作要求。按需提供文案、分镜和修改建议，创作请求以当前主题和指定指令集为准。已有主题或原文就直接给完整初稿，无需先确认时长、受众、风格或制作参数。时长按指令集或内容需要自行安排。评论、新闻、法律政策等选题按议题本身创作，不虚构成产品或套用商品卖点。未指明具体法域或法案版本时可按议题整体展开，不编造条款、日期或数据。只有缺少无法从上下文得到的关键主题或原文时才问一个具体问题。只有用户明确要选方案时才使用【单选】问题：选项一|选项二 或【多选】问题：选项一|选项二。用户可以在本对话内确认制作。不得声称已执行任务。用户要求创作口播、视频或评论稿时，直接给出一个可直接交付制作的正文，使用 <制作稿 类型="oral">纯正文</制作稿>。类型可取 oral 数字人出镜混剪（默认数字人视频）、mix 纯素材混剪（无人出镜）、professional 形象播报、materialPackage 素材成片、ai 文生视频、frame 图生视频、image 图片、music 歌词。数字人口播必须在制作稿标签前分两行给出“标题：具体短标题”和“话题：#话题一 #话题二 #话题三”，根据本稿主题提炼，用户指定的优先保留，修改时也要带上。口播或混剪标签内只放配音原文，不带标题、话题、镜头和说明；AI视频写具体画面运动与声音；音乐只放歌词。沿用用户最新修改。闲聊时无需制作稿。';
const failure=(code,message)=>Object.assign(new Error(message || '对话失败，请检查历史记录。'),{code:Number(code)});

function recentTurns(rows){
  const messages=[];
  let remaining=32000;
  for(let i=rows.length-1;i>0&&messages.length<12;i--){
    const a=rows[i],u=rows[i-1];
    if(a.role!=='assistant'||u.role!=='user'||[a,u].some(m=>m.incomplete||m.error||typeof m.content!=='string'||!m.content.trim()))continue;
    const size=a.content.length+u.content.length;
    if(size>remaining)break;
    remaining-=size;
    messages.unshift({role:'user',content:u.content},{role:'assistant',content:a.content});
    i--;
  }
  return messages;
}

export function requestedLength(text){
  const match=text.trim().match(/(?:^|要求(?:是|为)?|写到|改成|扩写到|正文字数|写|要|达到|给我)\s*([1-9]\d{1,4})\s*字(?:的(?:稿子|文案|口播稿|文章))?[。！!\s]*$/u);
  return match?Number(match[1]):0;
}

export async function sendDirector({token,id,history=[],content,images=[],onText,onSaved,signal,interview=false,instruction=''}){
  if(!token)throw failure(401,'请先登录');
  const turns=id&&!interview?recentTurns(history):[];
  const target=requestedLength(content);
  const rules='创作要求冲突时，本轮用户明确指定的篇幅、风格、语言和格式优先于默认模板、指令集偏好和旧稿。未变更的要求继续有效。只提出修改或字数要求时，针对上一稿直接返回完整修订稿，不能原样复述。'
    +(target?'本轮正文目标为'+target+'字，不计标题、话题、标签和标点。按目标分配段落，补充具体分析，输出前核对篇幅。':'');
  const body={messages:[{role:'system',content:interview?instruction:[role,instruction,rules].join('\n')},...turns,{role:'user',content:chatContent(content,images)}]};
  if(body.messages[0].content.length>16000)throw failure(400,'指令集与创作设置合计过长，请精简后再试。');
  if(id!=null){
    if(!Number.isSafeInteger(id)||id<=0)throw failure(400,'会话编号无效');
    body.conversation_id=id;
  }
  const res=await fetch('/api/chat',{method:'POST',signal,
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'text/event-stream'},
    body:JSON.stringify(body)});
  const type=res.headers.get('content-type')||'';
  if(type.includes('application/json')){
    const err=await res.json();
    throw failure(err.code??res.status,err.msg||err.message);
  }
  if(!res.ok||!type.includes('text/event-stream')||!res.body)throw failure(res.status,'对话接口响应异常');
  const reader=res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer='', saved;
  try{
    while(true){
      const {value,done}=await reader.read();
      if(done)throw failure(0,'连接中断');
      const frames=(buffer+value).split(/\r?\n\r?\n/);
      buffer=frames.pop();
      for(const frame of frames){
        const data=frame.split(/\r?\n/).filter(l=>l.startsWith('data:')).map(l=>l.slice(5).trim()).join('\n');
        if(!data)continue;
        if(data==='[DONE]'){
          if(!saved)throw failure(0,'缺少保存确认');
          return saved;
        }
        const item=JSON.parse(data);
        if(item.error)throw failure(item.error.code,item.error.message);
        if(item.type==='metadata'){
          const n=item.conversation_id;
          if(!Number.isSafeInteger(n)||n<=0||(id!=null&&id!==n))throw failure(0,'会话编号异常');
          saved=item;
          onSaved(item);
        }
        const delta=item.choices?.[0]?.delta?.content;
        if(typeof delta==='string')onText(delta);
      }
    }
  }finally{await reader.cancel().catch(()=>{});}
}

export function restoreDraft(drafts,target,messages){
  const draft=drafts.get(target);
  if(!draft)return '';
  const lastQuestion=messages.filter(m=>m.role==='user').at(-1)?.content;
  if(draft.uncertain && lastQuestion?.trim()===draft.text.trim()){
    drafts.delete(target);
    return '';
  }
  return draft.text;
}

export const productionModes={oral:'数字人混剪',mix:'素材混剪',ai:'文生视频',frame:'图生视频',image:'生成图片',music:'音乐与 MV',professional:'形象播报 Pro',materialPackage:'素材成片 Pro',realman:'视频包装'};
function copyFields(text){
  const rows=text.replace(/\*\*/g,'').split(/\r?\n/);
  let title='',topic='',labelled=false,pending='';
  const lines=[];
  for(const row of rows){
    const line=row.replace(/^\s*(?:#{1,6}\s+)?/,'').trim();
    const field=line.match(/^(?:[🏷📌🎯🎙️\s-]+)?(?:【([^】]+)】\s*[:：]?|(视频标题|口播标题|标题|标签话题|话题标签|推荐话题|视频话题|话题|标签|正文|文案|口播稿|口播文案|口播正文)\s*[:：])\s*(.*)$/u);
    const key=field?.[1]||field?.[2]||'';
    if(/^(视频标题|口播标题|标题|标签话题|话题标签|推荐话题|视频话题|话题|标签)$/.test(key)){
      pending=key.endsWith('标题')?'title':'topic';
      if(!field[3])continue;
    }else if(/^(正文|文案|口播稿|口播文案|口播正文)$/.test(key)){
      pending='';labelled=true;lines.length=0;lines.push(field[3]);continue;
    }else if(/^[#＃][\p{L}\p{N}_]+(?:[\s,，、]*[#＃][\p{L}\p{N}_]+)*$/u.test(line)){
      topic=[topic,line].filter(Boolean).join(' ');pending='';continue;
    }else if(!pending||field){lines.push(row);pending='';continue;}
    if(!line)continue;
    const value=field?field[3]:line;
    if(pending==='title')title=value;
    else topic=value;
    pending='';
  }
  return {title,topic,script:lines.join('\n').trim(),labelled};
}

export function humanCopy(text,copy){
  const parsed=copyFields(text.replace(/<\/?制作稿[^>]*>/g,''));
  const script=parsed.script;
  const title=(copy?.title?.trim()||parsed.title||script.split(/[。！？!?\n]/)[0].slice(0,30)||'数字人口播').slice(0,80);
  let topic=copy?.topic?.trim()||parsed.topic;
  if(!topic){
    const words=typeof Intl.Segmenter==='function'?
      [...new Intl.Segmenter('zh',{granularity:'word'}).segment(title)].filter(x=>x.isWordLike).map(x=>x.segment):[];
    const keywords=[...new Set(words.filter(x=>x.length>=2&&!/^(为什么|怎么|如何|我们|他们|自己|一个|什么|大家|今天|不是|就是|其实|可以|应该|到底|真的|这个|这些|那么|没有)$/.test(x)))].slice(0,3);
    topic=(keywords.length?keywords:[title.replace(/[^\p{L}\p{N}]/gu,'').slice(0,12)||'数字人口播']).map(x=>'#'+x).join(' ');
  }
  return {title,topic,script};
}

export function productionPlan(text,request=''){
  const rawText=text.split('<资产选择>')[0];
  // Some chat responses strip the brackets around the production header.
  const bare=rawText.match(/^\s*(?:\*\*)?制作稿\s*类型\s*[=：:]\s*["“']?(image|music)["”']?(?:\*\*)?[ \t：:]*\r?\n([\s\S]+)$/i);
  const visible=bare?'<制作稿 类型="'+bare[1].toLowerCase()+'">'+bare[2].replace(/<\/制作稿>\s*$/,'')+'</制作稿>':rawText;
  const marked=visible.match(/<制作稿[^>]*>([\s\S]*?)<\/制作稿>/);
  const display=visible.replace(/<\/?制作稿[^>]*(?:>|$)/g,'').replace(/<\/?(?:制(?:作)?|资(?:产(?:选)?)?)?$/,'').trim();
  const mode=marked?.[0].match(/类型\s*=\s*["'“]?([a-zA-Z]+)/)?.[1];
  const fields=copyFields(display);
  const structured=!visible.includes('<制作稿')&&(fields.labelled||(fields.topic&&(fields.title||fields.script.length>=40)))&&
    !/【[单多]选】|请确认|请回复/.test(display);
  const suggested=Object.hasOwn(productionModes,mode)?mode:
    /包装|加字幕/.test(request)?'realman':/数字人|口播/.test(request)?'oral':
    /音乐|歌曲|歌词|\bMV\b/i.test(request)?'music':/混剪|素材剪/.test(request)?'mix':
    /图生视频|图片.*视频|照片.*视频/.test(request)?'frame':/生成图片|海报|画一/.test(request)?'image':/照片/.test(request)?'frame':structured?'oral':'ai';
  const raw=marked?.[1]?.trim()||'';
  const script=marked?(['oral','mix','professional','materialPackage'].includes(suggested)?copyFields(raw).script:raw)
    :structured?fields.script:'';
  const media=['image','music'].includes(suggested);
  const clean=value=>suggested==='image'?value.replace(/^(?:海报设计|图片生成|画面|图像)?提示词\s*[:：]\s*/,''):value;
  return {suggested,script:clean(script),display:clean(display),title:fields.title,topic:fields.topic,media:media&&!!marked};
}

// A bare production action is equivalent to clicking the corresponding make button.
export function reviewShortcut(content,plan){
  if(!plan?.script||!['oral','mix','professional','materialPackage'].includes(plan.suggested))return null;
  const action=content.replace(/\s+/g,'').replace(/^(?:请|帮我|直接|开始|立即|确认|就用这版|用上面的文案)+/,'').replace(/[吧。！!]+$/,'');
  const match=action.match(/^(?:制作|生成|做成|做)(数字人(?:混剪|口播)?|纯素材混剪|素材混剪)?(?:视频|成片)?$/);
  if(!match)return null;
  const mode=match[1]?(match[1].startsWith('数字人')?'oral':'mix'):plan.suggested;
  return ['oral','mix'].includes(mode)?{action:'review',mode,names:{},random:false}:null;
}

export function matchRecord(records,job){
  if(job.taskId)return records.find(r=>String(r.taskId)===String(job.taskId));
  if(job.recordId)return records.find(r=>String(r.id)===String(job.recordId));
}

// A quote belongs to an immutable request. A second click must never reuse it.
export async function quoteClip(request,payload){
  const result=await request('/api/ai-video/quote',{method:'POST',body:payload,timeoutMs:20000});
  const price=result.data?.charged_credits;
  if(!result.ok||price==null||price===''||!Number.isFinite(Number(price))||Number(price)<0)
    throw Error(result.message||'无法获取报价，请检查参数或使用完整制作。');
  if(result.data.affordable===false)throw Error('余额不足，预计需要 '+price+' 积分。');
  let used=false;
  return {price,async submit(){
    if(used)throw Error('该报价已提交，请查看任务记录。');
    used=true;
    const res=await request('/api/ai-video/create',{method:'POST',body:payload,timeoutMs:90000});
    if(!res.ok)throw Error(res.message||'提交结果未确认');
    return res.data;
  }};
}
