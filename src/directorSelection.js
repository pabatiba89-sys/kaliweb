import {assetKey,labels} from './directorAssets.js';
import {flowSteps} from './directorFlows.js';

const types={数字人:'human',形象:'human',声音:'voice',音色:'voice',配音:'voice',口播模板:'videoTemplate',混剪模板:'mixTemplate',模板:'template',音乐:'music',配乐:'music',背景音乐:'music',空镜:'material',素材:'material'};
const field=/^(数字人|形象|声音|音色|配音|口播模板|混剪模板|模板|音乐|配乐|背景音乐|空镜|素材)(?:选择|选用|选|使用|用|换成|设为|指定为|指定|[:：])(.+)$/;
const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/\s+/g,'');

export function selectionIntent(text){
  if(text.length>500)return null;
  const names={},rest=[];
  let random=false,make=false;
  const parts=text.split(/[，,。；;、\n！!]+/).map(x=>x.trim()).filter(Boolean);
  for(const part of parts){
    const s=part.replace(/\s+/g,'').replace(/^(?:请|帮我|给我|麻烦|把)+/,'');
    if(/^(?:如果|有|若有|有多个|多个|重名|同名|匹配多个|有重名)*(?:的话)?(?:就|都)?(?:选择|选|用|取)第[一1]个$/.test(s))continue;
    if(/^(?:其他|其它|其余|剩下|剩余)(?:的)?(?:全部|都|一律)?(?:随机|随便)(?:选择|选|挑|配|匹配)?$/.test(s)){random=true;continue;}
    if(/^(直接做|开始制作|确认制作|直接生成视频)吧?$/.test(s)){make=true;continue;}
    const both=s.match(/^数字人(?:和|跟|与)(?:声音|音色|配音)都?(?:选择|选用|用|选)(.+)$/);
    const m=s.match(field);
    if(!m&&!both){rest.push(part);continue;}
    const value=(both?.[1]||m[2]).replace(/^[:：“「"'【]+|[”」"'】]+$/g,'');
    if(!value||/其他随机|其余随机|第一个|声音用|数字人用|声音选|配音用|帮我|随便|负责|出镜/.test(value)||value.length>50||/^(?:什么|哪个|谁|第.{1,3}个|[男女]声)$|[？?]|怎么|写一|生成|做一|讲一|口播稿/.test(value))return null;
    if(both)names.human=names.voice=value;
    else names[types[m[1]]]=value;
  }
  if(!Object.keys(names).length&&(!random||rest.length))return null;
  if(names.human&&names.mixTemplate)return null;
  if(rest.some(s=>!/^(?:请|帮我|给我|我想|我要|制作|做|生成|写|拍|创作|用.*做)/.test(s)))return null;
  return {names,random,make,request:rest.join('，')};
}

async function findAsset(load,key,name,rng){
  const seen=new Set();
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
    const match=available.find(x=>normalize(x.title).includes(normalize(name)));
    if(match)return match;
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
  if(intent.random){
    for(const k of flowSteps(cfg)){
      if(!Object.keys(intent.names).length&&['human','voice'].includes(k)&&current[k])continue;
      rules[k]??='随机';
    }
    if(cfg.music==='auto')rules.music??='随机';
  }
  const next={...current};
  const results=await Promise.all(Object.entries(rules).map(async ([key,name])=>{
    try{
      const item=await findAsset(load,key,name,rng);
      if(item){
        next[key]=key==='material'?[item]:item;
        return {key,ok:true};
      }
      delete next[key];
      return {key,message:labels[key]+(name==='随机'?'暂无可选项':'未匹配到「'+name+'」')};
    }catch(e){
      if(Number(e.code)===401)throw e;
      delete next[key];
      return {key,message:labels[key]+'查询失败'};
    }
  }));
  const issues=results.filter(x=>!x.ok);
  return {next,issues,selected:results.filter(x=>x.ok).map(x=>labels[x.key])};
}

export function needsInterpretation(text){
  return text.length<=500&&/数字人|形象|出镜|声音|配音|音色|声线|旁白|模板|配乐/.test(text)
    &&/用|选|挑|来|换|让|随机|随便|安排|负责|匹配|那个/.test(text)
    && !/^(?:怎么|为什么|如何|查看|列出|搜索|调取|打开)|[?？]/.test(text);
}

export const selectionInstruction='。仅当本轮用户明确指示选用具体名称的资产时，在答复末尾另起一行附加<资产选择>{"human":"用户指定的名称","voice":"用户指定的名称","random":true}</资产选择>。仅允许human数字人、voice声音、template模板、music配乐、material空镜，值须逐字出自本轮用户原文，未指定的键省略。仅明确说其他随机时设置random为true。单纯配置时正文只简短复述条件，不给制作稿；同时要求创作时正常给制作稿再附加选择。不要声称已执行。不确定就提问，不输出标签。';

export function modelSelection(reply,source){
  const tag=reply.match(/<资产选择>([^<>]{2,600})<\/资产选择>\s*$/);
  if(!tag||!needsInterpretation(source))return null;
  try{
    const obj=JSON.parse(tag[1]);
    const names={};
    for(const [key,value] of Object.entries(obj)){
      if(key==='random'){
        if(typeof value!=='boolean'||(value&&!/随机|随便|随意/.test(source)))return null;
        continue;
      }
      if(!['human','voice','template','music','material'].includes(key)||typeof value!=='string'||
        !value.trim()||value.length>50||!source.includes(value))return null;
      names[key]=value;
    }
    return Object.keys(names).length?{names,random:obj.random===true,request:''}:null;
  }catch{return null;}
}
