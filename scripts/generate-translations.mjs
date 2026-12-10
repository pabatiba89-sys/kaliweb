import fs from 'node:fs/promises';
import https from 'node:https';
import { execFileSync } from 'node:child_process';
import { parse } from '@babel/parser';
import traverseModule from '@babel/traverse';
import { workspaceLocalizationOverrides } from './localization-overrides.mjs';

const traverse = traverseModule.default;
const sourcePaths = [
  new URL('../src/main.jsx', import.meta.url),
  new URL('../src/pageConfig.js', import.meta.url),
  new URL('../src/api.js', import.meta.url),
  new URL('../src/VideoRemixPage.jsx', import.meta.url),
  new URL('../src/videoRemix.js', import.meta.url),
];
const outputDirectory = new URL('../src/locales/', import.meta.url);
const localeTargets = {
  'en-US': 'en',
  'zh-CN': 'zh-Hans',
  'zh-TW': 'zh-Hant',
  'es-MX': 'es',
  'fr-FR': 'fr',
  'ru-RU': 'ru',
  'de-DE': 'de',
  'pt-PT': 'pt-pt',
  'ar-AE': 'ar',
  'it-IT': 'it',
  'ja-JP': 'ja',
  'ko-KR': 'ko',
  'id-ID': 'id',
  'vi-VN': 'vi',
  'tr-TR': 'tr',
  'nl-NL': 'nl',
  'uk-UA': 'uk',
  'th-TH': 'th',
  'pl-PL': 'pl',
  'ro-RO': 'ro',
  'el-GR': 'el',
  'cs-CZ': 'cs',
  'fi-FI': 'fi',
  'hi-IN': 'hi',
};
const localeOverrides = {
  'en-US': {
    '制作数字人': 'Creating AI-generated avatars videos',
    '消息通知': 'Notifications',
    '全部已读': 'Mark all as read',
    '登录后查看任务通知': 'Sign in to view task notifications',
    '正在同步任务进度…': 'Syncing task progress…',
    '暂无任务通知': 'No task notifications yet',
    '每分钟自动同步': 'Syncs automatically every minute',
    '开启桌面提醒': 'Enable desktop notifications',
    '桌面提醒已开启': 'Desktop notifications enabled',
    '生产预览': 'Production preview',
    '文案助手': 'Script Assistant',
    '配音': 'Voiceover',
    '套餐用量': 'Plan usage',
    '人工智能内容制作工作空间': 'AI Content Production Workspace',
    '关于我们': 'About us',
    '官方媒体': 'Official media',
    '合规': 'Compliance',
    '专项授权': 'Specific authorizations',
    '协议中心': 'Agreement center',
    '联系我们': 'Contact us',
  },
  'zh-CN': {
    'Digital Human Asset Management': '数字人资产管理',
    'Go home': '返回首页',
    'Primary navigation': '主导航',
    Collapse: '收起',
    Home: '首页',
    'Hot Trends': '热点追踪',
    'AI Assistant': 'AI 助手',
    'Video Studio': '视频工作台',
    'Asset Studio': '资产工作台',
    'Music Studio': '音乐工作台',
    'Image Studio': '图片工作台',
    Materials: '素材',
    Templates: '模板',
    Billing: '套餐',
    Settings: '设置',
    'Sign in': '登录',
    'Sign out': '退出',
    'New Video': '新建视频',
    'MAIN FLOW': '主流程',
    'HOT TOPIC TO VIDEO': '热点到视频',
    'Workflow essentials': '工作流要点',
    'CREDITS & ORDERS': '积分与订单',
    'Creator credits': '创作积分',
    'Credits & orders': '积分与订单',
    'All creation tools use one credit balance. Buy credits when you need them and review every purchase in one place.': '所有创作工具统一消耗积分。可按需购买积分，并在这里查看全部购买记录。',
    'Buy credits': '购买积分',
    Orders: '订单',
    'Credit billing': '积分与订单',
    'Sign in to view your credits and purchase orders.': '登录后查看积分余额和购买订单。',
    'Available credits': '可用积分',
    'Total credits': '累计积分',
    'Used credits': '已用积分',
    'Credit usage': '积分使用情况',
    'Credit costs': '积分消耗',
    'Credit package': '积分包',
    'How credits are used': '积分消耗规则',
    'Script generation': '文案生成',
    'Image generation': '图片生成',
    'Music generation': '音乐生成',
    'Digital human training': '数字人训练',
    'Image digital human': '图片数字人训练',
    'Voice training': '声音训练',
    'Video production': '视频制作',
    'Video cover': '视频封面',
    credit: '积分',
    credits: '积分',
    '1 credit': '1 积分',
    '2 credits': '2 积分',
    '10 credits': '10 积分',
    '200 credits': '200 积分',
    '500 credits': '500 积分',
    '1 credit / second': '1 积分 / 秒',
    'Credit packages': '积分包',
    'Trial credits': '体验积分包',
    'Starter credits': '入门积分包',
    'Standard credits': '标准积分包',
    'Professional credits': '专业积分包',
    'Enterprise credits': '企业积分包',
    'Check your credit balance, buy credit packages, and review purchase orders.': '查看积分余额、购买积分包并管理购买订单。',
    'Credit balance': '积分余额',
    'No credit packages available yet': '暂无可购买的积分包',
    'View orders': '查看订单',
    'Loading credit packages...': '正在加载积分包...',
    'About {{count}} 30-second videos': '约可制作 {{count}} 条 30 秒视频',
    'One-time credit purchase': '一次性购买积分',
    off: '优惠',
    'One-time purchase': '单次购买',
    'You save': '立省',
    Purchased: '已购买',
    'Credit packages unavailable.': '积分包暂不可用。',
    'No credit packages available yet.': '暂无可购买的积分包。',
    'Purchase orders': '购买订单',
    'Review credit purchases and payment status.': '查看积分购买记录和支付状态。',
    'Loading purchase orders...': '正在加载购买订单...',
    'Last updated': '最后更新',
    Order: '订单',
    Credits: '积分',
    Amount: '金额',
    Date: '日期',
    Status: '状态',
    'Credit purchase': '积分购买',
    Completed: '已完成',
    Pending: '待支付',
    Refunded: '已退款',
    'Purchase orders unavailable.': '购买订单暂不可用。',
    'No purchase orders yet.': '暂无购买订单。',
    'Payment successful. Your credits will update after confirmation.': '支付成功，确认后积分余额将自动更新。',
    'WeChat Mini Program': '微信小程序',
    'Continue purchase in the Mini Program': '前往小程序完成购买',
    'WeChat Mini Program code': '微信小程序码',
    'Scan with WeChat': '微信扫码',
    'Complete your purchase in the Mini Program': '请在小程序内完成积分购买',
    'Use WeChat to scan the code and select the credit package in the Mini Program.': '请使用微信扫描小程序码，并在小程序内选择需要的积分包。',
    'After payment, return here and refresh your credit balance.': '支付完成后，请返回本页面并刷新积分余额。',
    'The package and price shown in the Mini Program are final.': '实际可购买的积分包及价格以小程序内展示为准。',
    'Got it': '我知道了',
    'Payment records': '支付记录',
    'Consumption records': '消耗记录',
    'Credits and records': '积分与记录',
    'Total granted': '累计发放',
    'Total consumed': '累计消耗',
    'Total refunded': '累计退回',
    'Payment status': '支付状态',
    'Payment channel': '支付渠道',
    'All statuses': '全部状态',
    'All channels': '全部渠道',
    'WeChat Pay': '微信支付',
    'WeChat Virtual Pay': '微信虚拟支付',
    'Other payment': '其他支付',
    Package: '套餐',
    'All packages': '全部套餐',
    'Order number': '订单号',
    'Search order number': '搜索订单号',
    Filter: '筛选',
    'Loading payment records...': '正在加载支付记录...',
    'Review orders and payment status.': '查看订单与支付状态。',
    'Sign in to view your payment records.': '登录后查看支付记录。',
    'Payment records unavailable.': '支付记录暂不可用。',
    'No payment records yet.': '暂无支付记录。',
    'payment records': '条支付记录',
    'Record type': '记录类型',
    'All record types': '全部记录类型',
    'Credit granted': '积分发放',
    'Credit consumed': '积分消耗',
    'Credit refunded': '积分退回',
    'Credit changed': '积分变动',
    'Resource type': '资源类型',
    'All resources': '全部资源',
    Source: '来源',
    'All sources': '全部来源',
    'Plan purchase': '套餐购买',
    'Credit grant': '积分发放',
    'Creation consumption': '创作消耗',
    'Creation refund': '创作退回',
    'Video settlement': '视频结算',
    'Order ID': '订单 ID',
    'Filter by order ID': '按订单 ID 筛选',
    'Loading consumption records...': '正在加载消耗记录...',
    'Review every credit grant, consumption, and refund.': '查看每笔积分发放、消耗与退回。',
    'Sign in to view your consumption records.': '登录后查看消耗记录。',
    'Consumption records unavailable.': '消耗记录暂不可用。',
    'No consumption records yet.': '暂无消耗记录。',
    'credit records': '条积分记录',
    Record: '记录',
    Change: '变动',
    Balance: '余额',
    Previous: '上一页',
    Page: '第',
    Next: '下一页',
    'View details': '查看详情',
    'Payment record': '支付记录',
    'Consumption record': '消耗记录',
    'Record details': '记录详情',
    'Loading record details...': '正在加载记录详情...',
    'Record details unavailable.': '记录详情暂不可用。',
    'Created at': '创建时间',
    'Paid at': '支付时间',
    'Transaction number': '交易号',
    'Refund amount': '退款金额',
    'Refunded at': '退款时间',
    'Refund status': '退款状态',
    'Refund under review': '退款审核中',
    'Refund rejected': '退款已拒绝',
    'No refund requested': '未申请退款',
    'Refund requested at': '退款申请时间',
    'Refund reason': '退款理由',
    'Refund available until': '可申请退款至',
    'Refund requests are available within one month of payment and are reviewed before approval.': '支付后一个月内可提交退款申请，申请需审核后确认。',
    'Request refund': '申请退款',
    'Refund request period ended': '退款申请期已结束',
    'This order is outside the one-month refund request window.': '该订单已超过一个月退款申请期限。',
    'Refund request under review': '退款申请审核中',
    'We received your refund request and will review it against payment and usage records.': '退款申请已收到，我们将结合支付和使用记录进行审核。',
    'Submit refund request': '提交退款申请',
    'Maximum refundable amount:': '最大可退款金额：',
    'Reason for refund': '退款理由',
    'Tell us why you are requesting a refund.': '请填写申请退款的原因。',
    Cancel: '取消',
    Submitting: '提交中',
    'Submit application': '提交申请',
    'Enter a valid refund amount.': '请输入有效的退款金额。',
    'Refund amount cannot exceed the paid amount.': '退款金额不能超过订单实付金额。',
    'Enter a refund reason.': '请填写退款理由。',
    'Refund reason cannot exceed 500 characters.': '退款理由不能超过 500 个字符。',
    'Refund request could not be submitted.': '退款申请提交失败。',
    'Refund request submitted.': '退款申请已提交。',
    Description: '说明',
    'Credit change': '积分变动',
    'Balance after change': '变动后余额',
    'Related record': '关联记录',
    Note: '备注',
    '从热点到发布': '从热点到发布',
    '环节拆解': '环节拆解',
    '当前推进': '当前推进',
    '工作流': '工作流',
  },
  'zh-TW': {
    'Digital Human Asset Management': '數位人資產管理',
    'Go home': '返回首頁',
    'Primary navigation': '主導覽',
    Collapse: '收合',
    Home: '首頁',
    'Hot Trends': '熱點追蹤',
    'AI Assistant': 'AI 助手',
    'Video Studio': '影片工作台',
    'Asset Studio': '資產工作台',
    'Music Studio': '音樂工作台',
    'Image Studio': '圖片工作台',
    Materials: '素材',
    Templates: '範本',
    Billing: '方案與計費',
    Settings: '設定',
    'Sign in': '登入',
    'Sign out': '登出',
    'New Video': '新增影片',
    'MAIN FLOW': '主流程',
    'HOT TOPIC TO VIDEO': '熱點到影片',
    'Workflow essentials': '工作流要點',
    'CREDITS & ORDERS': '積分與訂單',
    'Creator credits': '創作積分',
    'Credits & orders': '積分與訂單',
    'All creation tools use one credit balance. Buy credits when you need them and review every purchase in one place.': '所有創作工具統一消耗積分。可按需購買積分，並在此查看全部購買記錄。',
    'Buy credits': '購買積分',
    Orders: '訂單',
    'Credit billing': '積分與訂單',
    'Sign in to view your credits and purchase orders.': '登入後查看積分餘額和購買訂單。',
    'Available credits': '可用積分',
    'Total credits': '累計積分',
    'Used credits': '已用積分',
    'Credit usage': '積分使用情況',
    'Credit costs': '積分消耗',
    'Credit package': '積分包',
    'How credits are used': '積分消耗規則',
    'Script generation': '文案生成',
    'Image generation': '圖片生成',
    'Music generation': '音樂生成',
    'Digital human training': '數位人訓練',
    'Image digital human': '圖片數位人訓練',
    'Voice training': '聲音訓練',
    'Video production': '影片製作',
    'Video cover': '影片封面',
    credit: '積分',
    credits: '積分',
    '1 credit': '1 積分',
    '2 credits': '2 積分',
    '10 credits': '10 積分',
    '200 credits': '200 積分',
    '500 credits': '500 積分',
    '1 credit / second': '1 積分 / 秒',
    'Credit packages': '積分包',
    'Trial credits': '體驗積分包',
    'Starter credits': '入門積分包',
    'Standard credits': '標準積分包',
    'Professional credits': '專業積分包',
    'Enterprise credits': '企業積分包',
    'Check your credit balance, buy credit packages, and review purchase orders.': '查看積分餘額、購買積分包並管理購買訂單。',
    'Credit balance': '積分餘額',
    'No credit packages available yet': '暫無可購買的積分包',
    'View orders': '查看訂單',
    'Loading credit packages...': '正在載入積分包...',
    'About {{count}} 30-second videos': '約可製作 {{count}} 條 30 秒影片',
    'One-time credit purchase': '一次性購買積分',
    off: '優惠',
    'One-time purchase': '單次購買',
    'You save': '現省',
    Purchased: '已購買',
    'Credit packages unavailable.': '積分包暫不可用。',
    'No credit packages available yet.': '暫無可購買的積分包。',
    'Purchase orders': '購買訂單',
    'Review credit purchases and payment status.': '查看積分購買記錄和付款狀態。',
    'Loading purchase orders...': '正在載入購買訂單...',
    'Last updated': '最後更新',
    Order: '訂單',
    Credits: '積分',
    Amount: '金額',
    Date: '日期',
    Status: '狀態',
    'Credit purchase': '積分購買',
    Completed: '已完成',
    Pending: '待付款',
    Refunded: '已退款',
    'Purchase orders unavailable.': '購買訂單暫不可用。',
    'No purchase orders yet.': '暫無購買訂單。',
    'Payment successful. Your credits will update after confirmation.': '付款成功，確認後積分餘額將自動更新。',
    'WeChat Mini Program': '微信小程式',
    'Continue purchase in the Mini Program': '前往小程式完成購買',
    'WeChat Mini Program code': '微信小程式碼',
    'Scan with WeChat': '微信掃碼',
    'Complete your purchase in the Mini Program': '請在小程式內完成積分購買',
    'Use WeChat to scan the code and select the credit package in the Mini Program.': '請使用微信掃描小程式碼，並在小程式內選擇需要的積分包。',
    'After payment, return here and refresh your credit balance.': '付款完成後，請返回本頁面並重新整理積分餘額。',
    'The package and price shown in the Mini Program are final.': '實際可購買的積分包及價格以小程式內顯示為準。',
    'Got it': '我知道了',
    'Payment records': '付款記錄',
    'Consumption records': '消耗記錄',
    'Credits and records': '積分與記錄',
    'Total granted': '累計發放',
    'Total consumed': '累計消耗',
    'Total refunded': '累計退回',
    'Payment status': '付款狀態',
    'Payment channel': '付款渠道',
    'All statuses': '全部狀態',
    'All channels': '全部渠道',
    'WeChat Pay': '微信支付',
    'WeChat Virtual Pay': '微信虛擬支付',
    'Other payment': '其他付款',
    Package: '方案',
    'All packages': '全部方案',
    'Order number': '訂單號',
    'Search order number': '搜尋訂單號',
    Filter: '篩選',
    'Loading payment records...': '正在載入付款記錄...',
    'Review orders and payment status.': '查看訂單與付款狀態。',
    'Sign in to view your payment records.': '登入後查看付款記錄。',
    'Payment records unavailable.': '付款記錄暫不可用。',
    'No payment records yet.': '暫無付款記錄。',
    'payment records': '筆付款記錄',
    'Record type': '記錄類型',
    'All record types': '全部記錄類型',
    'Credit granted': '積分發放',
    'Credit consumed': '積分消耗',
    'Credit refunded': '積分退回',
    'Credit changed': '積分變動',
    'Resource type': '資源類型',
    'All resources': '全部資源',
    Source: '來源',
    'All sources': '全部來源',
    'Plan purchase': '方案購買',
    'Credit grant': '積分發放',
    'Creation consumption': '創作消耗',
    'Creation refund': '創作退回',
    'Video settlement': '影片結算',
    'Order ID': '訂單 ID',
    'Filter by order ID': '按訂單 ID 篩選',
    'Loading consumption records...': '正在載入消耗記錄...',
    'Review every credit grant, consumption, and refund.': '查看每筆積分發放、消耗與退回。',
    'Sign in to view your consumption records.': '登入後查看消耗記錄。',
    'Consumption records unavailable.': '消耗記錄暫不可用。',
    'No consumption records yet.': '暫無消耗記錄。',
    'credit records': '筆積分記錄',
    Record: '記錄',
    Change: '變動',
    Balance: '餘額',
    Previous: '上一頁',
    Page: '第',
    Next: '下一頁',
    'View details': '查看詳情',
    'Payment record': '付款記錄',
    'Consumption record': '消耗記錄',
    'Record details': '記錄詳情',
    'Loading record details...': '正在載入記錄詳情...',
    'Record details unavailable.': '記錄詳情暫不可用。',
    'Created at': '建立時間',
    'Paid at': '付款時間',
    'Transaction number': '交易號',
    'Refund amount': '退款金額',
    'Refunded at': '退款時間',
    'Refund status': '退款狀態',
    'Refund under review': '退款審核中',
    'Refund rejected': '退款已拒絕',
    'No refund requested': '未申請退款',
    'Refund requested at': '退款申請時間',
    'Refund reason': '退款理由',
    'Refund available until': '可申請退款至',
    'Refund requests are available within one month of payment and are reviewed before approval.': '付款後一個月內可提交退款申請，申請需審核後確認。',
    'Request refund': '申請退款',
    'Refund request period ended': '退款申請期限已結束',
    'This order is outside the one-month refund request window.': '此訂單已超過一個月退款申請期限。',
    'Refund request under review': '退款申請審核中',
    'We received your refund request and will review it against payment and usage records.': '退款申請已收到，我們將結合付款和使用記錄進行審核。',
    'Submit refund request': '提交退款申請',
    'Maximum refundable amount:': '最高可退款金額：',
    'Reason for refund': '退款理由',
    'Tell us why you are requesting a refund.': '請填寫申請退款的原因。',
    Cancel: '取消',
    Submitting: '提交中',
    'Submit application': '提交申請',
    'Enter a valid refund amount.': '請輸入有效的退款金額。',
    'Refund amount cannot exceed the paid amount.': '退款金額不能超過訂單實付金額。',
    'Enter a refund reason.': '請填寫退款理由。',
    'Refund reason cannot exceed 500 characters.': '退款理由不能超過 500 個字元。',
    'Refund request could not be submitted.': '退款申請提交失敗。',
    'Refund request submitted.': '退款申請已提交。',
    Description: '說明',
    'Credit change': '積分變動',
    'Balance after change': '變動後餘額',
    'Related record': '關聯記錄',
    Note: '備註',
    '从热点到发布': '從熱點到發佈',
    '环节拆解': '環節拆解',
    '当前推进': '目前推進',
    '工作流': '工作流',
  },
};

