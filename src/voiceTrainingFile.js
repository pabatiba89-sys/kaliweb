import { TRAINING_MEDIA_MAX_DURATION } from './trainingMediaDuration.js';
import { extractVideoAudio } from './videoAudio.js';

export const isVoiceVideo = file => /^video\//i.test(file.type) || /\.(mp4|mov)$/i.test(file.name);

export async function prepareVoiceFile(file) {
  if (!isVoiceVideo(file)) return { file };
  const { blob, name, duration } = await extractVideoAudio(file, { trimPaddingAt: TRAINING_MEDIA_MAX_DURATION });
  return { file: new File([blob], name, { type: 'audio/wav' }), duration };
}
