import {MUSIC_STYLES,MUSIC_STYLE_OPTIONS} from './musicStyles.js';

export const musicModes={lyrics:'歌词创作',prompt:'歌曲描述',instrumental:'纯音乐'};
export const genres=[...new Set(MUSIC_STYLES.map(s=>s.category))].map(category=>({
  category,items:MUSIC_STYLES.filter(s=>s.category===category)
}));

export function musicBrief(options){
  const genre=MUSIC_STYLES.find(s=>s.key===options.style);
  const choices=MUSIC_STYLE_OPTIONS.flatMap(({key,label,choices})=>
    choices.some(([name])=>name===options[key])?[label+'='+options[key]]:[]);
  return ['方式='+musicModes[options.song],genre&&'曲风='+genre.label,...choices].filter(Boolean).join('，');
}

export function musicFromMessage(text=''){
  const line=text.match(/\n\n【音乐设置】([^\n]+)$/)?.[1];
  if(!line)return null;
  const fields=Object.fromEntries(line.split('，').map(part=>part.split('=')));
  const song=Object.keys(musicModes).find(k=>musicModes[k]===fields.方式);
  if(!song)return null;
  const style=MUSIC_STYLES.find(s=>s.label===fields.曲风)?.key;
  const options={song,style};
  for(const {key,label,choices} of MUSIC_STYLE_OPTIONS){
    if(choices.some(([name])=>name===fields[label]))options[key]=fields[label];
  }
  return options;
}

export function musicMessage(text,options){
  return text.trim()+'\n\n【音乐设置】'+musicBrief(options);
}