const navigationKeys = ['Home', 'Hot Trends', 'AI Assistant', 'Video Studio', 'Asset Studio', 'Music Studio', 'Image Studio', 'Materials', 'Templates', 'Billing', 'Settings', 'Sign in', 'Sign out', 'New Video', 'Collapse'];
const navigationOverrides = {
  'en-US': ['Home', 'Hot Topics', 'AI Assistant', 'Video', 'Assets', 'Music', 'Images', 'Media', 'Templates', 'Plans & billing', 'Settings', 'Sign in', 'Sign out', 'New video', 'Collapse'],
  'zh-CN': ['首页', '热点', 'AI 助手', '视频', '资产', '音乐', '图片', '素材', '模板', '套餐与账单', '设置', '登录', '退出', '新建视频', '收起'],
  'zh-TW': ['首頁', '熱點', 'AI 助手', '影片', '資產', '音樂', '圖片', '素材', '範本', '方案與帳單', '設定', '登入', '登出', '新增影片', '收合'],
  'es-MX': ['Inicio', 'Tendencias', 'Asistente de IA', 'Video', 'Recursos', 'Música', 'Imágenes', 'Contenido', 'Plantillas', 'Planes y facturación', 'Configuración', 'Iniciar sesión', 'Cerrar sesión', 'Nuevo video', 'Contraer'],
  'fr-FR': ['Accueil', 'Tendances', 'Assistant IA', 'Vidéo', 'Ressources', 'Musique', 'Images', 'Médias', 'Modèles', 'Abonnement et facturation', 'Paramètres', 'Se connecter', 'Se déconnecter', 'Nouvelle vidéo', 'Réduire'],
  'ru-RU': ['Главная', 'Тренды', 'ИИ-ассистент', 'Видео', 'Ресурсы', 'Музыка', 'Изображения', 'Медиа', 'Шаблоны', 'Тариф и оплата', 'Настройки', 'Войти', 'Выйти', 'Новое видео', 'Свернуть'],
  'de-DE': ['Startseite', 'Trends', 'KI-Assistent', 'Video', 'Assets', 'Musik', 'Bilder', 'Medien', 'Vorlagen', 'Tarif und Abrechnung', 'Einstellungen', 'Anmelden', 'Abmelden', 'Neues Video', 'Einklappen'],
  'pt-PT': ['Início', 'Tendências', 'Assistente de IA', 'Vídeo', 'Recursos', 'Música', 'Imagens', 'Multimédia', 'Modelos', 'Plano e faturação', 'Definições', 'Iniciar sessão', 'Terminar sessão', 'Novo vídeo', 'Recolher'],
  'ar-AE': ['الرئيسية', 'الرائج', 'مساعد الذكاء الاصطناعي', 'الفيديو', 'الأصول', 'الموسيقى', 'الصور', 'الوسائط', 'القوالب', 'الخطة والفوترة', 'الإعدادات', 'تسجيل الدخول', 'تسجيل الخروج', 'فيديو جديد', 'طي'],
  'it-IT': ['Home', 'Tendenze', 'Assistente IA', 'Video', 'Risorse', 'Musica', 'Immagini', 'Contenuti multimediali', 'Modelli', 'Piano e fatturazione', 'Impostazioni', 'Accedi', 'Esci', 'Nuovo video', 'Comprimi'],
  'ja-JP': ['ホーム', 'トレンド', 'AIアシスタント', '動画', 'アセット', '音楽', '画像', '素材', 'テンプレート', 'プランと請求', '設定', 'ログイン', 'ログアウト', '新規動画', '折りたたむ'],
  'ko-KR': ['홈', '트렌드', 'AI 어시스턴트', '비디오', '에셋', '음악', '이미지', '미디어', '템플릿', '요금제 및 결제', '설정', '로그인', '로그아웃', '새 비디오', '접기'],
  'id-ID': ['Beranda', 'Tren', 'Asisten AI', 'Video', 'Aset', 'Musik', 'Gambar', 'Media', 'Templat', 'Paket & Tagihan', 'Pengaturan', 'Masuk', 'Keluar', 'Video Baru', 'Ciutkan'],
  'vi-VN': ['Trang chủ', 'Xu hướng', 'Trợ lý AI', 'Video', 'Tài nguyên', 'Âm nhạc', 'Hình ảnh', 'Thư viện', 'Mẫu', 'Gói & thanh toán', 'Cài đặt', 'Đăng nhập', 'Đăng xuất', 'Video mới', 'Thu gọn'],
  'tr-TR': ['Ana Sayfa', 'Trendler', 'AI Asistanı', 'Video', 'Varlıklar', 'Müzik', 'Görseller', 'Medya', 'Şablonlar', 'Plan ve Faturalandırma', 'Ayarlar', 'Giriş yap', 'Çıkış yap', 'Yeni Video', 'Daralt'],
  'nl-NL': ['Start', 'Trends', 'AI-assistent', 'Video', 'Assets', 'Muziek', 'Afbeeldingen', 'Media', 'Sjablonen', 'Abonnement en facturering', 'Instellingen', 'Inloggen', 'Uitloggen', 'Nieuwe video', 'Inklappen'],
  'uk-UA': ['Головна', 'Тренди', 'AI-помічник', 'Відео', 'Ресурси', 'Музика', 'Зображення', 'Медіа', 'Шаблони', 'Тариф і оплата', 'Налаштування', 'Увійти', 'Вийти', 'Нове відео', 'Згорнути'],
  'th-TH': ['หน้าหลัก', 'เทรนด์ยอดนิยม', 'ผู้ช่วย AI', 'สตูดิโอวิดีโอ', 'สตูดิโอแอสเซท', 'สตูดิโอเพลง', 'สตูดิโอรูปภาพ', 'สื่อ', 'เทมเพลต', 'แพ็กเกจและการเรียกเก็บเงิน', 'การตั้งค่า', 'เข้าสู่ระบบ', 'ออกจากระบบ', 'วิดีโอใหม่', 'ย่อ'],
  'pl-PL': ['Strona główna', 'Trendy', 'Asystent AI', 'Wideo', 'Zasoby', 'Muzyka', 'Obrazy', 'Multimedia', 'Szablony', 'Plan i rozliczenia', 'Ustawienia', 'Zaloguj się', 'Wyloguj się', 'Nowe wideo', 'Zwiń'],
  'ro-RO': ['Acasă', 'Tendințe', 'Asistent AI', 'Video', 'Resurse', 'Muzică', 'Imagini', 'Conținut media', 'Șabloane', 'Plan și facturare', 'Setări', 'Autentificare', 'Deconectare', 'Videoclip nou', 'Restrânge'],
  'el-GR': ['Αρχική', 'Τάσεις', 'Βοηθός AI', 'Βίντεο', 'Πόροι', 'Μουσική', 'Εικόνες', 'Πολυμέσα', 'Πρότυπα', 'Πρόγραμμα και χρέωση', 'Ρυθμίσεις', 'Σύνδεση', 'Αποσύνδεση', 'Νέο βίντεο', 'Σύμπτυξη'],
  'cs-CZ': ['Domů', 'Trendy', 'AI asistent', 'Video', 'Prostředky', 'Hudba', 'Obrázky', 'Média', 'Šablony', 'Tarif a fakturace', 'Nastavení', 'Přihlásit se', 'Odhlásit se', 'Nové video', 'Sbalit'],
  'fi-FI': ['Etusivu', 'Trendit', 'Tekoälyavustaja', 'Video', 'Resurssit', 'Musiikki', 'Kuvat', 'Media', 'Mallit', 'Tilaus ja laskutus', 'Asetukset', 'Kirjaudu sisään', 'Kirjaudu ulos', 'Uusi video', 'Kutista'],
  'hi-IN': ['होम', 'ट्रेंड', 'AI सहायक', 'वीडियो', 'एसेट', 'संगीत', 'इमेज', 'मीडिया', 'टेमप्लेट', 'प्लान और बिलिंग', 'सेटिंग्स', 'साइन इन', 'साइन आउट', 'नया वीडियो', 'संक्षिप्त करें'],
};

