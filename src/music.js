const LYRIC_SECTION_LABELS = [
  'pre[ -]?chorus',
  'post[ -]?chorus',
  'build[ -]?up',
  'female vocals?',
  'male vocals?',
  'instrumental',
  'breakdown',
  'interlude',
  'chorus',
  'refrain',
  'bridge',
  'verse',
  'intro',
  'outro',
  'hook',
  'break',
  'build',
  'drop',
  'solo',
  'spoken',
  'choir',
  'duet',
  'rap',
  '预副歌',
  '后副歌',
  '纯音乐',
  '主歌',
  '副歌',
  '前奏',
  '间奏',
  '尾奏',
  '尾声',
  '桥段',
  '过渡',
  '说唱',
  '独白',
  '合唱',
  '男声',
  '女声',
  '对唱',
  '器乐',
].join('|');

const LYRIC_METADATA_LABELS = 'music prompt|vocal style|style|mood|tempo|instruments?|音乐提示|演唱提示|提示词|提示|风格|情绪|速度|节奏|乐器|人声|编曲';
const BRACKETED_LYRIC_PROMPT = new RegExp(
  String.raw`[\[【(（]\s*(?:${LYRIC_SECTION_LABELS})(?:[^\]】)）\r\n]{0,60})?[\]】)）]`,
  'giu',
);
const LYRIC_DIRECTION_WORDS = /(?:vocals?|instrumental|a\s*cappella|spoken|whisper|soft|gentle|powerful|emotional|melodic|upbeat|piano|guitar|drums?|strings?|synth|echo|reverb|fade|build|drop|solo|男声|女声|合唱|和声|独白|说唱|轻声|低语|呢喃|温柔|轻柔|激昂|情绪|渐强|渐弱|淡入|淡出|钢琴|吉他|鼓点|弦乐|合成器|器乐|伴奏|旋律|节奏|演唱|人声)/iu;
const BRACKETED_LYRIC_NOTE = /(\[[^\]\r\n]{1,100}\]|【[^】\r\n]{1,100}】|\([^\)\r\n]{1,100}\)|（[^）\r\n]{1,100}）)/gu;
const LYRIC_PROMPT_PREFIX = new RegExp(
  `^\\s*(?:#{1,6}\\s*)?(?:\\*\\*|__)?\\s*(?:${LYRIC_SECTION_LABELS})(?:\\s*\\d+)?(?:\\*\\*|__)?\\s*(?:[:：|\\-—]+\\s*)?`,
  'iu',
);
const LYRIC_METADATA_LINE = new RegExp(
  `^\\s*(?:#{1,6}\\s*)?(?:\\*\\*|__)?\\s*(?:${LYRIC_METADATA_LABELS})(?:\\*\\*|__)?\\s*[:：|\\-—]+.*$`,
  'iu',
);

