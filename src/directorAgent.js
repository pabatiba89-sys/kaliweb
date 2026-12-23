import {selectionIntent,modelSelection,needsInterpretation} from './directorSelection.js';
import {labels,localAssetIntent} from './directorAssets.js';
import {flowSteps,flows} from './directorFlows.js';
import {productionPlan} from './directorLab.js';

export function detectFlow(s){
  if(/^(?:请问|为什么|什么是|如何|怎么)|有什么区别|分析一下/.test(s))return '';
  if(/纯素材|混剪|不出镜|不要数字人/.test(s))return 'mix';
  if(/数字人|口播/.test(s))return 'oral';
  if(/图生视频|文生视频|AI\s*视频|电影短片/i.test(s))return 'ai';
  if(/画一|生成.{0,12}(?:图片|海报)|AI\s*图片/i.test(s))return 'image';
  if(/歌词|写.{0,5}首歌|生成音乐|作曲|音乐MV/i.test(s))return 'music';
  if(/带货视频|产品介绍视频|卖货视频/.test(s))return 'oral';
  return '';
}

export function currentPlan(rows){
  let index=rows.length-1;
  while(index>=2&&rows[index].role==='assistant'&&!rows[index].incomplete&&
    !rows[index].content.includes('<制作稿')&&modelSelection(rows[index].content,rows[index-1].content))index-=2;
  const last=rows[index];
  if(last?.role!=='assistant'||last.incomplete)return;
  const plan=productionPlan(last.content,rows[index-1]?.content);
  if(plan.script)return plan;
}

export function command(text,picker){
  const s=text.trim().replace(/[。！!]+$/,'');
  if(/^(就|那|好，)?(直接做|开始制作|确认制作|开始生成视频|就用这版制作|直接生成视频)(吧|了)?$/.test(s))return {make:true};
  if(/^(就)?(用|换回|恢复)(刚才|之前|上次)(的)?(那个|这个|那一个)?$/.test(s))return {undo:true};
  const voice=s.match(/^(?:请|帮我|给我)*(?:换|换成|选|用|找)(?:一?个)?([男女])声$/);
  if(voice)return {kinds:['voice'],keyword:voice[1]};
  if(/^(?:请|帮我)?(?:用|使用|选)(?:我自己的|我的|自己的)数字人$/.test(s))return {kinds:['human']};
  const selection=selectionIntent(s);
  if(selection)return {selection};
  if(needsInterpretation(s)&&/随机|随便|负责|出镜|安排|声线/.test(s))return null;
  return localAssetIntent(s,picker);
}

function has(picks,key){
  return key==='material'?!!picks.material?.length:!!picks[key];
}

// Compare titles/tags locally. No asset URLs, IDs or file names enter the prompt.
export function score(item,query){
  const name=[item.title,item.meta,...(item.tags||[])].join(' ').toLowerCase();
  const tokens=new Set(Array.from(name.matchAll(/(?=([a-z0-9\u4e00-\u9fff]{2}))/g),m=>m[1]));
  return [...tokens].filter(x=>query.toLowerCase().includes(x)).length;
}

export async function inspectAssets(load,cfg,picks,query,signal){
  const keys=new Set(flowSteps(cfg));
  if(cfg.music==='auto')keys.add('music');
  if(/空镜|茶园|素材|实拍|带货/.test(query))keys.add('material');
  const hints={},summary=[];
  await Promise.all([...keys].map(async key=>{
    const label=labels[key];
    if(has(picks,key)){summary.push(label+'已选');return;}
    try{
      const {items,more}=await load(key,{page:1});
      if(signal?.aborted)return;
      const ranked=items.map(item=>({item,n:score(item,query)})).sort((a,b)=>b.n-a.n);
      const best=ranked[0];
      if(best&&(best.n>0||(!more&&items.length===1&&!['music','material'].includes(key)))){
        hints[key]=key==='material'?[best.item]:best.item;
      }
      summary.push(label+(best?.n?'有名称匹配项':items.length?'有候选':'本页暂无')+'，未选择');
    }catch(e){
      if(Number(e.code)===401)throw e;
      summary.push(label+'查询未完成');
    }
  }));
  return {hints,summary:summary.join('；')};
}

export function direction(mode,summary,query){
  if(!flows[mode])return '';
  const defaults=mode==='oral'&&/带货|卖货/.test(query)?'未指定规格时建议30秒竖屏，先给可用口播稿，不编造产品事实。':'';
  return defaults+(summary?'本轮资产概况（仅首批结果）：'+summary+'。按可用情况安排镜头，缺少匹配素材时建议替代拍法。不要假设看过画面，不要宣称已制作。':'');
}
