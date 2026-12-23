export const labels={human:'数字人',voice:'声音',videoTemplate:'口播模板',mixTemplate:'混剪模板',music:'音乐',material:'空镜素材'};
const patterns=[
  ['human',/数字人|虚拟人|形象库/],['voice',/声音|声线|音色|配音库/],
  ['mixTemplate',/混剪模板|混剪剪辑模板/],['videoTemplate',/剪辑模板|口播模板|包装模板|视频模板|模板库/],
  ['music',/音乐|歌曲|配乐|BGM/i],['material',/空镜|素材库|视频素材|素材列表/]
];
export function localAssetIntent(text,active){
  const s=text.trim().replace(/[。！？?!]+$/,'');
  const pick=active&&s.match(/^(?:就|请|帮我)?(?:选中?|用|换成|选择)?第?(\d{1,3}|[一二三四五六七八九十])(?:个|条|首|项)?$/);
  if(pick)return {index:Number(pick[1])||'零一二三四五六七八九十'.indexOf(pick[1])};
  if(active&&/^(?:关闭|收起|退出)(?:资产库|列表)?$/.test(s))return {close:true};
  if(active&&/^(?:下一页|加载更多|换一批)$/.test(s))return {more:true};
  if(!s||s.length>90||/写|创作|脚本|文案|生成|制作|剪一|做一|拍一|设计|怎么|什么|介绍|为什么|什么是|推荐|分析|描述|提示词|分镜|搭配|秒|分钟|改成|不要|配上|歌词|[\n；;]/.test(s))return null;
  const kinds=patterns.filter(([,re])=>re.test(s)).map(([key])=>key);
  if(!kinds.length)return /^(?:打开|查看|调取)?(?:我的)?资产库$/.test(s)?{kinds:Object.keys(labels)}:null;
  const command=/^(?:请|麻烦|帮我|给我|我想|我要|让我|先|能否|可以|能不能|把|一下)*(?:调取|调用|调出|调一下|打开|查看|看看|看下|看一下|展示|显示|列出|列一下|找|搜索|查询|加载|选择|切换|换个|换一个|选|有哪些|获取)/.test(s);
  const rest=patterns.reduce((v,[,re])=>v.replace(re,''),s).replace(/我的|我有|个人|所有|全部|团队|已有|资产|列表|库|都|有哪[些个]|还有|和|与|以及|多少|个|呢|吗|[、，,\s]/g,'');
  if(!command&&rest)return null;
  const keyword=s.match(/[“「"]([^”」"]+)[”」"]/)?.[1]||s.match(/(?:搜索|查找|找一下|找)(?:我的)?(.+?)的?(?:空镜|视频素材|数字人|声音|音乐)/)?.[1]||'';
  return {kinds:[...new Set(kinds)],keyword};
}
export function assetKey(item){return String(item.audioId||item.id||item.audioUrl||item.url);}
export function chooseAsset(current,kind,item){
  if(kind==='material'){
    const rows=current.material||[];
    return {...current,material:rows.some(x=>assetKey(x)===assetKey(item))?rows.filter(x=>assetKey(x)!==assetKey(item)):[...rows,item]};
  }
  return {...current,[kind]:current[kind]&&assetKey(current[kind])===assetKey(item)?null:item};
}
export function applyAssets(state,assets,mode){
  const human=['oral','professional'].includes(mode);
  const template=['mix','materialPackage'].includes(mode)?assets.mixTemplate:assets.videoTemplate;
  if(human&&assets.human){
    state.selected.human=assets.human;
    if(assets.human.cover)state.cover={url:assets.human.cover,previewUrl:assets.human.cover,title:assets.human.title,origin:'human',humanId:assets.human.id};
  }
  if(template)state.selected.videoTemplate=template;
  if(assets.voice)state.selected.voice=assets.voice;
  if(assets.music){state.selected.music=assets.music;state.optionalMedia.useBackgroundMusic=true;}
  return state;
}

export function readyMode(assets){
  if(!assets.voice)return null;
  if(assets.human&&assets.videoTemplate)return 'oral';
  if(assets.mixTemplate)return 'mix';
  return null;
}
