import { solutionSlugs } from '../src/site/solution-content.js';
import fs from 'node:fs';
import path from 'node:path';
import { supportedLocales, localeMeta } from '../src/site/localization.js';
import { workspacePagesForLocale, workspacePath } from '../src/workspaceRoutes.js';
import { defaultSeoLocale, getSeoMetadata, indexableLocales } from '../src/site/seo.js';
import { BAIDU_SITE_VERIFICATION, DEFAULT_SITE_URL, GOOGLE_SITE_VERIFICATION } from '../src/site/site-config.js';

const distDir = path.resolve('dist');
const errors = [];

const htmlFiles = fs.readdirSync(distDir, { recursive: true })
  .filter((file) => file.endsWith('.html'))
  .map((file) => String(file).split(path.sep).join('/'));

const publicFiles = htmlFiles.filter((file) => file !== 'index.html' && !file.startsWith('app/'));
const canonicalByFile = new Map();

function match(html, pattern) {
  return html.match(pattern)?.[1] || '';
}

for (const file of publicFiles) {
  const html = fs.readFileSync(path.join(distDir, file), 'utf8');
  const [locale, ...rest] = file.split('/');
  const slugParts = rest.slice(0, -1);
  const slugPath = slugParts.length > 0 ? `${slugParts.join('/')}/` : '';
  if (locale === 'zh-cn' && solutionSlugs.includes(slugParts.join('/'))) {
    const main = match(html, /<main\b[^>]*>([\s\S]*?)<\/main>/i);
    const headline = match(main, /<h1\b[^>]*>(.*?)<\/h1>/i);
    const action = match(main, /<a class="primary-cta" href="([^"]+)"/i);
    if (!/\p{Script=Han}/u.test(headline) || !action.startsWith('/app/zh-cn/')) {
      errors.push(file + ': expected Chinese headline and localized workspace link');
    }
    if ((main.match(/\p{Script=Han}/gu) || []).length < 120) errors.push(file + ': Chinese solution body missing');
  }
  const shouldIndex = indexableLocales.includes(locale);
  const robots = match(html, /<meta name="robots" content="([^"]+)">/i);
  const keywords = match(html, /<meta name="keywords" content="([^"]+)">/i);
  const googleVerification = match(html, /<meta name="google-site-verification" content="([^"]+)">/i);
  const canonical = match(html, /<link rel="canonical" href="([^"]+)">/i);
  const hreflangs = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/gi)]
    .map((entry) => ({ code: entry[1], href: entry[2] }));

  if (!canonical) errors.push(`${file}: missing canonical URL`);
  if (googleVerification !== GOOGLE_SITE_VERIFICATION) errors.push(`${file}: missing Google site verification`);
  if (slugParts.length === 0 && match(html, /<meta name="baidu-site-verification" content="([^"]+)">/i) !== BAIDU_SITE_VERIFICATION) errors.push(`${file}: missing Baidu site verification`);
  canonicalByFile.set(file, canonical);

  if (shouldIndex) {
    const researchedSeo = getSeoMetadata(locale, slugParts.join('/'));
    if (researchedSeo.keywords.length > 0) {
      const expectedKeywords = researchedSeo.keywords.join(', ');
      if (keywords !== expectedKeywords) errors.push(`${file}: researched SEO keywords are missing or stale`);
      if (!html.includes(`\"keywords\":\"${expectedKeywords}\"`)) errors.push(`${file}: structured data is missing researched SEO keywords`);
    }

    if (!robots.includes('index') || robots.includes('noindex')) {
      errors.push(`${file}: indexable locale does not use an index robots directive`);
    }
    if (!robots.includes('max-snippet:-1') || !robots.includes('max-video-preview:-1')) {
      errors.push(`${file}: indexable locale must allow full text and video previews`);
    }
    if (slugParts.length > 0 && !html.includes('"@type":"BreadcrumbList"')) {
      errors.push(`${file}: public detail page is missing BreadcrumbList schema`);
    }

    const xDefault = hreflangs.find((entry) => entry.code === 'x-default');
    const expectedXDefaultPath = `/${defaultSeoLocale}/${slugPath}`;
    if (!xDefault || new URL(xDefault.href).pathname !== expectedXDefaultPath) {
      errors.push(`${file}: x-default must point to ${expectedXDefaultPath}`);
    }

    const languageAlternates = hreflangs.filter((entry) => entry.code !== 'x-default');
    if (languageAlternates.length !== indexableLocales.length) {
      errors.push(`${file}: expected ${indexableLocales.length} indexable language alternate(s)`);
    }
  } else {
    if (!robots.includes('noindex')) errors.push(`${file}: unreviewed locale must be noindex`);
    if (keywords) errors.push(`${file}: noindex locale must not publish English SEO keywords`);
    if (hreflangs.length > 0) errors.push(`${file}: noindex locale must not publish hreflang alternates`);
  }
}

