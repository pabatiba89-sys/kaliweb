import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {directorCopy,directorLanguage} from '../src/directorLocale.js';
import {workspacePagesForLocale,workspaceLocale,workspacePath,initialWorkspacePage} from '../src/workspaceRoutes.js';
import {examples} from '../src/directorLab.js';
import {flows} from '../src/directorFlows.js';

const codes=readdirSync('src/locales').filter(x=>x.endsWith('.json')).map(x=>x.slice(0,-5));
test('every workspace locale gets the lab without opening other Chinese-only routes',()=>{
  assert.equal(codes.length,24);
  const titles=new Set();
  for(const code of codes){
    const route=workspaceLocale(code);
    const pages=workspacePagesForLocale(route);
    assert.ok(pages.some(p=>p.id==='director-lab'));
    assert.equal(pages.some(p=>p.id==='life-story'),route.startsWith('zh-'));
    assert.equal(initialWorkspacePage(new URL(workspacePath(route,'director-lab'),'https://example.org')),'director-lab');
    if(code==='zh-CN')continue;
    const dict=directorCopy(code);
    titles.add(dict['AI 导演实验室']);
    for(const key of [...Object.values(examples),...Object.values(flows).map(x=>x.name),'无人直播','联系我们','人物替换','爆款复刻','音乐 MV','生成提示词']){
      assert.ok(dict[key],code+' missing '+key);
    }
    assert.ok(directorLanguage(code).includes(code));
  }
  assert.equal(titles.size,23);
});
test('director navigation and rendering do not depend on the trends switch',()=>{
  const main=readFileSync('src/main.jsx','utf8');
  assert.doesNotMatch(main,/showTrends[^\n]*director-lab|director-lab[^\n]*showTrends|life-story','director-lab/);
});
