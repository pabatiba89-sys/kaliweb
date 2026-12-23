export const examples = {
  数字人: '用我的数字人讲白茶，30秒竖屏，中间穿插茶园实拍',
  素材混剪: '把旅行素材混剪成45秒横屏短片，保留环境声',
  音乐MV: '用一首民谣做60秒音乐MV，副歌切到城市夜景',
  图片: '用产品图片做15秒竖屏广告，结尾展示包装',
  AI视频: '做一条20秒AI视频，清晨的雾从茶山上散开'
};

export function demo(message, previous) {
  const type = Object.keys(examples).find(k => message.includes(k)) || previous?.type || '素材混剪';
  const seconds = message.match(/(\d+)\s*秒/)?.[1];
  const ratio = /横屏|16:9/.test(message) ? '16:9' : /竖屏|9:16/.test(message) ? '9:16' : previous?.ratio || '9:16';
  const shots = {
    数字人:['人物出镜提出问题','实拍画面配合口播','人物回到画面收尾'],
    素材混剪:['选最有动作感的片段开场','交替使用全景与细节','保留环境声，自然淡出'],
    音乐MV:['前奏用远景铺垫','副歌随重拍切换夜景','尾奏停留在最后一个画面'],
    图片:['产品全貌缓慢推近','局部细节依次出现','包装定格'],
    AI视频:['远景建立环境','镜头穿过薄雾向前推进','光线落在主体上']
  };
  const project = {brief:previous?.brief || message,type,seconds:Number(seconds)||previous?.seconds||30,ratio,
    shots: previous?.type === type ? [...previous.shots] : shots[type],
    notes:previous ? [...previous.notes,message] : []};
  const edit = message.match(/第([123一二三])个?镜头(.+)/);
  if(edit) project.shots['123一二三'.indexOf(edit[1])%3]=edit[2].replace(/^换成|^改为/,'');
  return {reply:'本地模板示例，可改时长、横竖屏或指定镜头。其他要求仅记录。',project};
}

export function validPlan(data) {
  const p=data?.project;
  return typeof data?.reply==='string' && !!data.reply.trim() && typeof p?.brief==='string' &&
    typeof p.type==='string' && typeof p.ratio==='string' && Number.isFinite(p.seconds) && p.seconds>0 &&
    [p.shots,p.notes].every(a=>Array.isArray(a)&&a.every(s=>typeof s==='string')) && p.shots.length>0;
}
