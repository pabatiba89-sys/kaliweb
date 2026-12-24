import {imageUrl} from './directorImages.js';

const path='/api/image-generation/images';
const first=(...xs)=>xs.find(x=>typeof x==='string'&&x.trim()||typeof x==='number'&&x>0);
const id=(...xs)=>String(first(...xs)??'').trim();
function list(data,depth=0){
  if(!data||depth>5)return [];
  if(Array.isArray(data))return data;
  for(const key of ['images','generatedImages','generated_images','list','items','records','results','rows','data','result','payload']){
    const items=list(data[key],depth+1);
    if(items.length)return items;
  }
  return [];
}
function parse(row,source){
  const nested=row.generatedImage||row.generated_image||row.image;
  const item={...row,...(typeof nested==='object'?nested:{}),...(typeof row.result==='object'&&!Array.isArray(row.result)?row.result:{})};
  const recordId=id(item.generatedImageId,item.generated_image_id,item.imageGenerationId,item.image_generation_id,item.imageId,item.image_id,item.id,item._id);
  const taskId=id(item.task_id,item.taskId,item.task?.id,row.task_id,row.taskId);
  const status=String(first(item.task_status,item.taskStatus,item.status,item.statusText,item.status_text,item.state)||'');
  const failed=/fail|error|denied|reject|失败|异常/i.test(status)?String(first(item.error_msg,item.failReason,item.failure_reason,item.message)||'图片生成失败'):'';
  const output=first(item.generated_image_url,item.generatedImageUrl,item.output_url,item.outputUrl,item.final_image_url,item.finalImageUrl,item.result_url,item.resultUrl,item.result_urls?.[0]);
  const pending=/pending|queue|processing|running|generating|制作中|等待|生成中|处理中/i.test(status);
  const raw=output||(!pending&&first(item.image_url,item.imageUrl,item.url,item.filepath,item.path,item.image));
  const link=imageUrl(typeof raw==='string'?raw.replace(/^\/\//,'https://').replace(/^\//,'https://yixiuapi.xyaip.fun/'):'');
  const original=source||item.sourceImageUrl||item.source_image_url;
  return {recordId,taskId,failed,url:!failed&&link!==original?link:''};
}

export function imageReceipt(data,source){
  const items=list(data);
  const row=items.length===1?{...data,...items[0]}:data||{};
  return {...parse(row,source),source};
}

function match(job,items){
  const candidates=items.map(row=>parse(row,job.source));
  // Legacy cards stored either identifier as taskId.
  const exact=candidates.filter(x=>job.recordId?x.recordId===String(job.recordId)&&(!job.taskId||!x.taskId||String(job.taskId)===x.taskId):
    job.taskId&&x.taskId===String(job.taskId));
  if(exact.length===1)return exact[0];
  if(!exact.length&&job.recordId&&job.taskId){
    const task=candidates.filter(x=>x.taskId===String(job.taskId));
    if(task.length===1)return task[0];
  }
  if(!exact.length&&!job.recordId&&job.taskId){
    const legacy=candidates.filter(x=>x.recordId===String(job.taskId));
    if(legacy.length===1)return legacy[0];
  }
}

export async function refreshImage(request,job){
  const size=50;
  let found;
  for(let page=1;page<=3;page++){
    const res=await request(path,{params:{page,page_size:size,pageSize:size,limit:size},timeoutMs:10000});
    if(!res.ok){
      if(res.authMissing||res.status===401||res.status===403)throw Error('请检查当前账号的图片访问权限');
      if(!res.status||res.status>=500)throw Error('图片记录暂时无法读取，请稍后刷新');
      break;
    }
    const items=list(res.data);
    found=match(job,items.length?items:res.data?[res.data]:[]);
    if(found||items.length<size)break;
  }
  if(!found){
    const key=job.recordId||job.taskId;
    const detail=await request(path+'/'+encodeURIComponent(key),{timeoutMs:10000});
    if(detail.ok&&detail.data){
      const items=list(detail.data);
      found=match(job,items.length?items:[detail.data]);
    }
  }
  if(!found)throw Error('图片记录中暂未匹配到这次任务，请稍后刷新或打开图片记录');
  return {...job,...found,taskId:found.taskId||job.taskId,recordId:found.recordId||job.recordId};
}
