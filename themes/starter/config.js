import { siteConfig } from '@/lib/config'

/**
 * 另一个落地页主题
 */
const CONFIG = {
  // 默认只展示Logo文字，如果设置了logo图片，会在文字左侧显示图标
  STARTER_LOGO: '/logo.svg', // 普通logo图片 示例：/images/starter/logo/logo.svg
  STARTER_LOGO_WHITE: '/logo-white.svg', // 透明底浅色logo 示例： /images/starter/logo/logo-white.svg
  STARTER_LOGO_TEXT: '知行OS', // 顶部导航栏品牌文字（精简显示，避免超长标题遮挡右侧功能按钮）

  // 知识图谱开关 (专为落地页关闭，不影响博客等其他主题开启)
  STARTER_KNOWLEDGE_GRAPH_ENABLE: false,

  // MENU ， 菜单部分不在此处配置，请在Notion数据库中添加MENU

  // 英雄区块导航
  STARTER_HERO_ENABLE: true, // 开启英雄区
  STARTER_HERO_BANNER_TEXT: '', // 顶部微胶囊徽章 (留空以隐藏)
  STARTER_HERO_BADGE_TEXT: '', // 顶部微胶囊徽章兼容别名
  STARTER_HERO_TITLE_1: '知行OS', // 英雄区主标题
  STARTER_HERO_TITLE_2:
    '专为 AI 时代超级个体与知识工作者打造<br />一套基于 Notion 深度封装、陪伴终身成长的自运行数字化人生中枢', // 英雄区副标题
  STARTER_HERO_BUTTON_1_TEXT: '立即获取知行OS →', // 英雄区主转化按钮
  STARTER_HERO_BUTTON_1_URL: '#pricing', // 英雄区主转化按钮链接
  STARTER_HERO_BUTTON_2_TEXT: '探索系统全貌 ↓', // 英雄区探索按钮
  STARTER_HERO_BUTTON_2_URL: '#features', // 英雄区探索按钮链接
  STARTER_HERO_BUTTON_2_ICON: '', // 英雄区按钮2的图标，不需要则留空
  STARTER_HERO_METRICS_LIST: [
    { title: '0 碎片', desc: '一生只需这一个中枢' },
    { title: '100% 闭环', desc: '从认知输入到行动产出' },
    { title: '2~10min', desc: '每日极简微维护' },
    { title: '1人 = 1团队', desc: '一人公司的运转底座' }
  ],

  // 英雄区配图，如需隐藏，改为空值即可 ''
  STARTER_HERO_PREVIEW_IMAGE: '/images/starter/hero/hero-image.png', // 产品预览图 ，默认读取public目录下图片
  STARTER_HERO_BANNER_IMAGE: '', // hero区下方的全宽图

  // 顶部右侧导航专栏胶囊入口 JSON 一站式配置 (支持 Notion CONFIG-TABLE 动态控制)
  STARTER_NAV_BLOG_CONFIG: {
    text: '碳基玩家指北',
    url: 'https://way.one2agi.com'
  },
  STARTER_NAV_BLOG_ENABLE: true, // 兼容旧版开关
  STARTER_NAV_BLOG_TEXT: '碳基玩家指北',
  STARTER_NAV_BLOG_URL: 'https://way.one2agi.com',

  // 顶部右侧导航暗流
  STARTER_NAV_BUTTON_1_TEXT: '',
  STARTER_NAV_BUTTON_1_URL: '',

  STARTER_NAV_BUTTON_2_TEXT: '',
  STARTER_NAV_BUTTON_2_URL: '',

  // 特性区块
  STARTER_FEATURE_ENABLE: true, // 特性区块开关
  STARTER_FEATURE_TITLE: 'AI 时代 · 认知行动闭环', // 特性
  STARTER_FEATURE_TEXT_1: 'AI 时代信息早已过剩，最稀缺的是把认知转化为行动的闭环能力', // 特性
  STARTER_FEATURE_TEXT_2:
    '当别人在海量 AI 资讯中焦虑囤积，你用知行OS 将灵感与思考秒级转化为落地项目。做少而精、有结果的超级个体。', // 特性

  STARTER_FEATURE_1_TITLE_1: '弹性执行体系：大到年度战役，小到突发待办，自由按需 1~4 层伸缩', // 特性1
  STARTER_FEATURE_1_TEXT_1:
    '不逼你每件事都大动干戈。临时琐事 1 层直办，短期计划 2 层项目推进，重大攻坚才开启 3~4 层里程碑门控。按需伸缩，拒绝流程内耗。', // 特性1
  STARTER_FEATURE_1_BUTTON_TEXT: '了解弹性执行', // 特性1
  STARTER_FEATURE_1_BUTTON_URL: '#pricing', // 特性1

  STARTER_FEATURE_2_TITLE_1: '多巴胺即时反馈：做完任务当场“爆金币”，击碎拖延', // 特性2
  STARTER_FEATURE_2_TEXT_1:
    '告别苦行僧式自律。完成待办自动注入 EXP 与奖励代币，兑换现实犒劳，让每一次行动都轻巧有趣、正向循环。', // 特性2
  STARTER_FEATURE_2_BUTTON_TEXT: '了解游戏化机制', // 特性2
  STARTER_FEATURE_2_BUTTON_URL: '#pricing', // 特性2

  STARTER_FEATURE_3_TITLE_1: '活水第二大脑：从信息死水，到真正支撑行动的知识资产', // 特性3
  STARTER_FEATURE_3_TEXT_1:
    '基于 PARA 架构与卡片盒双链网状咬合。闪念速记、手写笔记、微信划线与项目领域深度互联，让知识真正流动起来。', // 特性3
  STARTER_FEATURE_3_BUTTON_TEXT: '探索活水第二大脑', // 特性3
  STARTER_FEATURE_3_BUTTON_URL: '#pricing', // 特性3

  STARTER_FEATURE_4_TITLE_1: '告别数字碎片化：把散落的人生，拼成一张完整地图', // 特性4
  STARTER_FEATURE_4_TEXT_1:
    '告别各类孤岛软件间的来回搬运与割裂。目标行动、知识库、成就奖励、时间复盘与习惯健康 5 大支柱有机共生，构建陪伴终身的人生地图。', // 特性4
  STARTER_FEATURE_4_BUTTON_TEXT: '拥有全景人生中枢', // 特性4
  STARTER_FEATURE_4_BUTTON_URL: '#pricing', // 特性4

  // 首页系统架构与核心模块解剖 (低摩擦与自运行长跑)
  STARTER_MODULES_ENABLE: true, // 核心模块区块开关
  STARTER_MODULES_BADGE: '多端协同 · 专境专用',
  STARTER_MODULES_TITLE: '3 大场景工作台：无论身在何处，永远只看当下所需',
  STARTER_MODULES_DESCRIPTION:
    '桌面全景指挥、手机轻量随身、专注模式屏蔽干扰。同一套底层体系，按场景随时无缝切换。',

  // 首页ABOUT区块
  STARTER_ABOUT_ENABLE: false, // ABOUT区块开关 (已移除冗余关于模块，保持极简转化流)
  STARTER_ABOUT_TITLE: '创作者手记：为什么市面上 99% 的模板，买回去都会吃灰？',
  STARTER_ABOUT_TEXT:
    '在搭建知行OS之前，我也曾下载过 50+ 个免费模板、买了上百本书，但最后全部陷入“疯狂收集、机械填表、3天放弃”的内耗死循环。<br /><br />普通模板往往是“静态记事本”，缺乏动力机制与自动化。知行OS 专为极简执行重构：<b>每天仅需 2~10 分钟微维护</b>，依靠多巴胺游戏化反馈自运行，构建可持续陪伴终身的数字化中枢。',
  STARTER_ABOUT_BUTTON_TEXT: '探索设计哲学',
  STARTER_ABOUT_BUTTON_URL: '#features',
  STARTER_ABOUT_IMAGE_1: '/images/starter/about/about-image-01.jpg',
  STARTER_ABOUT_IMAGE_2: '/images/starter/about/about-image-02.jpg',
  STARTER_ABOUT_TIPS_1: '3min',
  STARTER_ABOUT_TIPS_2: '每日极简微维护',
  STARTER_ABOUT_TIPS_3: '拒绝填表负担',

  // 首页价格区块
  STARTER_PRICING_ENABLE: true, // 价格区块开关
  STARTER_PRICING_TITLE: '一次投资 · 终身受益的人生资产',
  STARTER_PRICING_TEXT_1: '选择最适合您的知行OS权益',
  STARTER_PRICING_TEXT_2: '',

  STARTER_PRICING_1_TITLE: '行动先锋版',
  STARTER_PRICING_1_PRICE: '279',
  STARTER_PRICING_1_USD_PRICE: '89',
  STARTER_PRICING_1_PRICE_CURRENCY: '¥',
  STARTER_PRICING_1_PRICE_PERIOD: '终身买断',
  STARTER_PRICING_1_HEADER: '适合快速理清个人生活秩序的行动者',
  STARTER_PRICING_1_FEATURES:
    '✔ 知行OS 核心模板完整版,✔ 15分钟图文与视频教程,✔ 持续更新实战工作流案例,✕ 官方专属答疑交流社群,✕ 永久多应用自动化同步支持,✕ 持续更新附赠知行OS Agent Skill,✕ 终身大版本免费升级,✕ 1v1 专属工作台定制指导', // 英文逗号隔开
  STARTER_PRICING_1_BUTTON_TEXT: '立即购买',
  STARTER_PRICING_1_BUTTON_URL:
    'https://tangly1024.lemonsqueezy.com/checkout/buy/c1a38a65-362e-44c5-8065-733fee39eb54',

  STARTER_PRICING_2_TAG: '90% 超级个体的首选',
  STARTER_PRICING_2_TITLE: '超级个体版',
  STARTER_PRICING_2_PRICE: '319',
  STARTER_PRICING_2_USD_PRICE: '119',
  STARTER_PRICING_2_PRICE_CURRENCY: '¥',
  STARTER_PRICING_2_PRICE_PERIOD: '终身买断',
  STARTER_PRICING_2_HEADER: '打造自运行的个人数字化人生中枢',
  STARTER_PRICING_2_FEATURES:
    '✔ 先锋版全部交付内容,✔ 官方专属答疑交流社群,✔ 永久多应用自动化同步支持,✔ 持续更新附赠知行OS Agent Skill,✕ 终身大版本免费升级,✕ 1 次免费 1v1 个人专属工作台搭建/指导', // 英文逗号隔开
  STARTER_PRICING_2_BUTTON_TEXT: '立即购买',
  STARTER_PRICING_2_BUTTON_URL:
    'https://tangly1024.lemonsqueezy.com/checkout/buy/590ad70a-c3b7-4caf-94ec-9ca27bde06d4',

  STARTER_PRICING_3_TAG: '',
  STARTER_PRICING_3_TITLE: '私享进化版',
  STARTER_PRICING_3_PRICE: '369',
  STARTER_PRICING_3_USD_PRICE: '129',
  STARTER_PRICING_3_PRICE_CURRENCY: '¥',
  STARTER_PRICING_3_PRICE_PERIOD: '终身买断',
  STARTER_PRICING_3_HEADER: '适合追求极致生产力与专属定制的进阶者',
  STARTER_PRICING_3_FEATURES:
    '✔ 超级个体版全部权益,✔ 终身大版本免费升级,✔ 1 次免费 1v1 个人专属工作台搭建/指导', // 英文逗号隔开
  STARTER_PRICING_3_BUTTON_TEXT: '立即购买',
  STARTER_PRICING_3_BUTTON_URL:
    'https://tangly1024.lemonsqueezy.com/checkout/buy/df924d66-09dc-42a4-a632-a6b0c5cc4f28',

  // 支付相关配置
  STARTER_PAYMENT_NOTIFY_URL: process.env.ZPAY_NOTIFY_URL, // 回调地址

  // 支付成功弹窗配置（仅需配置图片与描述说明，标题与状态完全自动化）
  STARTER_PAY_SUCCESS_IMAGE: '/images/starter/wechat-qr.png', // 成功弹窗展示的图片/二维码，留空 '' 则不展示图片
  STARTER_PAY_SUCCESS_NOTE: '通常 1~3 分钟内送达（如未收到请检查垃圾箱）。扫码添加微信获取售后答疑与支持。',

  // 三个档位专属描述说明（选填，未填时自动继承上方全局描述）
  STARTER_PRICING_1_PAY_SUCCESS_NOTE: '', // 基础版专属说明
  STARTER_PRICING_2_PAY_SUCCESS_NOTE: '', // 进阶版专属说明
  STARTER_PRICING_3_PAY_SUCCESS_NOTE: '', // 旗舰版专属说明

  // 用户反馈 (Testimonials)
  STARTER_TESTIMONIALS_ENABLE: true, // 用户反馈区块开关
  STARTER_TESTIMONIALS_TITLE: '',
  STARTER_TESTIMONIALS_TEXT_1: '来自用户的真实评价',
  STARTER_TESTIMONIALS_TEXT_2: '',
  STARTER_TESTIMONIALS_STAR_ICON: '/images/starter/testimonials/icon-star.svg', // 评分图标

  STARTER_TESTIMONIALS_ITEMS: [
    {
      STARTER_TESTIMONIALS_ITEM_TEXT:
        '在 AI 时代算力和工具满天飞，真正稀缺的是你个人的上下文资产。知行OS 帮我把微信读书、网页灵感和 AI 方案全部收拢到底座里，合上书直接自动归档，每天对着主控台调遣，才真正体会到一人顶一个团队。',
      STARTER_TESTIMONIALS_ITEM_AVATAR:
        '/images/starter/testimonials/avatar-1.jpg',
      STARTER_TESTIMONIALS_ITEM_NICKNAME: 'Kaito (出海中)',
      STARTER_TESTIMONIALS_ITEM_URL: '#pricing'
    },
    {
      STARTER_TESTIMONIALS_ITEM_TEXT:
        '最治愈我的是它的“不逼人”。临时冒出的琐事随手记下直接打勾，只有正经项目才展开拆解。哪怕今天状态不好只勾了一个待办，系统也不会给你一堆红字压力，是在适应我的节奏，而不是逼我给模板打工。',
      STARTER_TESTIMONIALS_ITEM_AVATAR:
        '/images/starter/testimonials/avatar-2.jpg',
      STARTER_TESTIMONIALS_ITEM_NICKNAME: '林深时见鹿',
      STARTER_TESTIMONIALS_ITEM_URL: '#pricing'
    },
    {
      STARTER_TESTIMONIALS_ITEM_TEXT:
        '重度拖延症实名吹爆这个爆金币机制！以前看着长清单只想刷手机，现在把大目标拆成小任务，做完一个就看到金币到账。上周搞定一份大策划，在心愿商店兑换了一顿想吃很久的烤肉，把痛苦自律变成了玩游戏。',
      STARTER_TESTIMONIALS_ITEM_AVATAR:
        '/images/starter/testimonials/avatar-3.jpg',
      STARTER_TESTIMONIALS_ITEM_NICKNAME: '不喝奶茶的橙子',
      STARTER_TESTIMONIALS_ITEM_URL: '#pricing'
    },
    {
      STARTER_TESTIMONIALS_ITEM_TEXT:
        '最惊艳我的是日志模块的时间轴联动。每天零散随手记的两句心得与待办，周末打开周复盘发现系统全自动汇总好了，不用自己翻聊天记录拼凑。第一次发现写日志不用硬憋字，每天 2 分钟就能轻松完成高质量复盘。',
      STARTER_TESTIMONIALS_ITEM_AVATAR:
        '/images/starter/testimonials/avatar-4.jpg',
      STARTER_TESTIMONIALS_ITEM_NICKNAME: '沉思的木木',
      STARTER_TESTIMONIALS_ITEM_URL: '#pricing'
    },
    {
      STARTER_TESTIMONIALS_ITEM_TEXT:
        '只有自己搭过系统的人，才知道这套底层咬合得有多舒服。以前我自己写公式连数据库，最后页面卡得滑不动还天天报错。知行OS 几万字内容塞进去依然秒开，第一次体会到花钱买别人几千小时沉淀的解脱感。',
      STARTER_TESTIMONIALS_ITEM_AVATAR:
        '/images/starter/testimonials/avatar-5.jpg',
      STARTER_TESTIMONIALS_ITEM_NICKNAME: '野原新之助本助',
      STARTER_TESTIMONIALS_ITEM_URL: '#pricing'
    },
    {
      STARTER_TESTIMONIALS_ITEM_TEXT:
        '作为多项目并行的自由职业者，最怕在十几个软件里来回倒腾。知行OS 把项目、输入和财务全穿透在同一个中枢里，早晨花 3 分钟定锚今日三件事，下班关电脑心里特别踏实，对自己的生活和工作节奏有了绝对掌控感。',
      STARTER_TESTIMONIALS_ITEM_AVATAR:
        '/images/starter/testimonials/avatar-6.jpg',
      STARTER_TESTIMONIALS_ITEM_NICKNAME: 'Sora_喵',
      STARTER_TESTIMONIALS_ITEM_URL: '#pricing'
    }
  ],
  STARTER_TESTIMONIALS_LIST: null, // 支持在 Notion 中以 JSON 格式动态配置真实评价

  //   FAQ 常见问题模块
  STARTER_FAQ_ENABLE: true, // 常见问题模块开关
  STARTER_FAQ_TITLE: '常见疑问与安心保障',
  STARTER_FAQ_TEXT_1: '购买与使用前，您可能关心的所有问题',
  STARTER_FAQ_TEXT_2: '15分钟速通、零基础可用、数据100%私密与终身正版保障',
  STARTER_FAQ_SUPPORT_TEXT: '还有其他疑问？欢迎关注公众号或添加交流群进行咨询。',
  STARTER_FAQ_LIST: null, // 支持在 Notion 中以 JSON 格式配置全部 Q&A 手风琴问答库

  // 优惠与青年启航计划配置（支持 Notion CONFIG-TABLE 以 JSON 格式一站式动态配置）
  // 示例格式: {"code":"SDFASF","amount":30,"studentNote":"在校学生可私发微信公众号「FAIZE-WY」发送【学生证动态拍摄】人工审核获取专属码"}
  STARTER_DISCOUNT_CONFIG: null, // JSON 统一配置（优先读取）
  STARTER_DISCOUNT_BANNER: null, // 兼容别名
  STARTER_DISCOUNT_CODE: '', // 兼容独立配置：当前生效的限时优惠码，如 'SDFASF'（留空则不展示限时码）
  STARTER_DISCOUNT_AMOUNT: '30', // 兼容独立配置：优惠金额，如 '30'（渲染为 立减 ¥30）
  STARTER_STUDENT_DISCOUNT_ENABLE: true, // 兼容独立配置：青年启航计划提示开关
  STARTER_STUDENT_DISCOUNT_AMOUNT: '80', // 兼容独立配置：青年启航优惠金额（渲染为 立减 ¥80）
  STARTER_STUDENT_DISCOUNT_URL: 'https://way.one2agi.com/xsrz', // 青年启航认证流程跳转链接
  STARTER_STUDENT_DISCOUNT_BUTTON_TEXT: '查看认证流程', // 青年启航跳转按钮文字
  STARTER_STUDENT_DISCOUNT_NOTE: '认证获取一次性专属优惠码', // 兼容独立配置：青年启航提示文案

  // 团队成员区块
  STARTER_TEAM_ENABLE: false, // 团队成员区块开关
  STARTER_TEAM_TITLE: '架构师与研发团队',
  STARTER_TEAM_TEXT_1: '由长期主义极客与生产力专家打造',
  STARTER_TEAM_TEXT_2:
    '专注于个人数字化操作系统（Personal Life OS）、自动化管线与 AI 赋能的深度研究',

  STARTER_TEAM_ITEMS: [
    {
      STARTER_TEAM_ITEM_AVATAR:
        'https://www.notion.so/image/https%3A%2F%2Fs3-us-west-2.amazonaws.com%2Fsecure.notion-static.com%2Fa06c61bb-980e-4180-bc18-c15f92c78bb4%2Ftangly1024.jpg?table=collection&id=8e7acf17-de09-4fa1-abde-b5b80ad4a813&t=8e7acf17-de09-4fa1-abde-b5b80ad4a813&width=100&cache=v2',
      STARTER_TEAM_ITEM_NICKNAME: 'Tangly1024',
      STARTER_TEAM_ITEM_DESCRIPTION: '知行OS 首席架构师 · 全栈开发者'
    },
    {
      STARTER_TEAM_ITEM_AVATAR:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
      STARTER_TEAM_ITEM_NICKNAME: '碳基玩家',
      STARTER_TEAM_ITEM_DESCRIPTION: '超级个体 · 数字化生产力研究员'
    }
  ],

  // 博客文章区块
  STARTER_BLOG_ENABLE: false, // 首页博文区块开关 (已根据要求关闭)
  STARTER_BLOG_TITLE: '知行思考与生产力专栏',
  STARTER_BLOG_COUNT: 3, // 首页博文区块默认展示前3篇文章
  STARTER_BLOG_TEXT_1: '最新深度长文',
  STARTER_BLOG_TEXT_2:
    '分享个人数字化系统构建、超级个体工作流、AI Agent 协同与认知升级经验',

  // 联系模块
  STARTER_CONTACT_ENABLE: false, // 联系模块开关
  STARTER_CONTACT_TITLE: '联系我们',
  STARTER_CONTACT_TEXT: '有任何售前疑问、定制需求或商务合作，欢迎随时联络',
  STARTER_CONTACT_LOCATION_TITLE: '创作者所在地',
  STARTER_CONTACT_LOCATION_TEXT: '中国 · 深圳 / 杭州',
  STARTER_CONTACT_EMAIL_TITLE: '售前与售后咨询微信',
  STARTER_CONTACT_EMAIL_TEXT: '添加微信：zhixing-os（备注：知行OS咨询）',

  // 嵌入外部表单
  STARTER_CONTACT_MSG_EXTERNAL_URL: '',

  // 右侧悬浮快速购买按钮 (Sticky Floating Buy CTA)
  STARTER_FLOATING_BUY_BUTTON_ENABLE: true, // 悬浮购买按钮开关
  STARTER_FLOATING_BUY_BUTTON_TEXT: '立即获取', // 悬浮按钮文字
  STARTER_FLOATING_BUY_BUTTON_URL: '#pricing', // 点击跳转锚点

  // 右侧悬浮预览系统按钮 (Sticky Floating Preview CTA)
  STARTER_FLOATING_PREVIEW_BUTTON_ENABLE: true, // 悬浮预览按钮开关
  STARTER_FLOATING_PREVIEW_BUTTON_TEXT: "预览'知行OS'", // 悬浮预览按钮文字
  STARTER_FLOATING_PREVIEW_BUTTON_URL:
    process.env.NEXT_PUBLIC_STARTER_PREVIEW_URL ||
    process.env.NEXT_PUBLIC_STARTER_FLOATING_PREVIEW_URL ||
    'https://one2agi.notion.site/OS-0cf4f4cfc8e283768ebf81f1d7caec40?source=copy_link', // 预览跳转链接

  // 合作伙伴与生态扩展
  STARTER_BRANDS_ENABLE: true, // 合作伙伴开关
  STARTER_BRANDS_TITLE: '打通多端零散信息，构建无缝自运行的个人中枢',
  STARTER_BRANDS: [],

  STARTER_FOOTER_SLOGAN: '知行合一 · 专为超级个体与认知行动派打造的数字化人生操作系统。',

  // 页脚三列菜单组
  STARTER_FOOTER_LINK_GROUP: [
    {
      TITLE: '关于系统',
      LINK_GROUP: [
        { TITLE: '系统首页', URL: '/#home' },
        { TITLE: '核心架构', URL: '/#features' },
        { TITLE: '5 大系统', URL: '/#modules' },
        { TITLE: '方案定价', URL: '/#pricing' }
      ]
    },
    {
      TITLE: '核心价值',
      LINK_GROUP: [
        { TITLE: '拒绝假忙闭环', URL: '/#features' },
        { TITLE: '一生单一中枢', URL: '/#features' },
        { TITLE: '微信读书全自动', URL: '/#features' },
        { TITLE: '多巴胺爆金币激励', URL: '/#features' }
      ]
    },
    {
      TITLE: '服务与保障',
      LINK_GROUP: [
        { TITLE: '常见问题解答', URL: '/#faq' },
        { TITLE: '数字资产购买须知', URL: '/#faq' },
        { TITLE: '终身免费版本迭代', URL: '/#pricing' },
        { TITLE: '微信私享交流社群', URL: '/#contact' }
      ]
    }
  ],

  STARTER_FOOTER_BLOG_LATEST_TITLE: '最新文章',

  STARTER_FOOTER_PRIVACY_POLICY_TEXT: '隐私政策',
  STARTER_FOOTER_PRIVACY_POLICY_URL: '/privacy-policy',

  STARTER_FOOTER_PRIVACY_LEGAL_NOTICE_TEXT: '法律声明',
  STARTER_FOOTER_PRIVACY_LEGAL_NOTICE_URL: '/legacy-notice',

  STARTER_FOOTER_PRIVACY_TERMS_OF_SERVICE_TEXT: '服务协议',
  STARTER_FOOTER_PRIVACY_TERMS_OF_SERVICE_URL: '/terms-of-use',

  // 产品导航配置（支持在 Notion CONFIG-TABLE 中填入完整外部链接或文章路由）
  STARTER_FOOTER_PRODUCT_FEATURES_TEXT: '功能',
  STARTER_FOOTER_PRODUCT_FEATURES_URL: '#features',
  STARTER_FOOTER_PRODUCT_FAQ_TEXT: '常见问题',
  STARTER_FOOTER_PRODUCT_FAQ_URL: '#faq',
  STARTER_FOOTER_PRODUCT_BLOG_TEXT: '碳基玩家指北',
  STARTER_FOOTER_PRODUCT_BLOG_DESC: '专为 AI 时代个体打造的成长与生产力深度专栏。',
  STARTER_FOOTER_PRODUCT_BLOG_URL: 'https://way.one2agi.com',

  // 404页面的提示语
  STARTER_404_TITLE: '页面未找到',
  STARTER_404_TEXT: '抱歉，您访问的页面不存在或已被移除。',
  STARTER_404_BACK: '回到知行OS主页',

  // 页面底部的行动呼吁模块 (已关闭，通过常驻悬浮买断按钮保持页面极简高级)
  STARTER_CTA_ENABLE: false,
  STARTER_CTA_TITLE: '投资一套能陪伴你长期成长的人生操作系统',
  STARTER_CTA_TITLE_2: '一次买断，终身受益。从今天开始，告别精神内耗与混乱假忙。',
  STARTER_CTA_DESCRIPTION:
    '停止在碎片化的笔记与任务软件间反复横跳。一次买断，获得 22 库全景网状架构、1~4层弹性执行体系与终身免费更新。',
  STARTER_CTA_BUTTON: true, // 是否显示按钮
  STARTER_CTA_BUTTON_URL: '#pricing',
  STARTER_CTA_BUTTON_TEXT: '立即获取知行OS →',

  STARTER_POST_REDIRECT_ENABLE: false, // 关闭重定向到外部
  STARTER_POST_REDIRECT_URL: '',
  STARTER_NEWSLETTER: false,
  STARTER_COMMENT_ENABLE: false, // 落地页商业主题默认关闭评论区，不影响way内容站
  STARTER_SHARE_BAR_ENABLE: false // 落地页商业主题默认关闭分享栏
}

export const starterConfig = (key, defaultVal = null, extendConfig = null) =>
  siteConfig(key, defaultVal, extendConfig || CONFIG)

export default CONFIG
