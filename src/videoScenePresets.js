import { MUSE } from './museVideo.js';
export const scenes = [
  ['V1001','爆款视频复刻','videos','参考视频1的景别变化、节奏和转场，重新设计主体与背景，保持动作连贯，不复制字幕、水印或标识。'],
  ['P1002','人物替换参考','images videos','以图片1的人物为主角，参考视频1的动作节奏、构图与镜头轨迹。保持人物外观和服装一致，面部自然。'],
  ['A1003','人像对口型','images audios','以图片1为人物参考，人物正对镜头，按音频1的发音、停顿和情绪同步嘴部动作，保持自然眨眼和轻微呼吸，固定近景。'],
  ['T1004','旅行卡点','', '从雪山清晨的一缕阳光开始，切到穿过林间的火车，最后航拍湖面。按鼓点切换三个景别，暖色胶片质感。'],
  ['I1005','产品开箱','frame','以首帧产品为主角，保留材质、颜色和形状。镜头从局部微距缓慢拉远，柔光扫过轮廓，最后定格完整产品。'],
  ['T1006','电影感转场','','雨夜霓虹倒映在水洼里，一只鞋踏过，水花遮挡镜头，转到晴天海边同一双鞋落在浅浪中。']
].map(([code,title,slots,prompt])=>({code,title,slots:slots?slots.split(' '):[],prompt}));

export function sceneDraft(scene, files, model, reference) {
  const references = {images:[],videos:[],audios:[]};
  for(const key of scene.slots){
    const file=files[key];
    if(!file?.url) throw new Error('请先补齐模板素材');
    if(key==='videos' && !(file.duration>0)) throw new Error('请使用可读取时长的视频');
    if(key!=='frame') references[key]=[reference(file.url,key.slice(0,-1),{name:file.name,duration:file.duration})];
  }
  const mode=scene.slots.includes('frame')?(model.key===MUSE?'image-to-video':'first-last-frame'):scene.slots.length?'reference-to-video':'text-to-video';
  return {references,form:{model:model.key,mode,prompt:model.key===MUSE?scene.prompt.replaceAll("视频1","@Video1").replaceAll("图片1","@Image1").replaceAll("音频1","@Audio1"):scene.prompt,firstFrameUrl:files.frame?.url || '',lastFrameUrl:'',
    aspectRatio:'9:16',resolution:'720p',duration:Math.min(15,Math.max(4,Math.round(files.videos?.duration || files.audios?.duration || 8))),
    generateAudio:true,seed:'',characterIds:'',audioIds:''}};
}
