import fs from 'node:fs/promises';
import { remixEnglish } from '../src/videoRemixCopy.js';
const labels = {
'en-US':'Viral Remix','zh-CN':'爆款复刻','zh-TW':'爆款復刻','es-MX':'Recrear videos','fr-FR':'Remixer une vidéo','de-DE':'Video neu gestalten','pt-PT':'Recriar vídeos','ru-RU':'Переработка видео','ar-AE':'إعادة صياغة الفيديو','it-IT':'Ricrea video','ja-JP':'動画リメイク','ko-KR':'동영상 리메이크','id-ID':'Remiks Video','vi-VN':'Tái tạo video','tr-TR':'Video Yeniden Oluşturma','nl-NL':'Video opnieuw maken','uk-UA':'Переробка відео','th-TH':'สร้างวิดีโอใหม่','pl-PL':'Przeróbka wideo','ro-RO':'Recreare video','el-GR':'Αναδημιουργία βίντεο','cs-CZ':'Přepracování videa','fi-FI':'Videon uudelleenluonti','hi-IN':'वीडियो रीमिक्स',
};
const traditional = {'粘贴链接':'貼上連結','上传视频':'上傳影片','视频分享链接':'影片分享連結','视频语种':'影片語言','提取文案':'擷取文案','手动粘贴文案':'手動貼上文案','视频标题':'影片標題','口播文案':'口播文案','查看提取原文':'查看擷取原文','用我的智能体改写':'用我的智能體改寫','制作数字人口播':'製作數位人口播','提取记录':'擷取紀錄','继续查询':'繼續查詢','查看文案':'查看文案','提取失败':'擷取失敗','01 · 导入视频':'01 · 匯入影片','02 · 校对与制作':'02 · 校對與製作','链接提取暂未开放，可上传视频或直接粘贴文案。':'連結擷取尚未開放，可上傳影片或直接貼上文案。','提取口播文案，融入自己的观点，再用自己的数字人制作视频。':'擷取口播文案，融入自己的觀點，再用自己的數位人製作影片。'};
for (const [locale, label] of Object.entries(labels)) {
 const path = new URL(`../src/locales/${locale}.json`, import.meta.url);
 const catalog = JSON.parse(await fs.readFile(path, 'utf8'));
 for (const [key, value] of Object.entries(remixEnglish)) if (!catalog[key]) catalog[key] = locale === 'zh-CN' ? key : value;
 if (locale === 'zh-TW') Object.assign(catalog, traditional);
 catalog['Viral Remix'] = label;
 await fs.writeFile(path, JSON.stringify(catalog, null, 2) + '\n');
}
