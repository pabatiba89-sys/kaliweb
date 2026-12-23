export const examples = {
  数字人: '用我的数字人讲白茶，30秒竖屏，中间穿插茶园实拍',
  素材混剪: '把旅行素材混剪成45秒横屏短片，保留环境声',
  音乐MV: '用一首民谣做60秒音乐MV，副歌切到城市夜景',
  图片: '用产品图片做15秒竖屏广告，结尾展示包装',
  AI视频: '做一条20秒AI视频，清晨的雾从茶山上散开'
};

const role = '你是喀理 AI 视频导演。自然对话，沿用已确认的创作要求。按需提供文案、分镜和修改建议，信息不足时先问关键问题。当前仅策划，不声称已生成视频或查看未提供的素材。';
const failure=(code,message)=>Object.assign(new Error(message || '对话失败，请检查历史记录。'),{code:Number(code)});

export async function sendDirector({token,id,content,onText,onSaved,signal}){
  if(!token)throw failure(401,'请先登录');
  const body={messages:[{role:'system',content:role},{role:'user',content}]};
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
