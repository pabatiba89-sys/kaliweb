import {modelSelection} from './directorSelection.js';
import {labels} from './directorAssets.js';
import {flowSteps,flows} from './directorFlows.js';
import {productionPlan} from './directorLab.js';

export function currentPlan(rows){
  let index=rows.length-1;
  while(index>=2&&rows[index].role==='assistant'&&!rows[index].incomplete&&
    !rows[index].content.includes('<制作稿')&&modelSelection(rows[index].content))index-=2;
  const last=rows[index];
  if(last?.role!=='assistant'||last.incomplete)return;
  const plan=productionPlan(last.content,rows[index-1]?.content);
  if(plan.script)return plan;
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
