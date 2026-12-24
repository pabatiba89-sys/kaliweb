import translations from './directorLocales.json' with {type:'json'};
import {workspaceLocale} from './workspaceRoutes.js';

export function directorCopy(language='zh-CN'){
  const route=workspaceLocale(language);
  return route==='zh-cn'?{}:translations[route]||translations.en;
}

export function directorLanguage(language){
  if(!language||language==='zh-CN')return '';
  return '\n当前界面语言为 '+language+'。除非用户另有要求，所有面向用户的回复、标题、话题、台词和创作内容使用该语言。制作稿、资产选择、类型等协议标签以及字段名仍按原格式输出，不翻译。';
}