Object.entries(navigationOverrides).forEach(([locale, values]) => {
  localeOverrides[locale] = {
    ...(localeOverrides[locale] || {}),
    ...Object.fromEntries(navigationKeys.map((key, index) => [key, values[index]])),
  };
});

const digitalHumanAssetManagementOverrides = {
  'en-US': 'Digital Human Asset Management',
  'zh-CN': '数字人资产管理',
  'zh-TW': '數位人資產管理',
  'es-MX': 'Gestión de activos de humanos digitales',
  'fr-FR': 'Gestion des ressources d’humains numériques',
  'ru-RU': 'Управление цифровыми аватарами',
  'de-DE': 'Verwaltung digitaler Avatare',
  'pt-PT': 'Gestão de ativos de humanos digitais',
  'ar-AE': 'إدارة أصول البشر الرقميين',
  'it-IT': 'Gestione delle risorse degli umani digitali',
  'ja-JP': 'デジタルヒューマン資産管理',
  'ko-KR': '디지털 휴먼 자산 관리',
  'id-ID': 'Pengelolaan Aset Manusia Digital',
  'vi-VN': 'Quản lý tài sản người kỹ thuật số',
  'tr-TR': 'Dijital İnsan Varlık Yönetimi',
  'nl-NL': 'Beheer van digitale menselijke assets',
  'uk-UA': 'Керування цифровими аватарами',
  'th-TH': 'การจัดการสินทรัพย์มนุษย์ดิจิทัล',
  'pl-PL': 'Zarządzanie zasobami cyfrowych postaci',
  'ro-RO': 'Gestionarea activelor umane digitale',
  'el-GR': 'Διαχείριση ψηφιακών ανθρώπινων πόρων',
  'cs-CZ': 'Správa digitálních lidských prostředků',
  'fi-FI': 'Digitaalisten ihmishahmojen hallinta',
  'hi-IN': 'डिजिटल ह्यूमन एसेट प्रबंधन',
};
Object.entries(digitalHumanAssetManagementOverrides).forEach(([locale, translation]) => {
  localeOverrides[locale] = {
    ...(localeOverrides[locale] || {}),
    'Digital Human Asset Management': translation,
  };
});

