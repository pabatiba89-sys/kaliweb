const hasValue = (value) => value !== undefined && value !== null && value !== '';

const parseBoolean = (value, fallback = true) => {
  if (!hasValue(value)) return fallback;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  const normalized = String(value).trim().toLowerCase();
  if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  return fallback;
};

const findFlag = (sources, keys) => {
  for (const source of sources) {
    if (!source || typeof source !== 'object' || Array.isArray(source)) continue;
    for (const key of keys) {
      if (hasValue(source[key])) return source[key];
    }
  }
  return undefined;
};

export const resolveCreatorOptionalMedia = (...sources) => ({
  usePackaging: parseBoolean(findFlag(sources, ['usePackaging']), true),
  useBackgroundMusic: parseBoolean(findFlag(sources, ['useBackgroundMusic', 'use_background_music']), true),
  useCover: parseBoolean(findFlag(sources, ['useCover', 'use_cover']), true),
  watermarkShow: parseBoolean(findFlag(
    sources.flatMap((source) => [source, source?.processRules, source?.process_rules]),
    ['watermarkShow', 'watermark_show'],
  )),
});

export const buildCreatorOptionalMedia = ({
  useBackgroundMusic = true,
  useCover = true,
  musicUrl = '',
  musicVolume = 1,
  coverTemplateId = '',
  coverUrl = '',
} = {}) => {
  const backgroundMusicEnabled = Boolean(useBackgroundMusic);
  const coverEnabled = Boolean(useCover);
  const activeMusicUrl = backgroundMusicEnabled ? String(musicUrl || '').trim() : '';
  const activeCoverTemplateId = coverEnabled ? String(coverTemplateId || '').trim() : '';
  const activeCoverUrl = coverEnabled ? String(coverUrl || '').trim() : '';

  return {
    useBackgroundMusic: backgroundMusicEnabled,
    useCover: coverEnabled,
    musicUrl: activeMusicUrl,
    coverTemplateId: activeCoverTemplateId,
    coverUrl: activeCoverUrl,
    bgmusic: { url: activeMusicUrl },
    backgroundMusic: {
      audioSwitch: backgroundMusicEnabled && Boolean(activeMusicUrl),
      audioUrl: activeMusicUrl,
      url: activeMusicUrl,
      volume: musicVolume,
    },
    firstFrameCover: coverEnabled
      ? { coverSwitch: true, templateId: activeCoverTemplateId, imageUrl: activeCoverUrl }
      : { coverSwitch: false },
  };
};

// The standard endpoint treats an empty material list as a plain avatar request.
// Use the custom broadcast route without falling back to an unstyled render.
export function creatorSubmission(mode, config, payload) {
  const paths = config.createPaths || [config.createPath];
  if (mode !== 'oral' || payload.usePackaging === false || payload.materials.length) {
    return { paths, body: payload };
  }
  const { materials, ...data } = payload.shanjianData;
  const shanjianData = {
    ...data,
    packRules: { ...data.packRules, materialSwitch: false, subtitleSwitch: true },
  };
  // Drafts must reopen as ordinary avatar videos, not as a storyboard.
  if (!payload.is_draft) {
    shanjianData.scenes = [{ captions: { content: data.content } }];
  }
  return {
    paths: ['/api/video/custom-virtualman-broadcast/create'],
    body: { ...payload, shanjianData },
  };
}
