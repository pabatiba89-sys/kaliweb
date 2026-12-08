import { templateExamples } from './template-examples.js';

export const demoGroups = [
  { label: ['数字人视频', '數位人影片', 'Avatar videos'], videos: [templateExamples[0], templateExamples[2]] },
  { label: ['混剪视频', '混剪影片', 'Montage videos'], videos: [
    {
        "name": "沙龙混剪",
        "coverUrl": "https://img-vidflow.oss-cn-beijing.aliyuncs.com/video_style/2026/10/09/15/54a190a7bdbd806a95e2e297f4666acd.jpg",
        "demoUrl": "https://vod-vidflow.oss-cn-beijing.aliyuncs.com/video_style/2026/10/09/15/6c01814a7d3050c6db2c952b4ef94ee6.mp4"
    },
    {
        "name": "励志混剪",
        "coverUrl": "https://img-vidflow.oss-cn-beijing.aliyuncs.com/video_style/2026/08/11/11/b13be3b78b3d622cb4e5457294b80054.jpg",
        "demoUrl": "https://vod-vidflow.oss-cn-beijing.aliyuncs.com/video_style/2026/08/11/11/0eaf3695aef57abca161856513c7e13f.mp4"
    }
] },
];

export function demoTitle(locale) {
  return locale === 'zh-cn' ? '视频案例' : locale === 'zh-tw' ? '影片案例' : 'Video demos';
}
