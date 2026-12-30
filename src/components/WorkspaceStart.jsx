import React, { useState } from 'react';
import { ChartColumn, ChevronDown, Clapperboard, Video } from 'lucide-react';
import { directorCopy } from '../directorLocale.js';
import ProductionDashboard from './ProductionDashboard.jsx';

export default function WorkspaceStart({ language, authVersion, onLogin, onDirector, onVideo }) {
  const copy = directorCopy(language);
  const chinese = language === 'zh-CN';
  // Defer statistics requests until requested, then retain the user's filters.
  const [loaded, setLoaded] = useState(false);
  return <>
    <section className="studio-start" aria-labelledby="studio-title">
      <div className="studio-start__intro">
        <span translate="no">KALI AI</span>
        <h1 translate="no" id="studio-title">{copy['今天想创作什么？'] || '今天想创作什么？'}</h1>
        <div className="studio-start__actions">
          <button type="button" onClick={onDirector}>
            <Clapperboard size={18} aria-hidden="true"/>
            <span translate="no">{chinese ? '有想法，找 AI 导演' : copy['AI 导演实验室']}</span>
          </button>
          <button type="button" onClick={onVideo}>
            <Video size={18} aria-hidden="true"/>
            {chinese ? <span translate="no">有文案，做数字人口播</span> : <span>Avatar Talking Videos</span>}
          </button>
        </div>
      </div>
    </section>
    <details className="studio-stats" onToggle={event => {
      if (event.currentTarget.open) setLoaded(true);
    }}>
      <summary>
        <ChartColumn size={17} aria-hidden="true"/>
        <span>创作数据大屏</span>
        <ChevronDown size={16} aria-hidden="true"/>
      </summary>
      {loaded && <ProductionDashboard authVersion={authVersion} language={language} onLogin={onLogin} onCreate={onVideo}/>}
    </details>
  </>;
}
