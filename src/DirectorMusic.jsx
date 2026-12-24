import React from 'react';
import {MUSIC_STYLE_OPTIONS} from './musicStyles.js';
import {genres,musicModes} from './directorMusic.js';

export default function DirectorMusic({options,change,disabled}){
  const props=(key,label)=>({'aria-label':label,value:options[key]||'',disabled,
    onChange:e=>change({...options,[key]:e.target.value})});
  return <div className="kdl-music-options" role="group" aria-label="音乐设置">
    <select {...props('song','音乐创作方式')}>
      {Object.entries(musicModes).map(([key,name])=><option key={key} value={key}>{name}</option>)}
    </select>
    <select {...props('style','曲风')}>
      <option value="">{'曲风'}{' · '}{'自动'}</option>
      {genres.map(({category,items})=><optgroup key={category} label={category}>
        {items.map(s=><option key={s.key} value={s.key}>{s.label}</option>)}
      </optgroup>)}
    </select>
    {MUSIC_STYLE_OPTIONS.map(({key,label,choices})=><select key={key} {...props(key,label)}>
      <option value="">{label}{' · '}{'自动'}</option>
      {choices.map(([value])=><option key={value} value={value}>{value}</option>)}
    </select>)}
  </div>;
}
