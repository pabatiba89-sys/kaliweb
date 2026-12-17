import { buildMusicVideoPayload, getFirstMusicResult } from './music.js';

export function lifeNotes(project) {
  return [project.experience, project.answer?.trim() && project.questions?.at(-1), project.answer]
    .map(value => value?.trim()).filter(Boolean).join('\n\n');
}

export function songBody(draft) {
  const title = draft.title?.trim(), style = draft.style?.trim(), prompt = draft.lyrics?.trim();
  if (!title || !style || !prompt) throw new Error('请填好歌名、曲风和歌词。');
  if (Array.from(title).length > 80 || Array.from(prompt).length > 5000) throw new Error('歌名最多 80 字，歌词最多 5000 字。');
  if (Array.from(style).length > 1000) throw new Error('曲风说明请控制在 1000 字以内。');
  return { title, style, prompt, customMode:true, instrumental:false,
    ...(draft.voiceId ? { voiceId:draft.voiceId } : {}),
    styleWeight:0.65, weirdnessConstraint:0.65, audioWeight:0.65 };
}

export function tracksOf(music) {
  return (music.tracks?.length ? music.tracks : [music]).filter(t => t.audioUrl).map(t => {
    const audioId = t.audioId || t.raw?.audio_id || t.raw?.audioId || t.raw?.music_id || t.raw?.musicId || t.raw?.id;
    const source = {...music.raw, ...t.raw};
    return { key:JSON.stringify([music.taskId, audioId || t.id]), title:t.title || music.title,
      taskId: music.taskId, audioId, lyrics:t.raw?.lyrics || music.raw?.request?.prompt || music.raw?.lyrics || music.prompt, url:t.audioUrl, cover:t.imageUrl || music.imageUrl,
      source: {domainName:source.domainName || source.domain_name, callBackUrl:source.callBackUrl || source.callbackUrl || source.call_back_url} };
  });
}

export function lifeService({apiFetch, getMusicList, normalizeMusicItem, normalizeMusicVideo, getMusicVoiceList, normalizeMusicVoice, requestGeneratedCopy}) {
  async function request(path, body, params) {
    const result = await apiFetch('/api/music/' + path, body ? {method:'POST', body, timeoutMs:30000} : {params, timeoutMs:15000});
    if (!result.ok) throw new Error(result.message || '音乐服务暂时不可用。');
    return result;
  }
  return {
    async write(notes, style) {
      const result = await requestGeneratedCopy({agent:{purpose:'ai-video-instruction-set'}, messages:[], signal:AbortSignal.timeout(180000),
        prompt:'根据用户真实经历写一首中文歌，用具体细节串起主歌和易记的副歌，保留原意，不杜撰关键事件。仅返回 JSON 对象，title 为歌名，lyrics 为分行的完整歌词字符串。\n'+JSON.stringify({notes,style})});
      let draft;
      try { draft = JSON.parse(result.text.replace(/^\s*```(?:json)?\s*|\s*```\s*$/gi,'')); } catch {}
      if (typeof draft?.title !== 'string' || typeof draft?.lyrics !== 'string' || !draft.lyrics.trim()) throw new Error('歌词格式有误，原稿已保留。');
      return {title:draft.title, lyrics:draft.lyrics};
    },
    async voices() {
      return getMusicVoiceList(await request('voice/list',null,{page:1,page_size:50,status:'succeeded'}))
        .map(normalizeMusicVoice).filter(v => v.voiceId && v.status.key === 'success');
    },
    async library(page) {
      return getMusicList(await request('generated',null,{page,page_size:20})).map(normalizeMusicItem);
    },
    async create(body) {
      const data = getFirstMusicResult(await request('generate',body));
      return data.task_id || data.taskId || data.related?.task_id || data.related?.taskId;
    },
    async song(id) {
      const data = getFirstMusicResult(await request('tasks/'+encodeURIComponent(id),null,{refresh:1}));
      return normalizeMusicItem({...data,task_id:id});
    },
    async video(track,title,author) {
      const data = getFirstMusicResult(await request('video/generate',buildMusicVideoPayload({...track,title,author})));
      return data.task_id || data.taskId;
    },
    async lookup(track,id) {
      if (id) return normalizeMusicVideo(getFirstMusicResult(await request('video/tasks/'+encodeURIComponent(id), null, {refresh:1})));
      const result = await request('video/by-music/'+encodeURIComponent(track.audioId),null,
        {refresh:1,taskId:track.taskId,sourceTaskId:track.taskId});
      return normalizeMusicVideo(getFirstMusicResult(result));
    },
  };
}