export const cleanMusicLyrics = (value) => String(value || '')
  .replace(/```[^\r\n]*\r?\n?/g, '')
  .replace(BRACKETED_LYRIC_PROMPT, '')
  .split(/\r?\n/)
  .map((line) => {
    const withoutNotes = line.replace(BRACKETED_LYRIC_NOTE, (note) => (LYRIC_DIRECTION_WORDS.test(note) ? '' : note));
    if (LYRIC_METADATA_LINE.test(withoutNotes)) return '';
    return withoutNotes.replace(LYRIC_PROMPT_PREFIX, '').trim();
  })
  .join('\n')
  .replace(/\n{3,}/g, '\n\n')
  .trim();

export function buildMusicVideoPayload({ taskId, audioId, title, author, source = {} }) {
  const normalizedTitle = String(title || '').trim();
  const normalizedAuthor = String(author || '').trim();
  const domainName = source.domainName || source.domain_name;
  const callBackUrl = source.callBackUrl || source.callbackUrl || source.call_back_url;
  return {
    taskId,
    audioId,
    ...(normalizedTitle ? { title: normalizedTitle } : {}),
    ...(normalizedAuthor ? { author: normalizedAuthor } : {}),
    ...(domainName ? { domainName } : {}),
    ...(callBackUrl ? { callBackUrl } : {}),
  };
}

const MUSIC_RESULT_COLLECTION_KEYS = ['videos', 'video_list', 'videoList', 'results', 'list', 'items', 'records', 'rows'];
const MUSIC_RESULT_DETAIL_KEYS = [
  'task_id',
  'taskId',
  'task_type',
  'taskType',
  'music_id',
  'musicId',
  'audio_id',
  'audioId',
  'status',
  'related',
  'video_url',
  'videoUrl',
  'audio_url',
  'audioUrl',
];

export function getFirstMusicResult(result = {}) {
  const raw = result.raw || {};
  const payloads = [result.data, raw.data?.data, raw.data, raw]
    .filter((item) => item && typeof item === 'object');

  for (const payload of payloads) {
    if (Array.isArray(payload)) return payload[0] || {};

    const isDetail = MUSIC_RESULT_DETAIL_KEYS.some((key) => (
      Object.prototype.hasOwnProperty.call(payload, key)
      && payload[key] !== undefined
      && payload[key] !== null
    ));
    if (isDetail) return payload;

    for (const key of MUSIC_RESULT_COLLECTION_KEYS) {
      if (Array.isArray(payload[key])) return payload[key][0] || {};
    }
    if (Object.keys(payload).length) return payload;
  }
  return {};
}

export function getMusicVideoUrl(item = {}) {
  const related = item.related || {};
  const result = item.result || item.result_data || item.resultData || {};
  const relatedResult = related.result || related.result_data || related.resultData || {};
  return [
    item.video_url,
    item.videoUrl,
    item.result_url,
    item.resultUrl,
    item.url,
    item.file_url,
    item.fileUrl,
    item.output_url,
    item.outputUrl,
    result.video_url,
    result.videoUrl,
    result.result_url,
    result.resultUrl,
    result.url,
    related.video_url,
    related.videoUrl,
    related.result_url,
    related.resultUrl,
    related.url,
    relatedResult.video_url,
    relatedResult.videoUrl,
    relatedResult.result_url,
    relatedResult.resultUrl,
    item.provider_video_url,
    item.providerVideoUrl,
    result.provider_video_url,
    result.providerVideoUrl,
    related.provider_video_url,
    related.providerVideoUrl,
    relatedResult.provider_video_url,
    relatedResult.providerVideoUrl,
  ].find((value) => typeof value === 'string' && value.trim()) || '';
}

export function getMusicErrorMessage(item = {}) {
  const related = item.related || {};
  return [
    item.error_msg,
    item.errorMsg,
    item.error_message,
    item.fail_reason,
    item.failReason,
    item.failure_reason,
    related.error_msg,
    related.errorMsg,
    related.error_message,
    related.fail_reason,
    related.failReason,
    related.failure_reason,
    item.message,
    related.message,
  ].find((value) => typeof value === 'string' && value.trim())?.trim() || '';
}

const parseLrc = (source) => {
  const lyrics = [];
  const offset = Number(source.match(/\[offset:([+-]?\d+)\]/i)?.[1] || 0) / 1000;
  for (const line of source.split(/\r?\n/)) {
    const timestamps = [...line.matchAll(/\[(\d{1,3}):([0-5]?\d)(?:[.:](\d{1,3}))?\]/g)];
    const text = line.replace(/\[\d{1,3}:[0-5]?\d(?:[.:]\d{1,3})?\]/g, '').trim();
    if (!text) continue;
    for (const [, minutes, seconds, fraction = '0'] of timestamps) {
      const start = Number(minutes) * 60 + Number(seconds) + Number(`0.${fraction}`) + offset;
      lyrics.push({ text, start: Math.max(0, start) });
    }
  }
  return lyrics.sort((first, second) => first.start - second.start);
};

const LYRIC_SECTION = /^\[[^\]]+\]$|^【[^】]+】$|^\([^)]*\)$|^（[^）]*）$/u;

const timestampInSeconds = (milliseconds, seconds) => {
  const value = milliseconds ?? seconds;
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return undefined;
  const timestamp = Number(value);
  if (!Number.isFinite(timestamp) || timestamp < 0) return undefined;
  return milliseconds != null ? timestamp / 1000 : timestamp;
};

const readLyricTime = (line) => {
  const start = timestampInSeconds(line?.startMs ?? line?.start_ms, line?.startS ?? line?.start_s ?? line?.startSeconds ?? line?.start_seconds);
  const end = timestampInSeconds(line?.endMs ?? line?.end_ms, line?.endS ?? line?.end_s ?? line?.endSeconds ?? line?.end_seconds);
  return { start, end: end > start ? end : undefined };
};

function parseAlignedLyrics(words) {
  const lines = [];
  let current = null;
  const appendLine = () => {
    if (current?.text.trim()) lines.push({ ...current, text: current.text.trim() });
    current = null;
  };
  for (const word of words) {
    if (word?.success === false || typeof word?.word !== 'string') continue;
    const { start, end } = readLyricTime(word);
    if (start === undefined || end === undefined) continue;
    const parts = word.word.split(/\r?\n/);
    parts.forEach((part, index) => {
      if (index > 0) appendLine();
      const text = part.trim();
      if (LYRIC_SECTION.test(text)) {
        appendLine();
        lines.push({ text, section: true });
        return;
      }
      if (current && start - current.end > 1.25) appendLine();
      if (!current && text) current = { text: '', start, end };
      if (!current) return;
      current.text += part;
      current.end = end;
    });
  }
  appendLine();
  return lines;
}

export function getMusicTrackLyrics(track, music) {
  const raw = track?.raw || {};
  const result = raw.result_data || raw.resultData || {};
  const request = music.raw?.request || music.raw?.result_data?.request || music.raw?.related?.result_data?.request || {};
  if ([true, 1, 'true', '1'].includes(request.instrumental)) return { lines: [], synced: false };
  const values = [raw, result];
  for (const value of values) {
    const aligned = value.alignedWords ?? value.aligned_words;
    if (Array.isArray(aligned)) {
      const lines = parseAlignedLyrics(aligned);
      if (lines.some((line) => !line.section && line.start !== undefined)) return { lines, synced: true };
    }
    for (const source of [value.lyricLines, value.lyric_lines, value.timedLyrics, value.timed_lyrics]) {
      if (!Array.isArray(source)) continue;
      const lines = source.flatMap((line) => {
        const text = String(line?.text || line?.line || '').trim();
        const { start, end } = readLyricTime(line);
        if (!text || start === undefined) return [];
        return [{ text, start, end, section: LYRIC_SECTION.test(text) }];
      }).sort((first, second) => (first.start ?? 0) - (second.start ?? 0));
      if (lines.some((line) => !line.section && line.start !== undefined)) return { lines, synced: true };
    }
  }
  const sources = values.flatMap((value) => [value.lrc, value.lyrics, value.lyric]);
  if (track !== music) sources.push(result.prompt, raw.prompt);
  if ([true, 1, 'true', '1'].includes(request.customMode ?? request.custom_mode)) {
    sources.push(request.lyrics, request.prompt);
  }
  const texts = sources.filter((source) => typeof source === 'string' && source.trim());
  for (const text of texts) {
    const timed = parseLrc(text);
    if (timed.length) return { lines: timed, synced: true };
  }
  const text = texts[0] || '';
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => ({
    text: line,
    section: LYRIC_SECTION.test(line),
  }));
  return { lines, synced: false };
}
