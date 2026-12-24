export const imageTypes=['image/jpeg','image/png','image/webp'];
export function imageUrl(value){
  try{
    const url=new URL(value);
    if(url.protocol==='https:'&&!url.username&&!url.password)return url.href;
  }catch{}
  return '';
}

export function uploadedImage(data){
  if(typeof data==='string')return imageUrl(data);
  if(!data||typeof data!=='object')return '';
  if(Array.isArray(data))return data.map(uploadedImage).find(Boolean)||'';
  for(const key of ['url','filepath','file_path','full_path','fileUrl','file_url','oss_url','data','file','result']){
    const url=uploadedImage(data[key]);
    if(url)return url;
  }
  return '';
}

export function chatContent(text,images){
  if(!images.length)return text;
  return [...images.map(value=>{
    const url=imageUrl(value);
    if(!url)throw Object.assign(new Error('图片地址无效，请重新上传'),{code:400});
    return {type:'image_url',image_url:{url}};
  }),{type:'text',text}];
}

export function historyMessage(row){
  if(row.role!=='user'||!Array.isArray(row.content))return row;
  const images=row.content.filter(x=>x?.type==='image_url').map(x=>imageUrl(x.image_url?.url)).filter(Boolean);
  const content=row.content.filter(x=>x?.type==='text'&&typeof x.text==='string').map(x=>x.text).join('\n');
  return {...row,content,images};
}

export function latestPhotos(rows){
  for(let i=rows.length-1;i>=0;i--){
    const row=rows[i];
    if(row.role==='user'&&Array.isArray(row.images)&&row.images.length)
      return row.images.map(imageUrl).filter(Boolean);
  }
  return [];
}

export function imageRequest(source,prompt){
  const url=imageUrl(source);
  if(!url||!prompt.trim())throw new Error('请先提供照片和图片描述');
  return {sourceImageUrl:url,source_image_url:url,imageUrl:url,image_url:url,
    prompt:prompt.trim(),sceneMode:'template',scene_mode:'template',scene:'custom'};
}

