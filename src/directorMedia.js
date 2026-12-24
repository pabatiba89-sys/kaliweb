import {productionPlan} from './directorLab.js';
import {composeMusicStyle} from './musicStyles.js';
import {imageRequest} from './directorImages.js';

export function mediaRequest(mode,script,song,source){
  let prompt=script.trim();
  if(mode==='image')return ['/api/image-generation/create',imageRequest(source,prompt)];
  if(mode!=='music'||!prompt)throw Error('请提供音乐制作稿');
  const path='/api/music/generate';
  if(song==='prompt'){
    if(prompt.length>500)throw Error('请将歌曲描述缩短到500字以内');
    return [path,{prompt,customMode:false}];
  }
  const instrumental=song==='instrumental';
  const parts=!instrumental&&prompt.match(/^(?:歌名|标题)[:：]([^\n]+)\n(?:曲风提示词|音乐提示词|曲风)[:：]([^\n]+)\n歌词[:：]\s*([\s\S]+)$/);
  if(parts)prompt=parts[3].trim();
  const style=composeMusicStyle({customStyle:instrumental?prompt:parts?parts[2]:''},song);
  if(Array.from(style).length>1000)throw Error('请将曲风描述缩短到1000字以内');
  const title=(parts?parts[1].trim():prompt.split('\n').find(x=>x.trim()&&!/^\[.*\]$/.test(x.trim()))||prompt).slice(0,30);
  return [path,{prompt,title,style,customMode:true,instrumental,
    styleWeight:0.65,weirdnessConstraint:0.65,audioWeight:0.65}];
}

export function mediaDetail(mode,id){
  const key=encodeURIComponent(id);
  return mode==='image'?['/api/image-generation/images/'+key,{timeoutMs:10000}]:
    ['/api/music/tasks/'+key,{params:{refresh:1},timeoutMs:12000}];
}

export function directMedia(flow,text){
  if(flow)return ['music','image'].includes(flow)?flow:'';
  if(/视频|混剪|口播|音乐\s*MV/i.test(text))return '';
  if(/生成图片|画一张|做一张|生成一张|制作图片|帮我画|制作海报|生成海报/.test(text))return 'image';
  if(/制作音乐|生成音乐|写一首|生成一首|做一首|作曲|生成歌曲|做首歌/.test(text))return 'music';
  return '';
}

export function confirmMedia(text,mode){
  const action=text.replace(/\s/g,'').replace(/^(?:请|帮我|直接|开始|立即|确认|就用这版|按这个|就这样)+/,'').replace(/[吧。！!]+$/,'');
  const match=action.match(/^(?:制作|生成|做成|做|出图)(图片|海报|音乐|歌曲)?$/);
  if(!match)return false;
  if(action.startsWith('出图'))return mode==='image';
  return !match[1]||mode===(/图片|海报/.test(match[1])?'image':'music');
}

export function mediaStatus(text){
  return /^(?:好的|好|收到|没问题|可以)?[，,。！!\s]*(?:我)?(?:正在|已开始|已经开始|已提交|已为你提交|已经提交)[^。\n]{0,50}(?:生成|制作|任务|海报|图片|音乐|歌曲)[^。\n]{0,30}[。！!]?\s*$/.test(text.trim());
}

export function lastMedia(rows,flow){
  let i=rows.length-1;
  while(i>=2&&rows[i].role==='assistant'&&!rows[i].incomplete&&
    (mediaStatus(rows[i].content.split('<资产选择>')[0])||rows[i].content.includes('<资产选择>'))&&
    ['image','music'].some(mode=>confirmMedia(rows[i-1].content,mode)))i-=2;
  const row=rows[i];
  if(row?.role!=='assistant'||row.incomplete)return;
  const question=rows[i-1]?.content||'';
  const draft=productionPlan(row.content,question);
  const mode=draft.media?draft.suggested:directMedia(flow,question);
  if(!mode||!draft.display||mediaStatus(draft.display)||/[？?]$/.test(draft.display)||(!draft.media&&row.content.includes('<资产选择>')))return;
  if(!draft.media&&draft.script&&draft.suggested!==mode)return;
  return {mode,script:draft.script||draft.display,index:i};
}
