const CONFIG = {
  HEO_HOME_POST_TWO_COLS: false, // 首页博客单列横卡显示（与 main 一致，兼顾右栏呼吸感）
  HEO_LOADING_COVER: true, // 页面加载的遮罩动画

  HEO_HOME_BANNER_ENABLE: false,

  HEO_SITE_CREATE_TIME: '2021-09-21', // 建站日期，用于计算网站运行的第几天

  // 首页顶部通知条滚动内容，如不需要可以留空 []
  HEO_NOTICE_BAR: [],

  // 英雄区左右侧组件颠倒位置
  HEO_HERO_REVERSE: false,
  // 博客主体区左右侧组件颠倒位置
  HEO_HERO_BODY_REVERSE: false,

  // 英雄区(首页顶部大卡)
  HEO_HERO_TITLE_1: '重组认知',
  HEO_HERO_TITLE_2: '从知道到做到',
  HEO_HERO_TITLE_3: 'WAY.ONE2AGI.COM',
  HEO_HERO_TITLE_4: '知行OS 生态',
  HEO_HERO_TITLE_5: '赋能个人成为超级个体',
  HEO_HERO_TITLE_LINK: 'https://www.one2agi.com',
  // 英雄区遮罩文字
  HEO_HERO_COVER_TITLE: '开启探索',
  HEO_HERO_BANNER_LINK: null, // 设置后 Banner 卡片跳转到此链接(留空则随机跳文章)

  // 英雄区显示三个置顶分类
  HEO_HERO_CATEGORY_1: { title: '01-认知与思维', url: '/category/01-认知与思维模型' },
  HEO_HERO_CATEGORY_2: { title: '02-AI与工作流', url: '/category/02-AI底层与工作流' },
  HEO_HERO_CATEGORY_3: { title: '03-个人成长系统', url: '/category/03-个人成长与人生OS' },

  // 英雄区右侧推荐文章标签, 例如 [推荐] , 最多六篇文章; 若留空白''，则推荐最近更新文章
  HEO_HERO_RECOMMEND_POST_TAG: '推荐',
  HEO_HERO_RECOMMEND_POST_SORT_BY_UPDATE_TIME: false, // 推荐文章排序，为`true`时将强制按最后修改时间倒序
  //   HERO_RECOMMEND_COVER: 'https://cdn.pixabay.com/photo/2015/10/30/20/13/sunrise-1014712_1280.jpg', // 英雄区右侧图片

  // 英雄区右侧推荐文章遮罩控制
  HEO_HERO_RECOMMEND_COVER_ENABLE: false, // 是否显示推荐文章遮罩图片，true显示遮罩需点击查看，false直接显示推荐文章

  // 右侧个人资料卡牌欢迎语，点击可自动切换
  HEO_INFOCARD_GREETINGS: [
    '你好！我是 FAIZ',
    '💡 重组认知，从知道到做到',
    '🤖 AI时代超级个体探索者',
    '⚙️ 打造自运行人生操作系统',
    '🏃 脚踏实地的终身行动派',
    '🧠 第二大脑与双链知识图谱'
  ],

  // 个人资料底部按钮
  HEO_INFO_CARD_URL1: '/about',
  HEO_INFO_CARD_ICON1: 'fas fa-user',
  HEO_INFO_CARD_URL2: 'https://github.com/one2agi',
  HEO_INFO_CARD_ICON2: 'fab fa-github',
  HEO_INFO_CARD_URL3: 'https://www.one2agi.com',
  HEO_INFO_CARD_TEXT3: '知行OS 官网',

  // 用户技能图标
  HEO_GROUP_ICONS: [],

  HEO_SOCIAL_CARD: false, // 是否显示右侧，点击加入社群按钮
  HEO_SOCIAL_CARD_TITLE_1: '知行OS 实践中枢',
  HEO_SOCIAL_CARD_TITLE_2: '将认知理论落地为自运行人生系统',
  HEO_SOCIAL_CARD_TITLE_3: '访问知行OS 官网',
  HEO_SOCIAL_CARD_URL: 'https://www.one2agi.com',

  // 底部统计面板文案
  HEO_POST_COUNT_TITLE: '文章数:',
  HEO_SITE_TIME_TITLE: '建站天数:',
  HEO_SITE_VISIT_TITLE: '访问量:',
  HEO_SITE_VISITOR_TITLE: '访客数:',

  // *****  以下配置无效，只是预留开发 ****
  // 菜单配置
  HEO_MENU_INDEX: true, // 显示首页
  HEO_MENU_CATEGORY: true, // 显示分类
  HEO_MENU_TAG: true, // 显示标签
  HEO_MENU_ARCHIVE: false, // 顶部归档关闭（按 Ti 要求移除）
  HEO_MENU_SEARCH: true, // 显示搜索

  HEO_POST_LIST_COVER: true, // 列表显示文章封面
  HEO_POST_LIST_COVER_HOVER_ENLARGE: false, // 列表鼠标悬停放大

  HEO_POST_LIST_COVER_DEFAULT: true, // 封面为空时用站点背景做默认封面
  HEO_POST_LIST_SUMMARY: true, // 文章摘要
  HEO_POST_LIST_PREVIEW: false, // 读取文章预览
  HEO_POST_LIST_IMG_CROSSOVER: true, // 博客列表图片左右交错

  HEO_ARTICLE_ADJACENT: true, // 显示上一篇下一篇文章推荐
  HEO_ARTICLE_COPYRIGHT: true, // 文章版权声明：true 全部显示；false 全部关闭；custom 仅填写 copyright 时显示
  HEO_ARTICLE_NOT_BY_AI: false, // 显示非AI写作
  HEO_ARTICLE_RECOMMEND: true, // 文章关联推荐

  HEO_WIDGET_LATEST_POSTS: true, // 显示最新文章卡
  HEO_WIDGET_ANALYTICS: false, // 显示统计卡
  HEO_WIDGET_TO_TOP: true,
  HEO_WIDGET_TO_COMMENT: true, // 跳到评论区
  HEO_WIDGET_DARK_MODE: true, // 夜间模式
  HEO_WIDGET_TOC: true // 移动端悬浮目录
}
export default CONFIG
