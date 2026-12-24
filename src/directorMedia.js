import {composeMusicStyle} from './musicStyles.js';
import {imageRequest} from './directorImages.js';

export function mediaRequest(mode,script,song,source){
  const prompt=script.trim();
  if(mode==='image')return ['/api/image-generation/create',imageRequest(source,prompt)];
  if(mode!=='music'||!prompt)throw Error('请提供音乐制作稿');
  const path='/api/music/generate';
  if(song==='prompt'){
    if(prompt.length>500)throw Error('请将歌曲描述缩短到500字以内');
    return [path,{prompt,customMode:false}];
  }
  const instrumental=song==='instrumental';
  const style=composeMusicStyle({customStyle:instrumental?prompt:''},song);
  if(Array.from(style).length>1000)throw Error('请将曲风描述缩短到1000字以内');
  const title=(prompt.split('\n').find(x=>x.trim()&&!/^\[.*\]$/.test(x.trim()))||prompt).slice(0,30);
  return [path,{prompt,title,style,customMode:true,instrumental,
    styleWeight:0.65,weirdnessConstraint:0.65,audioWeight:0.65}];
}

export function mediaDetail(mode,id){
  const key=encodeURIComponent(id);
  return mode==='image'?['/api/image-generation/images/'+key,{timeoutMs:10000}]:
    ['/api/music/tasks/'+key,{params:{refresh:1},timeoutMs:12000}];
}
