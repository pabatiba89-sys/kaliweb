export const flows={
  music:{name:'音乐',hint:'写下想要的曲风和情绪，或粘贴歌词',goal:'歌曲创作',steps:[]},
  image:{name:'AI 图片',hint:'描述人物的场景、服装和光线，制作时上传参考照',goal:'人物图片提示词',steps:[]},
  ai:{name:'AI 视频',hint:'描述主体、动作和镜头，或用图片作为首帧',goal:'视频画面提示词',steps:[]},
  oral:{name:'数字人混剪',hint:'说说主题，或贴入数字人要说的话',goal:'数字人出镜的混剪视频，建议匹配空镜，制作稿只放口播正文',steps:['human','voice','videoTemplate','material','music']},
  mix:{name:'纯素材混剪',hint:'使用素材配旁白，不出镜。粘贴旁白或说说主题',goal:'纯素材混剪旁白稿，不使用数字人',steps:['material','voice','mixTemplate','music']}
};
export function buildSettings(key,saved={}){
  const base=flows[key].steps;
  const order=Array.isArray(saved?.order)?saved.order:[];
  return {order:[...new Set([...order,...base])].filter(x=>base.includes(x)),
    direct:saved?.direct===true, music:key==='oral'?'auto':['auto','pick','off'].includes(saved?.music)?saved.music:'auto',
    material:key==='mix'||saved?.material===true, cover:key==='oral'||saved?.cover===true,
    song:['lyrics','instrumental','prompt'].includes(saved?.song)?saved.song:'lyrics',
    frame:saved?.frame===true, ratio:['9:16','16:9','1:1'].includes(saved?.ratio)?saved.ratio:'9:16',
    instruction:typeof saved?.instruction==='string'?saved.instruction.slice(0,500):''};
}
export function flowSteps(config){
  return config.order.filter(k=>k==='music'?config.music==='pick':k==='material'?config.material:true);
}
export function missingSteps(config,assets){
  return flowSteps(config).filter(k=>k==='material'?!assets.material?.length:!assets[k]?.id);
}
export function flowInstruction(key,cfg){
  if(!key)return '';
  const goal=key==='music'&&cfg.song!=='lyrics'?(cfg.song==='instrumental'?'纯音乐曲风描述，不写歌词':'歌曲创作描述，不写完整歌词'):flows[key].goal;
  return '当前流程：'+goal+'。制作稿类型用 '+(key==='ai'&&cfg.frame?'frame':key)+'。'+cfg.instruction;
}
