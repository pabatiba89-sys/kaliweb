export const MUSIC_STYLES = [
  { key: 'mandopop', label: '华语流行', category: '流行与融合', desc: '旋律清晰', prompt: 'Mandopop, catchy melody, modern pop arrangement, clean vocal-forward mix' },
  { key: 'ballad', label: '抒情', category: '流行与融合', desc: '钢琴情绪', prompt: 'Pop ballad, emotional vocal, memorable chorus, warm arrangement, polished mix' },
  { key: 'rock', label: '摇滚', category: '摇滚与民谣', desc: '吉他鼓点', prompt: 'Rock, electric guitar, driving drums, powerful vocal, energetic chorus' },
  { key: 'rap', label: '说唱', category: '流行与融合', desc: '强节奏', prompt: 'Hip-hop, rap vocal, strong beat, punchy drums, modern urban sound' },
  { key: 'guofeng', label: '国风', category: '流行与融合', desc: '民乐融合', prompt: 'Chinese traditional fusion, guzheng, erhu, pipa, modern pop rhythm, elegant vocal' },
  { key: 'electronic', label: '电子', category: '电子与舞曲', desc: '合成器', prompt: 'Electronic pop, synth layers, dance beat, bright hook, clean modern production' },
  { key: 'folk', label: '民谣', category: '摇滚与民谣', desc: '木吉他', prompt: 'Folk pop, acoustic guitar, warm vocal, intimate storytelling, natural drums' },
  { key: 'cinematic', label: '电影感', category: '配乐与器乐', desc: '弦乐铺陈', prompt: 'Cinematic pop, atmospheric pads, dramatic strings, emotional build, spacious mix' },
  { key: 'ambient', label: '氛围纯音', category: '配乐与器乐', desc: '柔和器乐', prompt: 'Ambient instrumental, evolving pads, soft piano textures, spacious reverb' },
  { key: 'citypop', label: '都市流行', category: '流行与融合', desc: '复古夜色', prompt: 'City pop, syncopated bass, clean rhythm guitar, electric piano, glossy 1980s arrangement' },
  { key: 'cantopop', label: '粤语流行', category: '流行与融合', desc: '复古旋律', prompt: 'Cantopop, lyrical melody, vintage pop arrangement, electric piano, warm strings' },
  { key: 'kpop', label: '韩系流行', category: '流行与融合', desc: '舞曲钩子', prompt: 'K-pop, hook-driven songwriting, punchy bass, syncopated beats, crisp modern production' },
  { key: 'jpop', label: '日系流行', category: '流行与融合', desc: '明快和声', prompt: 'J-pop, bright chords, agile bass, energetic drums, soaring melodic hook' },
  { key: 'dream-pop', label: '梦幻流行', category: '流行与融合', desc: '朦胧吉他', prompt: 'Dream pop, chorus-drenched guitars, soft pads, floating melody, roomy drums' },
  { key: 'rnb', label: 'R&B', category: '爵士与灵魂', desc: '切分律动', prompt: 'Contemporary R&B, lush extended chords, syncopated grooves, soft keys, deep bass' },
  { key: 'soul', label: '灵魂乐', category: '爵士与灵魂', desc: '温暖铜管', prompt: 'Classic soul, warm brass, Hammond organ, melodic bass, live pocket drums' },
  { key: 'jazz', label: '爵士', category: '爵士与灵魂', desc: '摇摆三重奏', prompt: 'Jazz trio, upright bass, brushed drums, expressive piano, relaxed swing' },
  { key: 'bossa', label: '波萨诺瓦', category: '爵士与灵魂', desc: '尼龙弦吉他', prompt: 'Bossa nova, nylon-string guitar, delicate percussion, jazzy chords, gentle syncopation' },
  { key: 'funk', label: '放克', category: '爵士与灵魂', desc: '弹跳贝斯', prompt: 'Funk, tight rhythm guitar, elastic bass, drum pocket, brass stabs' },
  { key: 'indie-rock', label: '独立摇滚', category: '摇滚与民谣', desc: '粗粝乐队感', prompt: 'Indie rock, jangly electric guitars, live room drums, melodic bass, loose dynamic arrangement' },
  { key: 'country', label: '乡村', category: '摇滚与民谣', desc: '原声叙事', prompt: 'Country, acoustic strumming, pedal steel, steady live drums, storytelling arrangement' },
  { key: 'shoegaze', label: '瞪鞋', category: '摇滚与民谣', desc: '层叠音墙', prompt: 'Shoegaze, layered fuzzy guitars, washed-out reverb, dreamy chord changes, steady drums' },
  { key: 'metal', label: '金属', category: '摇滚与民谣', desc: '重型吉他', prompt: 'Heavy metal, distorted guitar riffs, double-kick drums, powerful bass, dynamic breaks' },
  { key: 'house', label: '浩室', category: '电子与舞曲', desc: '四拍舞池', prompt: 'House, four-on-the-floor kick, syncopated bass, bright piano stabs, evolving club arrangement' },
  { key: 'synthwave', label: '合成器浪潮', category: '电子与舞曲', desc: '复古合成器', prompt: 'Synthwave, analog synth arpeggios, gated drums, pulsing bass, cinematic 1980s atmosphere' },
  { key: 'lofi', label: '低保真', category: '电子与舞曲', desc: '松弛鼓机', prompt: 'Lo-fi chillhop, dusty drums, mellow electric piano, warm bass, understated groove' },
  { key: 'dnb', label: '鼓打贝斯', category: '电子与舞曲', desc: '快速碎拍', prompt: 'Drum and bass, fast breakbeats, rolling sub bass, rhythmic textures, spacious breaks' },
  { key: 'latin', label: '拉丁', category: '流行与融合', desc: '拉丁打击乐', prompt: 'Latin pop, syncopated percussion, warm bass, bright acoustic guitar, lively groove' },
  { key: 'piano', label: '极简钢琴', category: '配乐与器乐', desc: '留白与重复', prompt: 'Minimal piano, recurring motif, soft dynamics, sparse arrangement, natural room tone' },
  { key: 'orchestral', label: '管弦乐', category: '配乐与器乐', desc: '弦乐与铜管', prompt: 'Orchestral score, expressive strings, woodwinds and brass, thematic development, broad dynamic arc' },
  { key: 'corporate', label: '品牌配乐', category: '配乐与器乐', desc: '轻盈上扬', prompt: 'Modern brand music, clean pulse, subtle percussion, warm keys, gradual uplifting build' },
  { key: 'lullaby', label: '摇篮曲', category: '配乐与器乐', desc: '轻柔慢拍', prompt: 'Lullaby, delicate music box tones, soft piano, slow rocking rhythm, simple soothing motif' },
];

