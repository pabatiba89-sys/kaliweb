import fs from 'node:fs/promises';
import { remixEnglish } from '../src/videoRemixCopy.js';
const labels = {
'en-US':'Viral Remix','zh-CN':'爆款复刻','zh-TW':'爆款復刻','es-MX':'Recrear videos','fr-FR':'Remixer une vidéo','de-DE':'Video neu gestalten','pt-PT':'Recriar vídeos','ru-RU':'Переработка видео','ar-AE':'إعادة صياغة الفيديو','it-IT':'Ricrea video','ja-JP':'動画リメイク','ko-KR':'동영상 리메이크','id-ID':'Remiks Video','vi-VN':'Tái tạo video','tr-TR':'Video Yeniden Oluşturma','nl-NL':'Video opnieuw maken','uk-UA':'Переробка відео','th-TH':'สร้างวิดีโอใหม่','pl-PL':'Przeróbka wideo','ro-RO':'Recreare video','el-GR':'Αναδημιουργία βίντεο','cs-CZ':'Přepracování videa','fi-FI':'Videon uudelleenluonti','hi-IN':'वीडियो रीमिक्स',
};
const traditional = {'AI 创作工作台':'AI 創作工作台','点击选择或拖入视频':'點擊選擇或拖入影片','更换视频':'更換影片','暂停动效':'暫停動效','开启动效':'開啟動效','可安装「社媒助手」浏览器插件，将视频下载到本地后再上传。':'可安裝「社媒助手」瀏覽器擴充功能，將影片下載至本機後再上傳。','下载浏览器插件':'下載瀏覽器擴充功能','抖音':'抖音','快手':'快手','链接提取服务':'連結擷取服務','刷新服务状态':'重新整理服務狀態','可提取':'可擷取','暂未开放':'尚未開放','等待处理':'等待處理','正在解析视频…':'正在解析影片…','提取完成':'擷取完成','正在保存校对稿…':'正在儲存校對稿…','校对稿已保存':'校對稿已儲存','校对稿已保存在本机':'校對稿已儲存在本機','保存校对稿':'儲存校對稿','刷新记录':'重新整理紀錄','正在加载记录…':'正在載入紀錄…','暂无提取记录':'尚無擷取紀錄','登录后查看提取记录':'登入後查看擷取紀錄','查看详情':'查看詳情','重新提取':'重新擷取','暂时无法连接提取服务，请刷新重试。':'暫時無法連線至擷取服務，請重新整理後再試。','服务端尚未开放链接提取，可刷新状态、上传视频或粘贴文案。':'服務端尚未開放連結擷取，可重新整理狀態、上傳影片或貼上文案。','粘贴分享链接或整段分享文字，提取后可校对并制作。':'貼上分享連結或整段分享文字，擷取後可校對並製作。','语音识别积分：':'語音辨識積分：',' / 次；改写与视频制作分别计费。':' / 次；改寫與影片製作分別計費。','链接已填回，请确认语种后重新提取。':'連結已填回，請確認語言後重新擷取。','云端记录加载失败，已保留本机记录，请刷新重试。':'雲端紀錄載入失敗，已保留本機紀錄，請重新整理後再試。','粘贴链接':'貼上連結','上传视频':'上傳影片','视频分享链接':'影片分享連結','视频语种':'影片語言','提取文案':'擷取文案','手动粘贴文案':'手動貼上文案','视频标题':'影片標題','口播文案':'口播文案','查看提取原文':'查看擷取原文','用我的智能体改写':'用我的智能體改寫','制作数字人口播':'製作數位人口播','提取记录':'擷取紀錄','继续查询':'繼續查詢','查看文案':'查看文案','提取失败':'擷取失敗','01 · 导入视频':'01 · 匯入影片','02 · 校对与制作':'02 · 校對與製作','链接提取暂未开放，可上传视频或直接粘贴文案。':'連結擷取尚未開放，可上傳影片或直接貼上文案。','提取口播文案，融入自己的观点，再用自己的数字人制作视频。':'擷取口播文案，融入自己的觀點，再用自己的數位人製作影片。'};
for (const [locale, label] of Object.entries(labels)) {
 const path = new URL(`../src/locales/${locale}.json`, import.meta.url);
 const catalog = JSON.parse(await fs.readFile(path, 'utf8'));
 for (const [key, value] of Object.entries(remixEnglish)) if (!catalog[key]) catalog[key] = locale === 'zh-CN' ? key : value;
 if (locale === 'zh-TW') Object.assign(catalog, traditional);
 catalog['Viral Remix'] = label;
 await fs.writeFile(path, JSON.stringify(catalog, null, 2) + '\n');
}
