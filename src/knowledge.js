export const categories=['专业知识','个人经历','商业案例','核心观点','决策模型','表达风格'];
export function shelf(scope){
  if(!scope) throw Error('请重新登录后使用我的知识。');
  return 'kali:knowledge:1:'+scope;
}
export function readShelf(scope){
  const raw=localStorage.getItem(shelf(scope));
  const items=raw===null?[]:JSON.parse(raw);
  if(!Array.isArray(items)) throw Error('本机知识无法读取，请检查浏览器存储。');
  return items;
}
export function replaceShelf(scope,previous,next){
  if(JSON.stringify(readShelf(scope))!==JSON.stringify(previous)) throw Error('知识已更新，请重新打开后再操作。');
  localStorage.setItem(shelf(scope),JSON.stringify(next));
  return next;
}
export function candidates(result,turns){
  const created=Date.now();
  return [['个人经历',result.story],['核心观点',result.lesson]].filter(([,v])=>v?.trim()).map(([type,text])=>({
    id:crypto.randomUUID(),type,text:text.trim(),scene:'',source:'AI 采访',created,
    evidence:turns.map(t=>t.answer).join('\n'),confirmed:false,allowed:false
  }));
}
export function knowledgeContent(items,ids,topic){
  const selected=items.filter(i=>ids.includes(i.id)&&i.confirmed===true&&i.allowed===true);
  if(!selected.length||selected.length!==ids.length)throw Error('请重新选择已确认并授权的资料。');
  const content=JSON.stringify({topic:topic.trim()||'从这些经历中提炼一个值得分享的判断',references:selected.map(({type,text,scene})=>({type,text,scene}))});
  if(content.length>12000)throw Error('资料过长，请减少引用条目。');
  return content;
}
