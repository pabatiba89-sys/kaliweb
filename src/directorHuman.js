import {score} from './directorAgent.js';

export function humanDefaults(resources,script,rng=Math.random){
  const packaging=resources.videoTemplate.find(x=>x.id&&x.aspectRatio==='9:16')||resources.videoTemplate.find(x=>x.id);
  const covers=resources.coverTemplate.filter(x=>x.id);
  const music=resources.music.filter(x=>x.audioUrl?.trim());
  const footage=resources.material.map(x=>({...x,
    duration:Number(x.duration||x.raw?.duration||x.raw?.duration_seconds||x.raw?.durationTime||x.raw?.duration_time),
    tags:Array.isArray(x.tags)?x.tags:Array.isArray(x.raw?.tags)?x.raw.tags:[]
  })).filter(x=>x.type==='video'&&x.url&&Number(x.duration)>0&&Number(x.duration)<=60)
    .map(item=>({item,weight:score({title:item.title,tags:item.tags},script)})).filter(x=>x.weight>0)
    .sort((a,b)=>b.weight-a.weight).slice(0,3).map(x=>x.item);
  return {
    videoTemplate:packaging,
    coverTemplate:covers.find(x=>packaging?.aspectRatio&&x.aspectRatio===packaging.aspectRatio)||covers[0],
    music:music[Math.floor(rng()*music.length)],
    footage
  };
}

export function fillHumanDefaults(selected,defaults){
  const result={...selected};
  for(const k of ['videoTemplate','coverTemplate','music']){
    if(!result[k]?.[k==='music'?'audioUrl':'id']&&defaults[k])result[k]=defaults[k];
  }
  return result;
}

export function humanRequirements(selected,cover,materials){
  if(!selected.human?.id)return '请选择数字人形象';
  if(!selected.voice?.id)return '请选择声音';
  if(!selected.videoTemplate?.id)return '请选择视频包装模板';
  if(!selected.coverTemplate?.id)return '请选择视频封面模板';
  if(!cover?.url&&!cover?.file)return '请上传封面图片';
  if(!materials.some(x=>x.url||x.file))return '请添加至少一段混剪素材';
  if(!selected.music?.audioUrl?.trim())return '缺少可用配乐，请先添加音乐';
  return '';
}