Object.entries(workspaceLocalizationOverrides).forEach(([locale, overrides]) => {
  localeOverrides[locale] = { ...(localeOverrides[locale] || {}), ...overrides };
});
localeOverrides['nl-NL'] = {
  ...(localeOverrides['nl-NL'] || {}),
  'Creator credits': 'Creatiecredits',
  Orders: 'Bestellingen',
};

const normalize = (value) => String(value || '').replace(/\s+/g, ' ').trim();
const shortUiWords = new Set(['credit', 'credits', 'off']);
const nonUiLiterals = new Set(['Enter']);
const looksUserFacing = (value) => {
  if (!value || value.length > 900 || !/[A-Za-z\u00c0-\u024f\u0370-\u03ff\u0400-\u04ff\u0600-\u06ff\u0900-\u097f\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/u.test(value)) return false;
  if (nonUiLiterals.has(value)) return false;
  if (/^(https?:|\/|mailto:|[.#][\w-]+$)/i.test(value)) return false;
  if (/^[a-z]+(?:_[a-z0-9]+){1,}$/i.test(value)) return false;
  if (/^[a-z][A-Za-z0-9]*$/.test(value) && !shortUiWords.has(value)) return false;
  if (/^[a-z][a-z0-9]*(?:-[a-z0-9]*)+$/.test(value)) return false;
  if (/^(GET|POST|PUT|DELETE|PATCH|OPTIONS|HEAD)$/i.test(value)) return false;
  if (/^[\w-]+\/(?:[\w.-]+\/)*[\w.-]+$/.test(value)) return false;
  return true;
};

const phrases = new Set();
const add = (value) => {
  const normalized = normalize(value);
  if (looksUserFacing(normalized)) phrases.add(normalized);
};

for (const sourcePath of sourcePaths) {
  const source = await fs.readFile(sourcePath, 'utf8');
  const ast = parse(source, { sourceType: 'module', plugins: ['jsx'] });
  traverse(ast, {
    JSXText(path) {
      add(path.node.value);
    },
    StringLiteral(path) {
      const parent = path.parent;
      if (parent.type === 'ImportDeclaration') return;
      if (parent.type === 'JSXAttribute' && !['placeholder', 'title', 'aria-label', 'alt'].includes(parent.name?.name)) return;
      add(path.node.value);
    },
    TemplateLiteral(path) {
      path.node.quasis.forEach((quasi) => add(quasi.value.cooked));
    },
  });
}

const texts = [...phrases].sort((a, b) => a.localeCompare(b, 'en'));
const missingOnly = process.argv.includes('--missing-only');
const changedOnly = process.argv.includes('--changed-only');
const requestedScope = process.argv.find((argument) => argument.startsWith('--scope='))?.split('=')[1];
const remixSource = await fs.readFile(new URL('../src/VideoRemixPage.jsx', import.meta.url), 'utf8') + await fs.readFile(new URL('../src/videoRemix.js', import.meta.url), 'utf8');
const translationScopes = {
  remix: new Set(texts.filter((text) => remixSource.includes(text) || ['Viral Remix', '返回爆款复刻', '参考文案已带入输入框，请确认或修改后再发送。'].includes(text))),
  credits: new Set([
    '1 credit',
    '1 credit / second',
    '10 credits',
    '2 credits',
    '200 credits',
    '500 credits',
    'All creation tools use one credit balance. Buy credits when you need them and review every purchase in one place.',
    'Amount',
    'Available credits',
    'Buy credits',
    'Check your credit balance, buy credit packages, and review purchase orders.',
    'Completed',
    'Creator credits',
    'Credits & orders',
    'credit',
    'Credit balance',
    'Credit billing',
    'Credit costs',
    'Credit package',
    'Credit packages',
    'Credit packages unavailable.',
    'Credit purchase',
    'Credit usage',
    'credits',
    'Credits',
    'CREDITS & ORDERS',
    'Date',
    'Digital human training',
    'Enterprise credits',
    'How credits are used',
    'Image digital human',
    'Image generation',
    'Loading credit packages...',
    'Loading purchase orders...',
    'Last updated',
    'Music generation',
    'No credit packages available yet',
    'No credit packages available yet.',
    'No purchase orders yet.',
    'off',
    'One-time credit purchase',
    'One-time purchase',
    'Order',
    'Orders',
    'Payment successful. Your credits will update after confirmation.',
    'Pending',
    'Professional credits',
    'Purchase orders',
    'Purchase orders unavailable.',
    'Purchased',
    'Refunded',
    'Refund available until',
    'Refund amount cannot exceed the paid amount.',
    'Refund reason',
    'Refund reason cannot exceed 500 characters.',
    'Refund request period ended',
    'Refund request could not be submitted.',
    'Refund request submitted.',
    'Refund request under review',
    'Refund requests are available within one month of payment and are reviewed before approval.',
    'Refund requested at',
    'Refund rejected',
    'Refund status',
    'Refund under review',
    'Request refund',
    'Review credit purchases and payment status.',
    'Script generation',
    'Sign in to view your credits and purchase orders.',
    'Standard credits',
    'Starter credits',
    'Status',
    'Total credits',
    'Trial credits',
    'This order is outside the one-month refund request window.',
    'Tell us why you are requesting a refund.',
    'Submit application',
    'Submit refund request',
    'Submitting',
    'Used credits',
    'Video cover',
    'Video production',
    'View orders',
    'Voice training',
    'You save',
    'We received your refund request and will review it against payment and usage records.',
    'Maximum refundable amount:',
    'Reason for refund',
    'Enter a refund reason.',
    'Enter a valid refund amount.',
    'No refund requested',
  ]),
};
if (requestedScope && !translationScopes[requestedScope]) throw new Error(`Unsupported translation scope: ${requestedScope}`);

if (process.argv.includes('--apply-overrides')) {
  await Promise.all(Object.entries(localeOverrides).map(async ([locale, overrides]) => {
    const localePath = new URL(`${locale}.json`, outputDirectory);
    const catalog = JSON.parse(await fs.readFile(localePath, 'utf8'));
    Object.assign(catalog, overrides);
    await fs.writeFile(localePath, `${JSON.stringify(catalog, null, 2)}\n`);
  }));
  console.log(`Applied curated overrides to ${Object.keys(localeOverrides).length} locale files.`);
  process.exit(0);
}

const request = (options, body = '') => new Promise((resolve, reject) => {
  const req = https.request({ ...options, rejectUnauthorized: false }, (response) => {
    const chunks = [];
    response.on('data', (chunk) => chunks.push(chunk));
    response.on('end', () => {
      const result = Buffer.concat(chunks).toString('utf8');
      if (response.statusCode >= 200 && response.statusCode < 300) resolve(result);
      else reject(new Error(`Translation request failed (${response.statusCode}): ${result.slice(0, 300)}`));
    });
  });
  req.on('error', reject);
  req.setTimeout(30000, () => req.destroy(new Error('Translation request timed out')));
  if (body) req.write(body);
  req.end();
});

const browserHeaders = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0',
};
const withRetries = async (operation, attempts = 4) => {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt < attempts - 1) await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)));
    }
  }
  throw lastError;
};
const getToken = async () => withRetries(() => request({ hostname: 'edge.microsoft.com', path: '/translate/auth', method: 'GET', headers: browserHeaders }));

