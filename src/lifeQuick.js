import { AI_VIDEO_DEFAULT_MODEL_KEY, buildAIVideoPayload } from './aiVideo.js';
import { tracksOf } from './lifeMusicService.js';

export function quickPayload({photo, text, mode}) {
  if (!photo || !text?.trim()) throw new Error('请上传一张照片，再写一段话。');
  if (mode === 'story') return buildAIVideoPayload({
    model: AI_VIDEO_DEFAULT_MODEL_KEY, mode:'first-last-frame', firstFrameUrl:photo,
    prompt:'以照片为首帧，保持照片中人物与环境的特征。用自然动作、现场声和简短中文旁白表现下面这段回忆中最重要的一个瞬间，不添加文字。\n'+text.trim(),
    duration:10, resolution:'720p', aspectRatio:'9:16', generateAudio:true,
  });
  return {customMode:false, instrumental:false, image_urls:[photo],
    prompt:'参考照片的情绪和以下经历，创作一首有主歌与副歌的中文歌曲，保留真实细节。\n'+text.trim()};
}

export async function quickResult(job, service, videoTask) {
  if (job.stage === 'story') {
    const item = await videoTask(job.id);
    if (item.videoUrl) return {...job,stage:'ready',url:item.videoUrl};
    if (item.status.key === 'failed') return {...job,stage:'failed',message:item.error || '短片制作失败'};
  }
  if (job.stage === 'music') {
    const item = await service.song(job.id);
    if (item.status.key === 'failed') return {...job,stage:'failed',message:item.failReason || '歌曲制作失败'};
    if (item.status.key === 'success') {
      const track = tracksOf(item).find(t=>job.mode==='music' || (t.audioId && t.taskId));
      if (!track) return {...job,stage:'failed',message:'未获取到可用音轨，请到 AI 音乐核对。'};
      return {...job,track,stage:job.mode==='music'?'ready':'next',url:track.url};
    }
  }
  if (job.stage === 'mv') {
    const item = await service.lookup(job.track,job.id);
    if (item?.videoUrl) return {...job,stage:'ready',url:item.videoUrl};
    if (item?.status.key === 'failed') return {...job,stage:'failed',message:item.failReason || 'MV 制作失败'};
  }
  return job;
}
