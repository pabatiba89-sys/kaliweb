import {directorCopy} from '../directorLocale.js';
import { brandCopy } from './brand-copy.js';
import { brandName, localeDefinitions, translateText } from './localization.js';
import { workspacePagesForLocale, workspacePath } from '../workspaceRoutes.js';
const catalogs = import.meta.glob('../locales/*.json', { eager: true, import: 'default' });
export function getWorkspaceContent(locale, page = 'home') {
  const definition = localeDefinitions.find((entry) => entry.route === locale);
  const appLocale = locale === 'en' ? 'en-US' : definition.appLocale;
  const catalog = catalogs[`../locales/${appLocale}.json`] || {};
  const t = (source) => source === 'Packaging Presets'
    ? `${catalog.Templates || translateText('Templates', locale)} · ${brandCopy[locale].editing[0]}`
    : catalog[source] || translateText(source, locale);
  const pages = workspacePagesForLocale(locale).map((entry) => ({ ...entry, label: entry.id==='director-lab'?(directorCopy(locale)[entry.label]||entry.label):t(entry.label), path: workspacePath(locale, entry.id) }));
  const current = pages.find((entry) => entry.id === page);
  if (!current) throw new Error(`Unknown workspace page ${locale}/${page}`);
  const copy = brandCopy[locale];
  const workspace = translateText('Content production workspace', locale);
  const summary = current.kind === 'image-story' ? t('围绕参考图片整理文案、编辑话题，并交接视频制作。') : current.kind === 'remix' ? t('提取口播文案，融入自己的观点，再用自己的数字人制作视频。') : current.kind === 'video-audio'
    ? t('从本地视频提取音轨，试听后下载 WAV。文件仅在当前浏览器中处理。')
    : current.kind === 'hero' ? copy.hero[1] : copy[current.kind][2];
  return { ...current, pages, workspace, summary,
    title: `${current.label} | ${brandName(locale)} · ${workspace}`,
    description: `${current.label} — ${summary}`,
    home: translateText('Home', locale), help: translateText('Help center', locale),
  };
}