const protectBrand = (text) => text
  .replaceAll('JADE ROUGE ENTERPRISES LIMITED', 'LEGAL_COMPANY_TOKEN_9841')
  .replaceAll('Kali', 'KALI_BRAND_TOKEN_9841')
  .replaceAll('Yixiu', 'YIXIU_BRAND_TOKEN_9841')
  .replaceAll('{{name}}', 'AUTH_NAME_TOKEN_9841')
  .replaceAll('{{count}}', 'CONTENT_COUNT_TOKEN_9841');
const restoreBrand = (text) => text
  .replaceAll('LEGAL_COMPANY_TOKEN_9841', 'JADE ROUGE ENTERPRISES LIMITED')
  .replaceAll('KALI_BRAND_TOKEN_9841', 'Kali')
  .replaceAll('YIXIU_BRAND_TOKEN_9841', 'Yixiu')
  .replaceAll('AUTH_NAME_TOKEN_9841', '{{name}}')
  .replaceAll('CONTENT_COUNT_TOKEN_9841', '{{count}}');

const requestedLocale = process.argv.find((argument) => argument.startsWith('--locale='))?.split('=')[1];
if (requestedLocale && !localeTargets[requestedLocale]) throw new Error(`Unsupported locale: ${requestedLocale}`);
const activeLocaleTargets = requestedLocale ? { [requestedLocale]: localeTargets[requestedLocale] } : localeTargets;
let token = await getToken();
const catalogs = Object.fromEntries(await Promise.all(Object.keys(activeLocaleTargets).map(async (locale) => {
  if (!missingOnly) return [locale, {}];
  try {
    const catalog = JSON.parse(await fs.readFile(new URL(`${locale}.json`, outputDirectory), 'utf8'));
    return [locale, catalog];
  } catch {
    return [locale, {}];
  }
})));
const changedSource = changedOnly
  ? execFileSync('git', ['diff', '--unified=0', '--', 'src/main.jsx', 'src/pageConfig.js', 'src/api.js'], { encoding: 'utf8' })
  : '';
