export const flows={
  dialogue:{name:'双人对话',hint:'描述两个人物、场景和讨论的话题',goal:'双人对话。分别标明两人的外观、站位和台词，每个镜头明确谁说话、谁倾听，保持人物和声音一致，避免抢话。',steps:[]},
  solo:{name:'单人口播',hint:'描述出镜人和主题，或粘贴口播原稿',goal:'单人口播。仅一人直视镜头，保持同一场景、人物与音色，标明口播台词和自然停顿，不穿插空镜。',steps:[]},
  music:{name:'音乐',hint:'写下想要的曲风和情绪，或粘贴歌词',goal:'歌曲创作',steps:[]},
  image:{name:'AI 图片',hint:'描述人物的场景、服装和光线，可一并上传参考照',goal:'人物图片提示词',steps:[]},
  ai:{name:'AI 视频',hint:'描述主体、动作和镜头，或用图片作为首帧',goal:'视频画面提示词',steps:[]},
  oral:{name:'数字人混剪',hint:'说说主题，或贴入数字人要说的话',goal:'数字人出镜的混剪视频，建议匹配空镜，在制作稿标签前单独列出标题和三个相关话题，标签内只放口播正文',steps:['human','voice','videoTemplate','material','music']},
  mix:{name:'纯素材混剪',hint:'使用素材配旁白，不出镜。粘贴旁白或说说主题',goal:'纯素材混剪旁白稿，不使用数字人',steps:['material','voice','mixTemplate','music']}
};
export function buildSettings(key,saved={}){
  const base=flows[key].steps;
  const order=Array.isArray(saved?.order)?saved.order:[];
  return {order:[...new Set([...order,...base])].filter(x=>base.includes(x)),
    direct:!['music','image','solo','dialogue'].includes(key)&&saved?.direct===true, music:key==='oral'?'auto':['auto','pick','off'].includes(saved?.music)?saved.music:'auto',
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
  if(key==='dialogue'||key==='solo')return '本轮为 AI 视频提示词创作。'+flows[key].goal+'根据用户需求生成完整可拍摄的场景和镜头提示词，有原稿时保留原话。输出 <制作稿 类型="ai">完整视频提示词</制作稿>，不调用混剪资产。'+cfg.instruction;
  if(key==='image'||key==='music'){
    const task=key==='image'?'结合本次上传的参考照、对话素材和需求，写出可执行的完整图片提示词，描述人物、构图、光线、背景、文字与需要保留的特征。没有照片时不要虚构长相。':
      cfg.song==='lyrics'?'结合用户素材、歌词和要求，按三部分输出：第一行“歌名：…”，第二行“曲风提示词：…”包含配器、演唱和节奏，之后“歌词：”换行接完整歌词。已有歌词按用户要求保留。':
      cfg.song==='instrumental'?'根据用户素材写纯音乐提示词，包含配器、情绪、节奏，不写歌词。':'根据用户素材写500字以内的歌曲创作提示词，不写完整歌词。';
    return '当前流程只生成供用户确认的创作稿。'+(key==='music'?'将本轮【音乐设置】里的曲风、情绪、速度、主奏乐器落实到提示词，优先于示例中冲突的风格。未指定的从用户需求推断，纯音乐不要人声。不要将设置行写进歌词。':'')+task+'修改时给完整新版。只输出 <制作稿 类型="'+key+'">正文</制作稿>，不要调用视频资产，不要声称正在制作或已经完成。'+cfg.instruction;
  }
  const goal=flows[key].goal;
  return '当前流程：'+goal+'。制作稿类型用 '+(key==='ai'&&cfg.frame?'frame':key)+'。'+cfg.instruction;
}
