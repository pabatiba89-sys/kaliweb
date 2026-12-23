import {assetKey,labels} from './directorAssets.js';
import {flowSteps} from './directorFlows.js';

const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/\s+/g,'');

async function findAsset(load,key,name,rng){
  const seen=new Set();
  const filter=typeof name==='string'?{query:name}:name;
  const query=normalize(filter.query);
  let remaining=filter.index||1;
  let cursor;
  for(let page=1;page<=40;page++){
    const result=await load(key,{page,cursor});
    const available=result.items.filter(item=>{
      const id=assetKey(item);
      if(seen.has(id)||!(key==='material'?item.url:key==='music'?item.audioUrl:item.id))return false;
      seen.add(id);
      return true;
    });
    if(name==='随机'&&available.length)return available[Math.floor(rng()*available.length)];
    for(const x of available){
      const fields=filter.by==='tag'?[x.title,x.meta,...(x.tags||[])]:[x.title];
      if(filter.by==='tag'&&key==='voice'){
        const gender=normalize(String(x.meta||'').split(' · ')[0]);
        if(gender==='female')fields.push('女');
        if(gender==='male')fields.push('男');
      }
      if((!query||fields.some(v=>normalize(v).includes(query)))&&--remaining===0)return x;
    }
    if(!result.more||(!available.length&&result.cursor===cursor))break;
    cursor=result.cursor;
  }
}

export async function resolveSelection(load,intent,cfg,current,rng=Math.random){
  const rules={...intent.names};
  if(rules.template){
    rules[cfg.order.includes('mixTemplate')?'mixTemplate':'videoTemplate']=rules.template;
    delete rules.template;
  }
  if(intent.action==='review'&&!intent.random){
    for(const k of flowSteps(cfg)){
      if(!current[k]&&k!=='material')rules[k]??={index:1};
    }
  }
  if(intent.random){
    for(const k of flowSteps(cfg)){
      if(current[k]&&(k!=='material'||current[k].length))continue;
      rules[k]??='随机';
    }
    if(cfg.music==='auto'&&!current.music)rules.music??='随机';
  }
  const next={...current};
  const results=await Promise.all(Object.entries(rules).map(async ([key,name])=>{
    try{
      const target=name?.from?current[name.from]?.title:name;
      const item=target?await findAsset(load,key,target,rng):null;
      if(item){
        next[key]=key==='material'?[item]:item;
        return {key,ok:true};
      }
      delete next[key];
      return {key,message:labels[key]+(name==='随机'?'暂无可选项':'未匹配到「'+(typeof name==='string'?name:name.from?'当前'+labels[name.from]+'同名项':name.query||'第'+name.index+'个')+'」')};
    }catch(e){
      if(Number(e.code)===401)throw e;
      delete next[key];
      return {key,message:labels[key]+'查询失败'};
    }
  }));
  const issues=results.filter(x=>!x.ok);
  return {next,issues,selected:results.filter(x=>x.ok).map(x=>labels[x.key])};
}

const kinds=['human','voice','template','videoTemplate','mixTemplate','music','material'];
const validText=v=>typeof v==='string'&&v.trim().length>0&&v.length<=64&&!/[<>\n]/.test(v);
export function selectionInstruction({mode,assets,picker,hasScript}){
  const context={mode:mode||'auto',hasScript,openList:picker?.kind||null,
    selected:Object.keys(labels).filter(k=>k==='material'?assets[k]?.length:assets[k])};
  return '。理解用户任何自然语言、代词、上下文和组合要求，决定是否调用喀理资源。当前状态'+JSON.stringify(context)+
    '。普通聊天、咨询、仅写文案不调用资源。需要操作时，正文简短回应，在所有正文及制作稿之后追加唯一一行<资产选择>JSON对象</资产选择>。不加代码块，禁止声称已执行。'+
    '字段action为select选用、list浏览、review进入确认、undo撤销选择、pick选当前列表序号、more下一页、close收起。资源键human数字人、voice声音、template剪辑模板、music音乐、material空镜。'+
    'select和review可同时指定多种资源，例如{"action":"select","mode":"oral","human":"名字","voice":"名字","random":true}。数字人出镜混剪用mode=oral，仅无数字人的纯素材混剪用mode=mix。名称用原名，同名默认首个，代词引用前文。沿用当前已选形象的名字找声音用"voice":{"from":"human"}，反向用"human":{"from":"voice"}。按属性或编号用{"query":"女","by":"tag","index":1}，by为tag名称标签或name仅名称，index从1开始，无关键词可省略query。单项随机值为"随机"，其余随机设random:true。不要猜测人名。'+
    '浏览用{"action":"list","kind":"voice","query":"女"}。仅当前列表选序号用{"action":"pick","index":2}。只配置资源时不写制作稿。创作和配置同时出现时同时输出制作稿和操作。用户要直接成片时用review，hasScript为true且用户只要求制作时只返回review操作，严禁重复、改写或朗读上一版稿件，缺稿先给制作稿。不得输出网址、ID或支付指令。';
}

const validIndex=n=>Number.isInteger(n)&&n>0&&n<=999;
function validRule(v){
  if(validText(v))return true;
  return v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>['by','query','index'].includes(k))
    &&(v.by===undefined||['name','tag'].includes(v.by))
    &&(v.query===undefined||validText(v.query))
    &&(v.index===undefined||validIndex(v.index))&&(v.query||v.index);
}

export function modelSelection(reply){
  const tag=reply.match(/<资产选择>([^<>]{2,1600})<\/资产选择>\s*$/);
  if(!tag||reply.indexOf('<资产选择>')!==tag.index)return null;
  try{
    const obj=JSON.parse(tag[1]);
    const action=obj.action??'select';
    const only=keys=>Object.keys(obj).every(k=>keys.includes(k));
    if(['undo','close','more'].includes(action))return only(['action'])?{action}:null;
    if(action==='pick')return only(['action','index'])&&validIndex(obj.index)?obj:null;
    if(action==='list')return only(['action','kind','query'])&&kinds.includes(obj.kind)&&
      (obj.query===undefined||obj.query===''||validText(obj.query))?obj:null;
    if(!['select','review'].includes(action)||!only(['action','mode','random',...kinds]))return null;
    if(obj.mode!==undefined&&!['oral','mix'].includes(obj.mode))return null;
    if(obj.random!==undefined&&typeof obj.random!=='boolean')return null;
    const names={};
    for(const key of kinds){
      if(!Object.hasOwn(obj,key))continue;
      const ref=obj[key]?.from;
      if(ref!==undefined){
        if(Object.keys(obj[key]).length!==1||!((key==='voice'&&ref==='human')||(key==='human'&&ref==='voice')))return null;
      }else if(!validRule(obj[key]))return null;
      names[key]=obj[key];
    }
    if((obj.mode==='mix'||names.mixTemplate)&&(obj.mode==='oral'||names.human||names.videoTemplate))return null;
    if(action==='select'&&!Object.keys(names).length&&!obj.random)return null;
    return {action,names,mode:obj.mode,random:obj.random===true};
  }catch{return null;}
}