const scopedTexts = requestedScope ? texts.filter((source) => translationScopes[requestedScope].has(source)) : texts;
const candidateTexts = changedOnly ? scopedTexts.filter((source) => changedSource.includes(source)) : scopedTexts;
const translationTexts = missingOnly
  ? candidateTexts.filter((source) => Object.keys(activeLocaleTargets).some((locale) => !catalogs[locale][source]))
  : candidateTexts;
const targetEntries = Object.entries(activeLocaleTargets);
const targetGroups = [];
for (let index = 0; index < targetEntries.length; index += 8) targetGroups.push(targetEntries.slice(index, index + 8));

const translateBatch = async (batch, group, retries = 3) => {
  const query = group.map(([, target]) => `to=${encodeURIComponent(target)}`).join('&');
  const body = JSON.stringify(batch.map((Text) => ({ Text: protectBrand(Text) })));
  try {
    const result = await request({
      hostname: 'api-edge.cognitive.microsofttranslator.com',
      path: `/translate?api-version=3.0&${query}`,
      method: 'POST',
      headers: {
        ...browserHeaders,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'Content-Length': Buffer.byteLength(body),
      },
    }, body);
    return JSON.parse(result);
  } catch (error) {
    if (retries <= 0) throw error;
    token = await getToken();
    await new Promise((resolve) => setTimeout(resolve, 350));
    return translateBatch(batch, group, retries - 1);
  }
};