const sitemap = fs.readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8');
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((entry) => entry[1]);
const sitemapDates = [...sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((entry) => entry[1]);
const expectedUrls = [...canonicalByFile.entries()]
  .filter(([file]) => indexableLocales.includes(file.split('/')[0]))
  .map(([, canonical]) => canonical)
  .sort();
const configuredOrigin = new URL(process.env.SITE_URL || DEFAULT_SITE_URL).origin;

if (expectedUrls.some((url) => new URL(url).origin !== configuredOrigin)) {
  errors.push(`canonical URLs must use the configured origin ${configuredOrigin}`);
}

if (sitemapDates.some((date) => !/^\d{4}-\d{2}-\d{2}$/.test(date))) {
  errors.push('sitemap lastmod values must use YYYY-MM-DD');
}

for (const locale of supportedLocales) {
  for (const page of workspacePagesForLocale(locale)) {
    const pathname = workspacePath(locale, page.id);
    const file = `${pathname.slice(1)}index.html`;
    if (!fs.existsSync(path.join(distDir, file))) { errors.push(`${file}: missing workspace entry`); continue; }
    const html = fs.readFileSync(path.join(distDir, file), 'utf8');
    const robots = match(html, /<meta name="robots" content="([^"]+)">/i);
    const canonical = match(html, /<link rel="canonical" href="([^"]+)">/i);
    if (!robots.includes('index') || robots.includes('noindex')) errors.push(`${file}: workspace must be indexable`);
    if (canonical !== new URL(pathname, process.env.SITE_URL || DEFAULT_SITE_URL).href) errors.push(`${file}: workspace canonical mismatch`);
    if (!html.includes('<h1') || !html.includes('"@type":"BreadcrumbList"')) errors.push(`${file}: missing public content or breadcrumbs`);
    if (!html.includes(`lang="${localeMeta[locale].hreflang}"`)) errors.push(`${file}: workspace language mismatch`);
    const alternates = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/gi)];
    const expectedLocales = supportedLocales.filter((code) => workspacePagesForLocale(code).some((entry) => entry.id === page.id));
    if (alternates.length !== expectedLocales.length + 1) errors.push(`${file}: incomplete workspace alternates`);
    for (const code of expectedLocales) {
      if (!alternates.some((entry) => entry[1] === localeMeta[code].hreflang && entry[2] === new URL(workspacePath(code, page.id), process.env.SITE_URL || DEFAULT_SITE_URL).href)) errors.push(`${file}: missing workspace alternate ${code}`);
    }
    expectedUrls.push(canonical);
  }
}
expectedUrls.sort();
if (JSON.stringify([...sitemapUrls].sort()) !== JSON.stringify(expectedUrls)) errors.push('sitemap must include all public and workspace pages');
const appHtml = fs.readFileSync(path.join(distDir, 'app/index.html'), 'utf8');
if (/<meta name="robots" content="[^"]*noindex/i.test(appHtml)) errors.push('/app/ must be indexable');

const rootHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
if (match(rootHtml, /<meta name="baidu-site-verification" content="([^"]+)">/i) !== BAIDU_SITE_VERIFICATION) errors.push('root homepage: missing Baidu site verification');

const indexNowKeyFiles = fs.readdirSync(distDir).filter((file) => /^[a-f0-9]{32}\.txt$/.test(file));
if (indexNowKeyFiles.length !== 1) {
  errors.push(`expected exactly one IndexNow key file, found ${indexNowKeyFiles.length}`);
} else {
  const keyFile = indexNowKeyFiles[0];
  const key = path.basename(keyFile, '.txt');
  if (fs.readFileSync(path.join(distDir, keyFile), 'utf8').trim() !== key) {
    errors.push('IndexNow key file contents must match its filename');
  }
}

if (errors.length > 0) {
  console.error(`SEO output check failed:\n- ${errors.join('\n- ')}`);
  process.exit(1);
}

console.log(`SEO output check passed: ${expectedUrls.length} indexable URL(s), locales: ${indexableLocales.join(', ')}.`);
