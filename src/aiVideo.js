import { MUSE, musePayload } from './museVideo.js';
import { normalizePublishTopics } from './publishTopics.js';

const withoutEmptyValues = (payload = {}) => Object.fromEntries(
  Object.entries(payload).filter(([, value]) => value !== undefined && value !== null && value !== ''),
);

const objectOf = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});
const firstValue = (...values) => values.find((value) => value !== undefined && value !== null && value !== '');
const listOf = (value) => {
  if (Array.isArray(value)) return value;
  if (value === undefined || value === null || value === '') return [];
  return [value];
};
const urlOf = (value) => typeof value === 'string' ? value : value?.url || value?.src || '';
const booleanOf = (value, fallback = true) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  return !['0', 'false', 'no', 'off'].includes(String(value).trim().toLowerCase());
};

export const AI_VIDEO_DEFAULT_MODEL_KEY = 'seedance-2-mini';
export const isHappyWanVideoModel = (key) => ['happywan', 'happywan/video', 'happywan-video'].includes(key);
export const isHappyWanVideoOperation = (mode) => mode === 'edit' || mode === 'extend';

export function getHappyWanInputError(payload) {
  const videos = payload.reference_video_urls || [];
  const durations = payload.reference_video_durations || [];
  const images = payload.reference_image_urls || [];
  const audios = payload.reference_audio_urls || [];
  if (payload.prompt?.length > 20000) return '提示词最多 20000 字符。';
  if (isHappyWanVideoOperation(payload.reference_task_type) && videos.length !== 1) return '编辑或续写需要添加一个参考视频。';
  if (!(payload.prompt || payload.first_frame_url || payload.last_frame_url || images.length || videos.length || audios.length)) return '请输入提示词或添加参考素材。';
  if (images.length > 50 || videos.length > 10 || audios.length > 10) return '最多添加 50 张图片、10 个视频和 10 个音频。';
  if (videos.length !== durations.length || durations.some((seconds) => !Number.isFinite(seconds) || seconds < 2 || seconds > 45)) return '每个参考视频都需要填写 2–45 秒的时长。';
  if (durations.reduce((total, seconds) => total + seconds, 0) > 45 + Number.EPSILON * 45) return '参考视频总时长不能超过 45 秒。';
  return '';
}

export function normalizeAIVideoTopics(value) {
  return normalizePublishTopics(value);
}

