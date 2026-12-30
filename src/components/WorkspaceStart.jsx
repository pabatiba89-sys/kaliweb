import React, { useState } from 'react';
import { ChartColumn, Workflow, PenLine } from 'lucide-react';
import ProductionDashboard from './ProductionDashboard.jsx';

export default function WorkspaceStart({ language, authVersion, onLogin, onVideo, director, progress, children }) {
  const [view, setView] = useState('create');
  const [loaded, setLoaded] = useState(false);
  return <div className="workspace-home">
    <div className="studio-switch">
      <button type="button" aria-pressed={view === 'create'} onClick={() => setView('create')}>
        <PenLine size={16} aria-hidden="true"/><span>开始创作</span>
      </button>
      <button type="button" aria-pressed={view === 'tools'} onClick={() => setView('tools')}>
        <Workflow size={16} aria-hidden="true"/><span>制作流程</span>
      </button>
      <button type="button" aria-pressed={view === 'stats'} onClick={() => { setLoaded(true); setView('stats'); }}>
        <ChartColumn size={16} aria-hidden="true"/><span>创作数据大屏</span>
      </button>
    </div>
    {view !== 'stats' && progress?.(()=>setView('create'))}
    {/* Switching views preserves drafts, pending replies and selected report filters. */}
    <div className="studio-editor" hidden={view !== 'create'}>{director}</div>
    {view === 'tools' && children}
    {loaded && <div hidden={view !== 'stats'}>
      <ProductionDashboard authVersion={authVersion} language={language} onLogin={onLogin} onCreate={onVideo}/>
    </div>}
  </div>;
}