const batches = [];
for (let index = 0; index < translationTexts.length; index += 80) batches.push(translationTexts.slice(index, index + 80));
let completed = 0;
for (const batch of batches) {
  for (const group of targetGroups) {
    const translatedRows = await translateBatch(batch, group);
    translatedRows.forEach((row, rowIndex) => {
      row.translations.forEach((translation) => {
        const locale = group.find(([, target]) => target.toLowerCase() === translation.to.toLowerCase())?.[0];
        const translatedText = restoreBrand(translation.text || '');
        if (
          locale
          && translatedText
          && translatedText !== batch[rowIndex]
          && (!missingOnly || !catalogs[locale][batch[rowIndex]])
        ) {
          catalogs[locale][batch[rowIndex]] = translatedText;
        }
      });
    });
    completed += 1;
    console.log(`Translated ${completed}/${batches.length * targetGroups.length} batches`);
  }
}

Object.entries(localeOverrides).forEach(([locale, overrides]) => {
  if (catalogs[locale]) Object.assign(catalogs[locale], overrides);
});
await fs.mkdir(outputDirectory, { recursive: true });
await Promise.all(Object.entries(catalogs).map(([locale, catalog]) => fs.writeFile(new URL(`${locale}.json`, outputDirectory), `${JSON.stringify(catalog, null, 2)}\n`)));
console.log(`${missingOnly ? 'Added missing translations for' : 'Generated'} ${translationTexts.length} source phrases across ${Object.keys(activeLocaleTargets).length} locale(s).`);