export function getAIVideoDialogueTitle(prompt, fallback = 'AI 真人视频') {
  const source = String(prompt || '').replace(/\s+/g, ' ').trim();
  if (!source) return fallback;
  const dialoguePatterns = [
    /(?:对白|台词|说|说道|问|问道|回答|答道|回应|低声说|笑着说)\s*[：:,，]?\s*[“「『\"]([^”」』\"]{2,})[”」』\"]?/i,
    /(?:dialogue|line|says?|asks?|replies?|responds?|whispers?)\s*[：:,]?\s*[“「『\"]([^”」』\"]{2,})[”」』\"]?/i,
  ];
  let dialogue = '';
  for (const pattern of dialoguePatterns) {
    const match = source.match(pattern);
    if (match?.[1]) {
      dialogue = match[1].trim();
      break;
    }
  }
  if (!dialogue) return fallback;
  const firstSentence = dialogue.match(/^.*?[。！？!?]/)?.[0]?.trim() || dialogue;
  return firstSentence.slice(0, 80);
}

export function buildAIVideoPublishPayload({ videoId, title, topics, accountId, publishAt, publishNow = false } = {}) {
  return {
    ai_video_id: Number(videoId),
    title: String(title || '').trim(),
    topics: normalizeAIVideoTopics(topics),
    publish_account_id: Number(accountId),
    publish_time: String(publishAt || '').replace('T', ' ').trim(),
    publish_now: Boolean(publishNow),
  };
}

export function buildAIVideoPromptInstruction(prompt, context = {}) {
  const requirement = String(prompt || '').trim();
  const model = String(context.model || context.modelName || '').trim();
  const settings = [
    context.duration ? `${context.duration}s` : '',
    context.resolution ? String(context.resolution).toUpperCase() : '',
    context.aspectRatio || context.aspect_ratio || '',
    context.generateAudio === true ? 'audio enabled' : context.generateAudio === false ? 'silent output' : '',
  ].filter(Boolean).join(' · ');

  return [
    '你是专业的 AI 视频导演提示词助手。请把用户的想法改写成一段可直接提交给视频生成模型的完整提示词。',
    '提示词应具体描述主体、动作、环境、时间、光线、构图、镜头景别、镜头运动、节奏、视觉风格和氛围；需要声音时补充环境声、对白或音乐方向。',
    '保持用户需求的主要语言。只输出最终提示词正文，不要标题、前缀、解释、分析、Markdown、JSON 或多个方案，也不要改写成分镜编号列表。',
    model ? `当前模型：${model}` : '',
    settings ? `当前生成设置：${settings}` : '',
    '',
    `用户想法：${requirement}`,
  ].filter((line, index, lines) => line || (index > 0 && lines[index - 1])).join('\n');
}

export function getAIVideoRemakeDraft(record = {}) {
  const source = objectOf(record.raw || record);
  const input = objectOf(firstValue(source.input, source.input_json, record.input));
  const pricing = objectOf(firstValue(source.pricing_snapshot, source.pricingSnapshot, record.pricingSnapshot));
  const model = String(firstValue(record.model, source.model, source.model_key, source.modelKey) || AI_VIDEO_DEFAULT_MODEL_KEY);
  const isHappyWan = isHappyWanVideoModel(model);
  const prompt = String(firstValue(isHappyWan && record.raw ? '' : record.prompt, source.prompt, input.prompt) || '');
  const firstFrameUrl = String(firstValue(input.first_frame_url, input.firstFrameUrl) || '');
  const lastFrameUrl = String(firstValue(input.last_frame_url, input.lastFrameUrl) || '');
  const imageUrls = listOf(firstValue(input.reference_images, input.reference_image_urls, input.referenceImageUrls, input.image_urls, input.imageUrls)).map(urlOf).filter(Boolean);
  const videoUrls = listOf(firstValue(input.previous_video ? [input.previous_video] : input.reference_videos, input.reference_video_urls, input.referenceVideoUrls, input.video_list, input.videoList)).map(urlOf).filter(Boolean);
  const audioUrls = listOf(firstValue(input.reference_audios, input.reference_audio_urls, input.referenceAudioUrls)).map(urlOf).filter(Boolean);
  const explicitDurations = listOf(firstValue(input.reference_video_durations, input.referenceVideoDurations)).map(Number);
  const totalInputSeconds = Number(firstValue(pricing.input_video_seconds, pricing.inputVideoSeconds, input.reference_video_duration, input.referenceVideoDuration)) || 0;
  const sharedVideoDuration = videoUrls.length === 1 || (!isHappyWan && videoUrls.length)
    ? totalInputSeconds / videoUrls.length : 0;
  const isKling = model === 'kling-2.6';
  const isOmni = model === 'gemini-omni-1.1-flash';
  let mode = String(firstValue(record.mode, source.mode, input.mode) || '');

  if(model===MUSE && input.previous_video) mode="extend";
  else if (isOmni) {
    mode = firstFrameUrl || lastFrameUrl
      ? 'first-last-frame'
      : imageUrls.length || videoUrls.length || listOf(input.character_ids || input.characterIds).length || listOf(input.audio_ids || input.audioIds).length
        ? 'multimodal'
        : 'text-to-video';
  } else if (isHappyWan && isHappyWanVideoOperation(input.reference_task_type)) {
    mode = input.reference_task_type;
  } else if (!mode) {
    mode = firstFrameUrl || lastFrameUrl
      ? (isKling ? 'image-to-video' : 'first-last-frame')
      : imageUrls.length || videoUrls.length || audioUrls.length
        ? 'reference-to-video'
        : 'text-to-video';
  }

  const klingFrameUrl = (isKling || model===MUSE) && mode === 'image-to-video' ? imageUrls[0] || firstFrameUrl : firstFrameUrl;
  const references = {
    images: isKling || (model===MUSE && mode==="image-to-video") ? [] : imageUrls.map((url, index) => ({ id: `remake-image-${index}`, url, type: 'image', name: `Reference image ${index + 1}` })),
    videos: videoUrls.map((url, index) => ({
      id: `remake-video-${index}`,
      url,
      type: 'video',
      name: `Reference video ${index + 1}`,
      duration: explicitDurations[index] > 0 ? explicitDurations[index] : sharedVideoDuration,
    })),
    audios: audioUrls.map((url, index) => ({ id: `remake-audio-${index}`, url, type: 'audio', name: `Reference audio ${index + 1}` })),
  };

  return {
    form: {
      model,
      mode,
      prompt,
      duration: Number(firstValue(record.duration, source.duration, input.duration)) || 5,
      resolution: String(firstValue(record.resolution, source.resolution, input.resolution) || '').toLowerCase(),
      aspectRatio: String(firstValue(record.aspectRatio, source.aspect_ratio, source.aspectRatio, input.aspect_ratio, input.aspectRatio, input.ratio) || (isHappyWan ? 'adaptive' : '9:16')),
      generateAudio: booleanOf(firstValue(source.generate_audio, source.generateAudio, source.audio, input.generate_audio, input.generateAudio, input.sound, input.audio), true),
      firstFrameUrl: klingFrameUrl,
      lastFrameUrl,
      seed: String(firstValue(input.seed) || ''),
      characterIds: listOf(firstValue(input.character_ids, input.characterIds)).join(', '),
      audioIds: listOf(firstValue(input.audio_ids, input.audioIds)).join(', '),
      ...(isHappyWan ? {
        outputFormat: input.output_format || 'mp4',
        returnLastFrame: booleanOf(input.return_last_frame, false),
        nsfwChecker: input.nsfw_checker,
      } : {}),
    },
    references,
  };
}

export function getAIVideoSequelDraft(record = {}, modelKey = AI_VIDEO_DEFAULT_MODEL_KEY) {
  const draft = getAIVideoRemakeDraft(record);
  const source = objectOf(record.raw || record);
  const input = objectOf(firstValue(source.input, source.input_json, record.input));
  const result = objectOf(firstValue(source.result_data, source.resultData));
  const videoUrl = String(firstValue(record.videoUrl, source.video_url, source.videoUrl, result.video_url, result.videoUrl) || '');
  const duration = Number(firstValue(record.duration, source.duration, result.duration)) || 0;
  const prompt = String(draft.form.prompt || '').trim();
  const fallbackImages = listOf(firstValue(input.reference_images, input.reference_image_urls, input.referenceImageUrls, input.image_urls, input.imageUrls))
    .map(urlOf)
    .filter(Boolean)
    .map((url, index) => ({ id: `sequel-image-${index}`, url, type: 'image', name: `Reference image ${index + 1}` }));
  const continuationCue = /[\u3400-\u9fff]/.test(prompt)
    ? '续集：从当前视频结尾自然衔接。接下来：'
    : 'Continue seamlessly from the end of the current video. Next:';

  return {
    form: {
      ...draft.form,
      model: String(modelKey || draft.form.model || AI_VIDEO_DEFAULT_MODEL_KEY),
      mode: isHappyWanVideoModel(modelKey) ? 'extend' : 'reference-to-video',
      prompt: [prompt, continuationCue].filter(Boolean).join('\n\n'),
      firstFrameUrl: '',
      lastFrameUrl: '',
      characterIds: '',
      audioIds: '',
    },
    references: {
      images: draft.references.images.length ? draft.references.images : fallbackImages,
      videos: videoUrl ? [{
        id: 'sequel-source-video',
        url: videoUrl,
        type: 'video',
        name: 'Current finished video',
        duration,
      }] : [],
      audios: draft.references.audios,
    },
  };
}

export function buildAIVideoPayload(form = {}, references = {}) {
  if(form.model===MUSE)return musePayload(form,references);
  const images = Array.isArray(references.images) ? references.images : [];
  const videos = Array.isArray(references.videos) ? references.videos : [];
  const audios = Array.isArray(references.audios) ? references.audios : [];
  const imageUrls = images.map((item) => item?.url).filter(Boolean);
  const videoUrls = videos.map((item) => item?.url).filter(Boolean);
  const audioUrls = audios.map((item) => item?.url).filter(Boolean);
  const videoDurations = videos.map((item) => Number(item?.duration)).filter((value) => value > 0);
  const isKling = form.model === 'kling-2.6';
  const isOmni = form.model === 'gemini-omni-1.1-flash';
  const isH3 = form.model === 'minimax-h3';
  const isHappyWan = isHappyWanVideoModel(form.model);
  const isVideoOperation = isHappyWan && isHappyWanVideoOperation(form.mode);
  const usesFrames = form.mode === 'first-last-frame' || form.mode === 'image-to-video';
  const usesReferences = form.mode === 'reference-to-video' || form.mode === 'multimodal' || isVideoOperation;
  const omniHasVideo = isOmni && videoUrls.length > 0;
  const common = {
    model: form.model,
    prompt: String(form.prompt || '').trim(),
    duration: omniHasVideo ? undefined : Number(form.duration),
    resolution: form.resolution || undefined,
    aspect_ratio: form.aspectRatio || undefined,
    generate_audio: Boolean(form.generateAudio),
  };

  if (isKling) {
    return withoutEmptyValues({
      ...common,
      mode: form.mode,
      sound: Boolean(form.generateAudio),
      image_urls: form.mode === 'image-to-video' && form.firstFrameUrl ? [form.firstFrameUrl] : undefined,
      resolution: undefined,
    });
  }

  if (isOmni) {
    return withoutEmptyValues({
      ...common,
      first_frame_url: form.mode === 'first-last-frame' ? form.firstFrameUrl : undefined,
      last_frame_url: form.mode === 'first-last-frame' ? form.lastFrameUrl : undefined,
      image_urls: form.mode === 'multimodal' && imageUrls.length ? imageUrls : undefined,
      video_list: form.mode === 'multimodal' && videoUrls.length ? videoUrls.map((url) => ({ url })) : undefined,
      character_ids: form.mode === 'multimodal' ? String(form.characterIds || '').split(',').map((value) => value.trim()).filter(Boolean) : undefined,
      audio_ids: form.mode === 'multimodal' ? String(form.audioIds || '').split(',').map((value) => value.trim()).filter(Boolean) : undefined,
      seed: form.seed ? Number(form.seed) : undefined,
    });
  }

  const media = {
    first_frame_url: usesFrames ? form.firstFrameUrl?.trim() : undefined,
    last_frame_url: usesFrames ? form.lastFrameUrl?.trim() : undefined,
    reference_image_urls: usesReferences && imageUrls.length ? imageUrls : undefined,
    reference_video_urls: usesReferences && videoUrls.length ? videoUrls : undefined,
    reference_video_durations: usesReferences && videoDurations.length ? videoDurations : undefined,
    reference_audio_urls: usesReferences && audioUrls.length ? audioUrls : undefined,
  };
  if (isHappyWan) {
    return withoutEmptyValues({
      ...media,
      model: 'happywan',
      prompt: common.prompt,
      duration: form.mode === 'edit' ? -1 : Number(form.duration ?? 5),
      resolution: form.resolution || '1080p',
      aspect_ratio: isVideoOperation ? 'adaptive' : form.aspectRatio || 'adaptive',
      audio: form.generateAudio ?? true,
      reference_task_type: isVideoOperation ? form.mode : usesReferences ? 'reference' : 'auto',
      output_format: form.outputFormat || 'mp4',
      return_last_frame: Boolean(form.returnLastFrame),
      nsfw_checker: form.nsfwChecker,
    });
  }
  return withoutEmptyValues({
    ...common,
    ...media,
    ...(isH3 ? { mode: form.mode } : {}),
  });
}