export const MUSIC_STYLE_OPTIONS = [
  { key: 'mood', label: '情绪', choices: [['治愈', 'soothing'], ['明亮', 'bright and uplifting'], ['怀旧', 'nostalgic'], ['伤感', 'melancholic'], ['史诗', 'epic and dramatic'], ['俏皮', 'playful']] },
  { key: 'tempo', label: '速度', choices: [['慢速', 'slow tempo'], ['中速', 'mid-tempo'], ['快速', 'fast tempo']] },
  { key: 'instrument', label: '主奏乐器', choices: [['钢琴', 'piano-led'], ['木吉他', 'acoustic guitar-led'], ['电吉他', 'electric guitar-led'], ['弦乐', 'strings-led'], ['合成器', 'synth-led'], ['古筝', 'guzheng-led']] },
];

const STYLE_HINTS = [
  [/发布|品牌|科技|launch|brand|tech/i, ['corporate', 'electronic', 'synthwave']],
  [/复古|怀旧|夜晚|retro|nostalg|night/i, ['citypop', 'synthwave', 'cantopop']],
  [/治愈|安静|温柔|sleep|calm|gentle/i, ['piano', 'lofi', 'ambient']],
  [/热血|运动|燃|sport|power|energetic/i, ['rock', 'dnb', 'house']],
  [/史诗|电影|epic|cinema/i, ['cinematic', 'orchestral', 'guofeng']],
];

export function recommendMusicStyles(brief, instrumental) {
  const keys = STYLE_HINTS.find(([pattern]) => pattern.test(brief))?.[1]
    || (instrumental ? ['cinematic', 'piano', 'ambient'] : ['mandopop', 'ballad', 'folk']);
  return keys.map((key) => MUSIC_STYLES.find((style) => style.key === key));
}

export function composeMusicStyle({ styleKey, customStyle, styleChoices }, mode) {
  const custom = customStyle.trim();
  const template = MUSIC_STYLES.find((style) => style.key === styleKey)
    || (mode === 'prompt' || custom ? null : MUSIC_STYLES.find((style) => style.key === (mode === 'instrumental' ? 'ambient' : 'mandopop')));
  const modifiers = MUSIC_STYLE_OPTIONS.map(({ key, choices }) => choices.find(([label]) => label === styleChoices?.[key])?.[1]);
  return [template?.prompt, ...modifiers, custom].filter(Boolean).join(', ');
}

export function composeMusicBrief(brief, style) {
  return [brief.trim(), style].filter(Boolean).join('\n\n');
}
