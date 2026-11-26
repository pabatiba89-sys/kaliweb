import React, { useRef, useState } from 'react';
import { Check, ChevronRight, Search, X } from 'lucide-react';
import { MUSIC_STYLE_OPTIONS, MUSIC_STYLES, recommendMusicStyles } from './musicStyles.js';

const categories = [...new Set(MUSIC_STYLES.map((item) => item.category))];
const panelTitles = { templates: '风格模板', options: '自定义风格', recommended: '推荐风格' };

export default function MusicStyleControls({ form, style, brief, instrumental, updateForm }) {
  const dialog = useRef(null);
  const [panel, setPanel] = useState('templates');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const selected = MUSIC_STYLES.find((item) => item.key === form.styleKey);
  const entries = panel === 'recommended'
    ? recommendMusicStyles(brief, instrumental)
    : MUSIC_STYLES.filter((item) => (!category || item.category === category)
      && [item.label, item.desc, item.prompt].some((value) => value.toLowerCase().includes(query.trim().toLowerCase())));

  function open(nextPanel) {
    setPanel(nextPanel);
    setQuery('');
    setCategory('');
    dialog.current.showModal();
  }

  return (
    <div className="music-style-controls">
      <div className="music-style-tools">
        {Object.entries(panelTitles).map(([key, label]) => (
          <button key={key} type="button" onClick={() => open(key)} aria-haspopup="dialog">
            {label}<ChevronRight size={15} aria-hidden="true" />
          </button>
        ))}
      </div>
      {(selected || Object.values(form.styleChoices || {}).some(Boolean)) && (
        <div className="music-style-selection">
          {selected && <button type="button" onClick={() => updateForm('styleKey', '')}>{selected.label}<X size={13} aria-hidden="true" /></button>}
          {Object.entries(form.styleChoices || {}).filter(([, value]) => value).map(([key, value]) => (
            <button key={key} type="button" onClick={() => updateForm('styleChoices', { ...form.styleChoices, [key]: '' })}>{value}<X size={13} aria-hidden="true" /></button>
          ))}
        </div>
      )}
      {style && <details className="music-style-preview"><summary>查看生成风格指令</summary><p translate="no">{style}</p></details>}
      <dialog ref={dialog} className="music-style-dialog" aria-labelledby="music-style-dialog-title" onClick={(event) => { if (event.target === event.currentTarget) dialog.current.close(); }}>
        <div className="music-style-dialog-body">
          <header><h2 id="music-style-dialog-title">{panelTitles[panel]}</h2><button type="button" aria-label="关闭" onClick={() => dialog.current.close()}><X size={20} /></button></header>
          {panel === 'options' ? (
            <>
              {MUSIC_STYLE_OPTIONS.map(({ key, label, choices }) => (
                <fieldset className="music-style-options" key={key}>
                  <legend>{label}</legend>
                  <div>{choices.map(([choice]) => {
                    const active = form.styleChoices?.[key] === choice;
                    return <button key={choice} type="button" aria-pressed={active} onClick={() => updateForm('styleChoices', { ...form.styleChoices, [key]: active ? '' : choice })}>{choice}</button>;
                  })}</div>
                </fieldset>
              ))}
              <label className="music-field music-field--textarea is-compact"><span>风格补充</span><textarea value={form.customStyle} onChange={(event) => updateForm('customStyle', event.target.value)} placeholder="例如：钢琴、木吉他、女声、慢板" /></label>
              <button className="primary-button music-style-done" type="button" onClick={() => dialog.current.close()}>完成</button>
            </>
          ) : (
            <>
              {panel === 'templates' ? (
                <>
                  <label className="music-style-search"><Search size={17} aria-hidden="true" /><input aria-label="搜索曲风或乐器" placeholder="搜索曲风或乐器" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
                  <div className="music-style-categories">
                    <button type="button" aria-pressed={!category} onClick={() => setCategory('')}>全部</button>
                    {categories.map((name) => <button type="button" key={name} aria-pressed={category === name} onClick={() => setCategory(name)}>{name}</button>)}
                  </div>
                </>
              ) : <p>根据当前创作内容和模式推荐</p>}
              <div className="music-style-grid">
                {entries.map((item) => <button type="button" key={item.key} className={item.key === selected?.key ? 'is-active' : ''} aria-pressed={item.key === selected?.key} onClick={() => { updateForm('styleKey', item.key); dialog.current.close(); }}>
                  <strong>{item.label}</strong><small>{item.desc}</small>{item.key === selected?.key && <Check size={14} />}
                </button>)}
              </div>
              {!entries.length && <p role="status">没有匹配的风格模板</p>}
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
