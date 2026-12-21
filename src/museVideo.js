export const MUSE = 'muse/video-2-0';
export const museModel = {key:MUSE,name:'Muse Video 2.0',modes:['text-to-video','image-to-video','reference-to-video','extend'],duration:{min:4,max:30},resolutions:['720p']};
const media = [['images','Image',20],['videos','Video',5],['audios','Audio',5]];
export function musePayload(form,refs={}) {
  const input={model:MUSE,mode:form.mode,duration:Number(form.duration),ratio:form.aspectRatio,prompt:form.prompt.trim()};
  if(form.mode==='extend') input.previous_video=refs.videos?.[0]?.url;
  for(const [key,type] of media){
    const urls=form.mode==='reference-to-video'?(refs[key]||[]).map(x=>x.url)
      :form.mode==='image-to-video' && key==='images' && form.firstFrameUrl?[form.firstFrameUrl]:[];
    if(!urls.length)continue;
    input['reference_'+key]=urls;
    const missing=urls.map((_,i)=>'@'+type+(i+1)).filter(tag=>!new RegExp(tag+'(?![0-9])').test(input.prompt));
    if(missing.length && input.prompt)input.prompt+=(form.mode==='image-to-video'?'\nUse as first frame: ':'\n参考素材：')+missing.join(' ');
  }
  return input;
}
export function museError(p,refs) {
  if(!p.prompt || Array.from(p.prompt).length>32000)return '请输入 1 至 32000 字的提示词。';
  if(!Number.isInteger(p.duration)||p.duration<4||p.duration>30)return '时长请选择 4 至 30 秒。';
  if(p.mode==='extend' && (refs.videos.length!==1 || !p.previous_video))return '续写需要一段视频。';
  if(p.mode==='image-to-video'&&!p.reference_images?.length)return '请上传首帧图片。';
  if(p.mode==='reference-to-video'&&!media.some(([key])=>p['reference_'+key]?.length))return '至少添加一份参考素材。';
  for(const [key,type,max] of media){
    const urls=p['reference_'+key]||[];
    if(urls.length>max)return '最多支持 20 张图片、5 段视频和 5 段音频。';
    if(urls.some(url=>!/^https?:\/\//i.test(url)))return '请提供可公开下载的素材地址。';
    for(const match of p.prompt.matchAll(new RegExp('@('+type+')(\\d+)','gi'))){
      if(match[1]!==type || !/^[1-9]/.test(match[2]) || +match[2]>urls.length)return '请检查素材编号和大小写：'+match[0];
    }
  }
  return '';
}
