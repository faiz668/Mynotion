/**
 * 多语言字典：支持 6 种语言环境 (zh-CN, zh-TW, en, ja, ko, pt)
 */
export const LOCALES = {
  "zh-CN": {
    "header": {
      "guideTitle": "碳基玩家指北",
      "switchLang": "切换语言"
    },
    "pricing": {
      "regionCn": "🇨🇳 中国大陆 (微信支付 / CNY)",
      "regionGlobal": "🌍 国际专区 (信用卡 / USD)",
      "monthlyTab": "月度会员",
      "lifetimeTab": "永久会员版",
      "cnyCardTitle": "永久买断专业版",
      "globalPassCardTitle": "Global Pass 海外卡片",
      "cnyPeriod": "/ 终身使用 零续费",
      "cnyPeriodMonth": "/ + 30 天",
      "featuresAll": "拥有所有功能",
      "featuresDevices": "不限剪藏次数与设备",
      "featuresUpdates": "终身功能更新与技术支持",
      "featuresUpdatesMonth": "会员期功能更新与技术支持",
      "getStarted": "立即开通",
      "buyMonthlyPass": "开通月度版",
      "buyLifetimePass": "立即永久买断",
      "permanentActive": "✓ 您已是永久会员",
      "buyGlobalPass": "购买 Global Pass (Creem / Stripe)",
      "badge": "买断授权 · 终身更新",
      "popularBadge": "推荐",
      "channelWechat": "微信通道",
      "footerNotice": "支付成功后自动绑定您的 Notion 账号，无需手动输入，即刻激活永久权限。"
    },
    "cashier": {
      "titleMonth": "one2notion 月度会员",
      "titlePro": "one2notion 永久专业版",
      "badgeMonth": "月度授权 · 30天顺延",
      "badgePro": "终身授权 · 永久买断",
      "descMonth": "30 天内无限制使用全部高级剪藏功能。",
      "descPro": "一次购买，终身享有全套高级生产力特性：",
      "channelWechat": "微信支付",
      "channelCreem": "国际信用卡 / Apple Pay",
      "wechatGuarantee": "微信官方直连 · 秒级自动开通",
      "creemGuarantee": "Creem 官方直连 · 秒级自动开通",
      "popularBadge": "推荐",
      "closeAria": "关闭",
      "notionIdentityTitle": "Notion 账号专属识别",
      "boundWithExtension": "✓ 已与扩展绑定",
      "noCodeDetected": "未检测到登录码",
      "bindNotionAccountTitle": "绑定 Notion 账号",
      "browserAccountLabel": "当前浏览器登录账号",
      "openNotionLogin": "打开 notion.so 登录 / 切换 ↗",
      "emailInputLabel": "接收授权与绑定的邮箱",
      "touristEmailLabel": "接收授权的 Notion 邮箱",
      "referrerCodeTitle": "推荐人邀请码",
      "friendCodeTitle": "好友邀请码",
      "inputReferralPlaceholder": "输入邀请码 (享9折)",
      "removeReferrer": "移除推荐人",
      "referralLabel": "推荐码 / 优惠码",
      "referralApplied": "已享 9 折优惠",
      "selfReferralWarning": "无法使用自己的专属码",
      "codeFormatError": "格式为 ONE-XXXXXXXX",
      "codeNotFound": "邀请码不存在，无优惠",
      "verifying": "正在核验...",
      "autoBindNotice": "付款后权益将立即绑定至该 Notion 账号，回到插件自动生效。",
      "touristAutoBindNotice": "无需提前安装扩展。付款后在浏览器安装插件并登录该 Notion 邮箱，系统将秒级自动激活。",
      "totalPayable": "应付总计",
      "creatingOrder": "正在创建微信订单...",
      "submitWechat": "确认信息并使用微信扫码支付",
      "creatingCheckout": "正在创建安全收银会话...",
      "submitCreem": "前往安全收银台支付 (Creem)",
      "pollingBadge": "微信扫码支付",
      "pollingTitle": "请使用微信扫一扫完成支付",
      "pollingSubtitle": "支付成功后页面将自动同步并升级授权，无需手动操作",
      "qrLoading": "二维码加载中...",
      "payAmountLabel": "支付金额：",
      "bindCodeLabel": "绑定专属码:",
      "returnToEdit": "← 返回修改信息",
      "successTitleMonth": "支付成功，月度会员已开通！",
      "successTitlePro": "支付成功，已永久开通！",
      "successSubtitleMonth": "您的 Notion 账号与专属码已成功顺延 30 天会员时长",
      "successSubtitlePro": "您的 Notion 账号与专属码已升级为永久专业版",
      "authCodeLabel": "专属授权码：",
      "boundEmailLabel": "绑定 Notion 邮箱：",
      "successTipMonth": "授权已与您的 Notion 账号绑定。您可在任何安装了剪藏插件的浏览器中直接使用。",
      "successTipPro": "授权已与您的 Notion 账号永久绑定。您可在任何安装了剪藏插件的浏览器中直接使用。",
      "permanentUserBadge": "💎 您已是永久会员版",
      "permanentUserTitle": "当前 Notion 账号已激活终身买断授权",
      "permanentUserDesc": "您已拥有终身使用特权，回到扩展直接使用即可，无需重复购买。",
      "closeAndReturn": "完成并返回",
      "errorInvalidEmail": "请填写接收授权的有效邮箱",
      "errorCreateOrderFailed": "创建支付订单失败，请稍后重试",
      "errorCreateCheckoutFailed": "创建海外支付会话失败，请稍后重试",
      "errorNetwork": "网络请求失败，请检查网络连接后重试",
      "errorTimeout": "支付超时，请重新发起",
      "retry": "重试"
    },
    "hero": {
      "title1": "将网页杂乱信息",
      "title2": "炼成整齐的 Notion 数字资产",
      "subtitle": "专为知识探索者打造的轻量级浏览器扩展。智能过滤网页噪声，完美还原排版，直接将正文、行内批注与多模态内容无损存入个人 Notion 知识库。",
      "button1Text": "免费安装 Chrome 扩展",
      "button2Text": "查看买断方案",
      "disclaimer": "声明：Notion 是 Notion Labs, Inc. 的注册商标。one2notion 是独立的第三方效率工具。",
      "pill1": "0秒静默秒存 · 无需等待",
      "pill2": "S3 官方存储 · 配图永不裂开"
    },
    "features": {
      "preview": "预览",
      "badge": "全场景知识收集 · 六大核心体验",
      "title": "让网页内容井井有条地存入 Notion",
      "subtitle": "告别杂乱的复制粘贴，为您打造纯净、高效的个人第二大脑输入流。",
      "categories": [
        "深度文章与长推文",
        "邮件与发票归档",
        "图片标注与涂鸦",
        "微锚点划线批注",
        "主流视频收藏",
        "智能多场景路由"
      ],
      "items": [
        {
          "title": "网页文章与社交动态纯净收录",
          "desc": "自动过滤网页中的杂乱广告和无关边栏，完整保存 X (Twitter) 连续推文，并完美保留代码高亮与数学公式，还原最舒适的阅读排版。",
          "badge": "社交动态 + 深度文章 智能排版"
        },
        {
          "title": "邮件多轮对话整理与发票收据自动归档",
          "desc": "多轮往来邮件自动整理为清爽的折叠列表，方便随时展开查阅；智能提取账单与发票 PDF 文件，在 Notion 内直接点击即可预览，报销与财务管理更轻松。",
          "badge": "发票收据提取 + 邮件折叠排版"
        },
        {
          "title": "网页截屏标注与插图自由微调",
          "desc": "无需打开外部修图软件！插件自带图片编辑功能，支持网页截屏、框选打标、添加箭头与马赛克；正文里的配图还能随时替换或裁剪，保存到 Notion 永久清晰有效。",
          "badge": "内置 Markup Studio · 告别第三方工具"
        },
        {
          "title": "独创微锚点防打扰高亮 · 原位贴近原句批注",
          "desc": "告别传统插件划词即跳大弹窗、遮挡文字与阻碍复制的痛点。独创 24px 微锚点让阅读心流毫无打扰；随手记下的灵感直贴原句旁，入库自动转化为 Notion 原生悬浮批注，还原纸质书般沉浸精读体验。",
          "badge": "24px 极简微锚点 · 沉浸精读不打扰"
        },
        {
          "title": "主流视频直接在 Notion 里播放与封面定制",
          "desc": "支持 B站、YouTube、抖音等主流视频一键收藏。在 Notion 页面内直接点击即可全屏播放，无需跳回原网页；还能自动提取高清大图作为页面顶部封面。",
          "badge": "Notion 内部直接播放 + 封面定制"
        },
        {
          "title": "5 大场景智能分流目标库 · 零手动切换省心归档",
          "desc": "彻底告别每次剪藏在长列表中反复翻找数据库的繁琐。文章自动入知识库、视频入影音室、邮件入账本，开箱即用免手动选库；更可毫秒级同步目标库分类属性与排版模板，标准化沉淀个人数字资产。",
          "badge": "5 大场景自动路由 + 属性模板秒同步"
        }
      ],
      "bentoBadge": "细节体验 · 贴心设计",
      "bentoTitle": "不仅功能强大，用起来更顺手",
      "bentoSubtitle": "每个细节都为提升您的日常生产力而设计。",
      "bentoItems": [
        {
          "title": "一秒保存，无需等待",
          "desc": "点击保存后弹窗立即关闭，上传与排版在后台自动完成，完全不打断您当前的阅读和工作。"
        },
        {
          "title": "直接套用 Notion 页面模板",
          "desc": "自动读取您 Notion 数据库里的预设模板，一键套用格式和默认属性，省去重复调整的时间。"
        },
        {
          "title": "最近 10 条历史快速回溯",
          "desc": "本地自动记录最近 10 条剪藏历史，一键快速跳转回溯或重新打开历史页面，信息永不迷路。"
        },
        {
          "title": "跨工作区多账号防串台",
          "desc": "智能识别当前活跃的私人与企业 Notion 工作区，自动隔离目标库，杜绝存错账号与误操作。"
        }
      ]
    },
    "comparison": {
      "badge": "功能实测 · 拒绝信息差",
      "title": "剪藏产品对比",
      "subtitle": "告别排版错乱、图片失效与昂贵订阅，一目了然看清各款工具的体验与能力差异。",
      "scenarioCol": "真实使用场景与效果",
      "one2notionBadge": "新一代原生",
      "saveToNotionSub": "传统插件",
      "readwiseSub": "稍后读中转",
      "officialClipper": "Notion 官方",
      "officialSub": "基础收藏",
      "rows": [
        {
          "name": "保存无需等待（可自定义快捷键）",
          "desc": "按键即存即走，弹窗瞬间关闭，后台静默上传，支持自定义全局热键",
          "one2notion": {
            "status": "supported",
            "note": "秒存即走"
          },
          "official": {
            "status": "partial",
            "note": "前台等待转圈"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "前台同步等待"
          },
          "readwise": {
            "status": "partial",
            "note": "存入中转软件"
          }
        },
        {
          "name": "划线想法贴在原句旁",
          "desc": "保留上下文，笔记直接浮在原句旁边，不堆在文末",
          "one2notion": {
            "status": "supported",
            "note": "原位行内批注"
          },
          "official": {
            "status": "unsupported",
            "note": "无划线功能"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "堆在文章末尾"
          },
          "readwise": {
            "status": "partial",
            "note": "导出为独立单表"
          }
        },
        {
          "name": "笔记配图永久有效",
          "desc": "即使原网页删文或开启防盗链，笔记配图也永不裂开",
          "one2notion": {
            "status": "supported",
            "note": "官方永久存储"
          },
          "official": {
            "status": "partial",
            "note": "外链易成破图"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "免费版外链易裂"
          },
          "readwise": {
            "status": "supported",
            "note": "阅读器内永久"
          }
        },
        {
          "name": "截图标注与一键打码",
          "desc": "截完图直接画红框、打马赛克脱敏，无需切外部修图软件",
          "one2notion": {
            "status": "supported",
            "note": "自带画框打码"
          },
          "official": {
            "status": "unsupported",
            "note": "无截图工具"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "仅基础原图"
          },
          "readwise": {
            "status": "unsupported",
            "note": "无截图工具"
          }
        },
        {
          "name": "自带页面模板直接套用",
          "desc": "连同你精心设计的排版模板一起存入，省去二次调格式",
          "one2notion": {
            "status": "supported",
            "note": "自动继承模板"
          },
          "official": {
            "status": "unsupported",
            "note": "仅能改标题"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "仅能填表单"
          },
          "readwise": {
            "status": "unsupported",
            "note": "仅存一张固定表"
          }
        },
        {
          "name": "邮件多轮回复按人折叠",
          "desc": "一封邮件多轮往来按人整齐折叠，谁说了什么一目了然",
          "one2notion": {
            "status": "supported",
            "note": "按轮次整齐折叠"
          },
          "official": {
            "status": "unsupported",
            "note": "常抓取空白"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "内容混成一团"
          },
          "readwise": {
            "status": "partial",
            "note": "变成扁平纯文本"
          }
        },
        {
          "name": "发票与PDF笔记里直接看",
          "desc": "发票金额税号自动识别填好，笔记内直接翻页预览",
          "one2notion": {
            "status": "supported",
            "note": "填金额+翻页预览"
          },
          "official": {
            "status": "unsupported",
            "note": "不支持PDF"
          },
          "saveToNotion": {
            "status": "unsupported",
            "note": "无法读取PDF"
          },
          "readwise": {
            "status": "partial",
            "note": "仅文字无预览"
          }
        },
        {
          "name": "B站/YouTube 笔记内直接播",
          "desc": "笔记内直接点开看视频，无需跳出到外部网页",
          "one2notion": {
            "status": "supported",
            "note": "笔记内全屏播"
          },
          "official": {
            "status": "partial",
            "note": "仅单行超链接"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "仅普通网页链接"
          },
          "readwise": {
            "status": "partial",
            "note": "仅提取文字字幕"
          }
        },
        {
          "name": "公式与代码排版不走样",
          "desc": "数学公式清晰呈现，代码缩进高亮不乱码",
          "one2notion": {
            "status": "supported",
            "note": "原样完全保真"
          },
          "official": {
            "status": "unsupported",
            "note": "格式缩进全乱"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "公式易变乱码"
          },
          "readwise": {
            "status": "partial",
            "note": "偏纯文字阅读"
          }
        },
        {
          "name": "长推文与图集一次存全",
          "desc": "一口气存下一整串长推文，推文多图自动排成整齐画廊",
          "one2notion": {
            "status": "supported",
            "note": "整串长文+多图"
          },
          "official": {
            "status": "unsupported",
            "note": "经常抓取失败"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "免费限次易截断"
          },
          "readwise": {
            "status": "supported",
            "note": "能合并长推文"
          }
        },
        {
          "name": "公众号与小红书图文完好存",
          "desc": "公众号和小红书多张大图完整保存，不会变成打不开的空白块",
          "one2notion": {
            "status": "supported",
            "note": "多图完好不丢图"
          },
          "official": {
            "status": "unsupported",
            "note": "图片几乎全裂"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "图片易成白块"
          },
          "readwise": {
            "status": "partial",
            "note": "国内软件支持弱"
          }
        },
        {
          "name": "费用与开销",
          "desc": "拒绝每月扣费，提供高性价比终身买断与 20% 推广返现",
          "isText": true,
          "one2notion": "一次买断 / 终身永久",
          "official": "免费 (功能极简)",
          "saveToNotion": "约 ¥510/年 (纯订阅)",
          "readwise": "约 ¥860/年 (纯订阅)"
        }
      ]
    },
    "trustAndFaq": {
      "trustBadge": "安全与隐私承诺 · 值得托付",
      "trustTitle": "您的知识与数据，始终 100% 属于您",
      "trustSubtitle": "我们坚持极简透明的隐私标准，确保您的每一次剪藏都安全无虞。",
      "securityBadges": [
        {
          "title": "官方安全鉴权",
          "desc": "直接通过 Notion 官方安全协议连接，不记录您的账号密码，权限完全透明可控。"
        },
        {
          "title": "0 中转存储，纯净隐私",
          "desc": "剪藏内容直接同步至您的 Notion 空间，我们不设任何中间服务器，绝不窥探您的私人笔记。"
        },
        {
          "title": "持续维护与兼容升级",
          "desc": "持续跟进 Notion 官方 API 与 Chrome 浏览器升级，买断版享受所有后续功能迭代与技术支持。"
        }
      ],
      "faqBadge": "答疑解惑 · 消除顾虑",
      "faqTitle": "常见问题解答",
      "faqSubtitle": "挑选了大家最关心的几个问题，为您一一道来。",
      "faqs": [
        {
          "q": "为什么选择一次性买断，而不是按年订阅？",
          "a": "我们认为核心生产力工具应当像一把好椅子，买下它就永远属于你。您无需为基础工具无休止地按月/按年续费，一次购买即享终身使用与后续持续更新。"
        },
        {
          "q": "插件会读取或保存我的私人笔记与隐私数据吗？",
          "a": "绝对不会。one2notion 基于本地浏览器与 Notion 官方 API 直连通信，不设任何中间服务器转存您的私人笔记内容，数据 100% 属于您自己。"
        },
        {
          "q": "更换电脑或重新安装浏览器后，我的授权还能用吗？",
          "a": "完全可以。授权与您的 Notion 账号绑定。在任何新电脑或新浏览器上，只需安装扩展并确保浏览器登录了所绑定的 Notion 账号，即可自动激活并使用全部功能。"
        },
        {
          "q": "支持哪些浏览器？",
          "a": "支持 Chrome、Edge、Brave、Arc、Opera 等所有主流 Chromium 内核浏览器。"
        },
        {
          "q": "支持哪些快捷键？是否支持自定义？",
          "a": "全链路支持键盘快捷操作，且完全支持在浏览器扩展设置中自定义。您可以自由绑定专属唤起热键（如 Alt + S 或 Alt + Shift + E 等），在剪藏弹窗内按 Ctrl + Enter（Mac 为 ⌘ + Enter）极速静默保存，完全契合您的个人肌肉记忆。"
        },
        {
          "q": "遇到使用问题如何获得技术支持？",
          "a": "欢迎随时发送邮件至 faiz2agi@gmail.com，开发者将在第一时间为您排查并提供技术支持。"
        }
      ],
      "contactPrefix": "还有其他疑问？欢迎直接发送邮件至 ",
      "contactSuffix": "，我们会第一时间为您解答。"
    },
    "floatingCta": {
      "text": "立即获取"
    },
    "footer": {
      "tagline": "重新定义个人数字人生中枢的信息输入流。",
      "helpText": "使用帮助",
      "privacyText": "隐私政策",
      "termsText": "服务条款",
      "supportEmailLabel": "支持邮箱：",
      "copyright": "版权所有。Notion 是 Notion Labs, Inc. 的注册商标。此产品为独立第三方扩展。"
    }
  },
  "zh-TW": {
    "header": {
      "guideTitle": "碳基玩家指北",
      "switchLang": "切換語言"
    },
    "pricing": {
      "regionCn": "🇨🇳 中國專區 (微信支付 / CNY)",
      "regionGlobal": "🌍 國際專區 (信用卡 / USD)",
      "monthlyTab": "月度體驗",
      "lifetimeTab": "終身買斷",
      "cnyCardTitle": "永久買斷專業版",
      "globalPassCardTitle": "Global Pass 海外卡片",
      "cnyPeriod": "/ 終身使用 零續費",
      "cnyPeriodMonth": "/ + 30 天",
      "featuresAll": "擁有所有功能",
      "featuresDevices": "不限剪藏次數與設備",
      "featuresUpdates": "終身功能更新與技術支援",
      "featuresUpdatesMonth": "會員期功能更新與技術支援",
      "getStarted": "立即開通",
      "buyMonthlyPass": "開通月度版",
      "buyLifetimePass": "立即永久買斷",
      "permanentActive": "✓ 您已是永久會員",
      "buyGlobalPass": "購買 Global Pass",
      "badge": "買斷授權 · 終身更新",
      "popularBadge": "推薦",
      "channelWechat": "微信通道",
      "footerNotice": "支付成功後自動綁定您的 Notion 帳號，無需手動輸入，即刻啟用永久權限。"
    },
    "cashier": {
      "titleMonth": "one2notion 月度會員",
      "titlePro": "one2notion 永久專業版",
      "badgeMonth": "月度授權 · 30天順延",
      "badgePro": "終身授權 · 永久買斷",
      "descMonth": "30 天內無限制使用全部高級剪藏功能。",
      "descPro": "一次購買，終身享有全套高級生產力特性：",
      "channelWechat": "微信支付",
      "channelCreem": "國際信用卡 / Apple Pay",
      "wechatGuarantee": "微信官方直連 · 秒級自動開通",
      "creemGuarantee": "Creem 官方直連 · 秒級自動開通",
      "popularBadge": "推薦",
      "closeAria": "關閉",
      "notionIdentityTitle": "Notion 帳號專屬識別",
      "boundWithExtension": "✓ 已與擴充功能綁定",
      "noCodeDetected": "未偵測到登入碼",
      "bindNotionAccountTitle": "綁定 Notion 帳號",
      "browserAccountLabel": "目前瀏覽器登入帳號",
      "openNotionLogin": "打開 notion.so 登入 / 切換 ↗",
      "emailInputLabel": "接收授權與綁定的電子郵件",
      "touristEmailLabel": "接收授權的 Notion 信箱",
      "referrerCodeTitle": "推薦人邀請碼",
      "friendCodeTitle": "好友邀請碼",
      "inputReferralPlaceholder": "輸入邀請碼 (享9折)",
      "removeReferrer": "移除推薦人",
      "referralLabel": "推薦碼 / 優惠碼",
      "referralApplied": "已立減 {percent}%",
      "selfReferralWarning": "檢測到您輸入了自薦碼，自薦無法享受優惠",
      "codeFormatError": "格式為 ONE-XXXXXXXX",
      "codeNotFound": "邀請碼不存在，無優惠",
      "verifying": "正在核驗...",
      "autoBindNotice": "付款後權益將立即綁定至該 Notion 帳號，返回擴充功能自動生效。",
      "touristAutoBindNotice": "無需提前安裝擴充功能。付款後在瀏覽器安裝外掛並登入該 Notion 信箱，系統將秒級自動啟用。",
      "totalPayable": "應付總計",
      "creatingOrder": "正在建立微信訂單...",
      "submitWechat": "立即掃碼支付",
      "creatingCheckout": "正在建立安全結帳階段...",
      "submitCreem": "前往國際安全收銀台結算 (Creem)",
      "pollingBadge": "微信掃碼支付",
      "pollingTitle": "請使用微信掃一掃完成支付",
      "pollingSubtitle": "支付成功後頁面將自動同步並升級授權，無需手動操作",
      "qrLoading": "QR Code 載入中...",
      "payAmountLabel": "支付金額：",
      "bindCodeLabel": "綁定專屬碼:",
      "returnToEdit": "← 返回修改資訊",
      "successTitleMonth": "支付成功，月度會員已開通！",
      "successTitlePro": "支付成功，已永久開通！",
      "successSubtitleMonth": "您的 Notion 帳號與專屬碼已成功順延 30 天會員時長",
      "successSubtitlePro": "您的 Notion 帳號與專屬碼已升級為永久專業版",
      "authCodeLabel": "專屬授權碼：",
      "boundEmailLabel": "綁定 Notion 電子郵件：",
      "successTipMonth": "授權已與您的 Notion 帳號綁定。您可在任何安裝了剪藏外掛程式的瀏覽器中直接使用。",
      "successTipPro": "授權已與您的 Notion 帳號永久綁定。您可在任何安裝了剪藏外掛程式的瀏覽器中直接使用。",
      "permanentUserBadge": "💎 您已是永久會員版",
      "permanentUserTitle": "當前 Notion 賬號已激活終身買斷授權",
      "permanentUserDesc": "您已擁有終身使用特權，返回擴充功能直接使用即可，無需重複購買。",
      "closeAndReturn": "完成並返回",
      "errorInvalidEmail": "請填寫接收授權的有效電子郵件",
      "errorCreateOrderFailed": "建立支付訂單失敗，請稍後重試",
      "errorCreateCheckoutFailed": "建立海外支付階段失敗，請稍後重試",
      "errorNetwork": "網路請求失敗，請檢查網路連線後重試",
      "errorTimeout": "支付超時，請重新發起",
      "retry": "重試"
    },
    "hero": {
      "title1": "將網頁雜亂資訊",
      "title2": "煉成整齊的 Notion 數位資產",
      "subtitle": "專為知識探索者打造的輕量級瀏覽器擴充功能。智慧過濾網頁雜訊，完美還原排版，直接將內文、行內批註與多模態內容無損存入個人 Notion 知識庫。",
      "button1Text": "免費安裝 Chrome 擴充功能",
      "button2Text": "查看買斷方案",
      "disclaimer": "聲明：Notion 是 Notion Labs, Inc. 的註冊商標。one2notion 是獨立的第三方效率工具。",
      "pill1": "0秒靜默秒存 · 無需等待",
      "pill2": "S3 官方儲存 · 配圖永不失效"
    },
    "features": {
      "preview": "預覽",
      "badge": "全場景知識收集 · 六大核心體驗",
      "title": "讓網頁內容井井有條地存入 Notion",
      "subtitle": "告別雜亂的複製貼上，為您打造純淨、高效的個人第二大腦輸入流。",
      "categories": [
        "深度文章與長推文",
        "郵件與發票歸檔",
        "圖片標註與塗鴉",
        "微錨點劃線批註",
        "主流影音收藏",
        "智慧多場景路由"
      ],
      "items": [
        {
          "title": "網頁文章與社交動態純淨收錄",
          "desc": "自動過濾網頁中的雜亂廣告和無關側邊欄，完整保存 X (Twitter) 連續推文，並完美保留程式碼突顯與數學公式，還原最舒適的閱讀排版。",
          "badge": "社交動態 + 深度文章 智慧排版"
        },
        {
          "title": "郵件多輪對話整理與發票收據自動歸檔",
          "desc": "多輪往來郵件自動整理為清爽的折疊清單，方便隨時展開查閱；智慧擷取帳單與發票 PDF 檔案，在 Notion 內直接點擊即可預覽，報銷與財務管理更輕鬆。",
          "badge": "發票收據擷取 + 郵件折疊排版"
        },
        {
          "title": "網頁截圖標註與插圖自由微調",
          "desc": "無需打開外部修圖軟體！外掛自帶圖片編輯功能，支援網頁截圖、框選打標、新增箭頭與馬賽克；內文裡的配圖還能隨時替換或裁剪，儲存到 Notion 永久清晰有效。",
          "badge": "內建 Markup Studio · 告別第三方工具"
        },
        {
          "title": "獨創微錨點防打擾突顯 · 原位貼近原句批註",
          "desc": "告別傳統外掛劃詞即跳大彈窗、遮擋文字與阻礙複製的痛點。獨創 24px 微錨點讓閱讀心流毫無打擾；隨手記下的靈感直貼原句旁，入庫自動轉化為 Notion 原生懸浮批註，還原紙本書般沉浸精讀體驗。",
          "badge": "24px 極簡微錨點 · 沉浸精讀不打擾"
        },
        {
          "title": "主流影音直接在 Notion 裡播放與封面自訂",
          "desc": "支援 B站、YouTube、TikTok 等主流影音一鍵收藏。在 Notion 頁面內直接點擊即可全螢幕播放，無需跳回原網頁；還能自動擷取高畫質大圖作為頁面頂部封面。",
          "badge": "Notion 內部直接播放 + 封面自訂"
        },
        {
          "title": "5 大場景智慧分流目標庫 · 零手動切換省心歸檔",
          "desc": "徹底告別每次剪藏在長清單中反覆翻找資料庫的繁瑣。文章自動入知識庫、影音入影音室、郵件入帳本，開箱即用免手動選庫；更可毫秒級同步目標庫分類屬性與排版模板，標準化沉澱個人數位資產。",
          "badge": "5 大場景自動路由 + 屬性模板秒同步"
        }
      ],
      "bentoBadge": "細節體驗 · 貼心設計",
      "bentoTitle": "不僅功能強大，用起來更順手",
      "bentoSubtitle": "每個細節都為提升您的日常生產力而設計。",
      "bentoItems": [
        {
          "title": "一秒儲存，無需等待",
          "desc": "點擊儲存後彈窗立即關閉，上傳與排版在後台自動完成，完全不打斷您當前的閱讀和工作。"
        },
        {
          "title": "直接套用 Notion 頁面模板",
          "desc": "自動讀取您 Notion 資料庫裡的預設模板，一鍵套用格式和預設屬性，省去重複調整的時間。"
        },
        {
          "title": "最近 10 條歷史快速回溯",
          "desc": "本地自動記錄最近 10 條剪藏歷史，一鍵快速跳轉回溯或重新打開歷史頁面，資訊永不迷路。"
        },
        {
          "title": "跨工作區多帳號防混淆",
          "desc": "智慧識別當前活躍的私人與企業 Notion 工作區，自動隔離目標庫，杜絕存錯帳號與誤操作。"
        }
      ]
    },
    "comparison": {
      "badge": "功能實測 · 拒絕資訊差",
      "title": "剪藏產品對比",
      "subtitle": "告別排版錯亂、圖片失效與昂貴訂閱，一目了然看清各款工具的體驗與能力差異。",
      "scenarioCol": "真實使用場景與效果",
      "one2notionBadge": "新一代原生",
      "saveToNotionSub": "傳統外掛",
      "readwiseSub": "稍後讀中轉",
      "officialClipper": "Notion 官方",
      "officialSub": "基礎收藏",
      "rows": [
        {
          "name": "保存無需等待（可自訂快捷鍵）",
          "desc": "按鍵即存即走，彈窗瞬間關閉，後台靜默上傳，支援自訂全域熱鍵",
          "one2notion": {
            "status": "supported",
            "note": "秒存即走"
          },
          "official": {
            "status": "partial",
            "note": "前台等待轉圈"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "前台同步等待"
          },
          "readwise": {
            "status": "partial",
            "note": "存入中轉軟體"
          }
        },
        {
          "name": "劃線想法貼在原句旁",
          "desc": "保留上下文，筆記直接浮在原句旁邊，不堆在文末",
          "one2notion": {
            "status": "supported",
            "note": "原位行內批註"
          },
          "official": {
            "status": "unsupported",
            "note": "無劃線功能"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "堆在文章末尾"
          },
          "readwise": {
            "status": "partial",
            "note": "匯出為獨立單表"
          }
        },
        {
          "name": "筆記配圖永久有效",
          "desc": "即使原網頁刪文或開啟防盜鏈，筆記配圖也永不失效",
          "one2notion": {
            "status": "supported",
            "note": "官方永久儲存"
          },
          "official": {
            "status": "partial",
            "note": "外鏈易成破圖"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "免費版外鏈易裂"
          },
          "readwise": {
            "status": "supported",
            "note": "閱讀器內永久"
          }
        },
        {
          "name": "截圖標註與一鍵打碼",
          "desc": "截完圖直接畫紅框、打馬賽克脫敏，無需切外部修圖軟體",
          "one2notion": {
            "status": "supported",
            "note": "自帶畫框打碼"
          },
          "official": {
            "status": "unsupported",
            "note": "無截圖工具"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "僅基礎原圖"
          },
          "readwise": {
            "status": "unsupported",
            "note": "無截圖工具"
          }
        },
        {
          "name": "自帶頁面模板直接套用",
          "desc": "連同你精心設計的排版模板一起存入，省去二次調格式",
          "one2notion": {
            "status": "supported",
            "note": "自動繼承模板"
          },
          "official": {
            "status": "unsupported",
            "note": "僅能改標題"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "僅能填表單"
          },
          "readwise": {
            "status": "unsupported",
            "note": "僅存一張固定表"
          }
        },
        {
          "name": "郵件多輪回覆按人折疊",
          "desc": "一封郵件多輪往來按人整齊折疊，誰說了什麼一目了然",
          "one2notion": {
            "status": "supported",
            "note": "按輪次整齊折疊"
          },
          "official": {
            "status": "unsupported",
            "note": "常抓取空白"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "內容混成一團"
          },
          "readwise": {
            "status": "partial",
            "note": "變成扁平純文字"
          }
        },
        {
          "name": "發票與PDF筆記裡直接看",
          "desc": "發票金額稅號自動識別填好，筆記內直接翻頁預覽",
          "one2notion": {
            "status": "supported",
            "note": "填金額+翻頁預覽"
          },
          "official": {
            "status": "unsupported",
            "note": "不支援PDF"
          },
          "saveToNotion": {
            "status": "unsupported",
            "note": "無法讀取PDF"
          },
          "readwise": {
            "status": "partial",
            "note": "僅文字無預覽"
          }
        },
        {
          "name": "B站/YouTube 筆記內直接播",
          "desc": "筆記內直接點開看影音，無需跳出到外部網頁",
          "one2notion": {
            "status": "supported",
            "note": "筆記內全螢幕播"
          },
          "official": {
            "status": "partial",
            "note": "僅單行超連結"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "僅普通網頁連結"
          },
          "readwise": {
            "status": "partial",
            "note": "僅擷取文字字幕"
          }
        },
        {
          "name": "公式與程式碼排版不走樣",
          "desc": "數學公式清晰呈現，程式碼縮進突顯不亂碼",
          "one2notion": {
            "status": "supported",
            "note": "原樣完全保真"
          },
          "official": {
            "status": "unsupported",
            "note": "格式縮進全亂"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "公式易變亂碼"
          },
          "readwise": {
            "status": "partial",
            "note": "偏純文字閱讀"
          }
        },
        {
          "name": "長推文與圖集一次存全",
          "desc": "一口氣存下一整串長推文，推文多圖自動排成整齊畫廊",
          "one2notion": {
            "status": "supported",
            "note": "整串長文+多圖"
          },
          "official": {
            "status": "unsupported",
            "note": "經常抓取失敗"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "免費限次易截斷"
          },
          "readwise": {
            "status": "supported",
            "note": "能合併長推文"
          }
        },
        {
          "name": "公眾號與小紅書圖文完好存",
          "desc": "公眾號和小紅書多張大圖完整保存，不會變成打不開的空白塊",
          "one2notion": {
            "status": "supported",
            "note": "多圖完好不丟圖"
          },
          "official": {
            "status": "unsupported",
            "note": "圖片幾乎全裂"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "圖片易成白塊"
          },
          "readwise": {
            "status": "partial",
            "note": "國內軟體支援弱"
          }
        },
        {
          "name": "費用與開銷",
          "desc": "拒絕每月扣費，提供高性價比終身買斷與 20% 推廣返現",
          "isText": true,
          "one2notion": "一次買斷 / 終身永久",
          "official": "免費 (功能極簡)",
          "saveToNotion": "約 ¥510/年 (純訂閱)",
          "readwise": "約 ¥860/年 (純訂閱)"
        }
      ]
    },
    "trustAndFaq": {
      "trustBadge": "安全與隱私承諾 · 值得托付",
      "trustTitle": "您的知識與數據，始終 100% 屬於您",
      "trustSubtitle": "我們堅持極簡透明的隱私標準，確保您的每一次剪藏都安全無虞。",
      "securityBadges": [
        {
          "title": "官方安全鑑權",
          "desc": "直接透過 Notion 官方安全協議連接，不記錄您的帳號密碼，權限完全透明可控。"
        },
        {
          "title": "0 中轉儲存，純淨隱私",
          "desc": "剪藏內容直接同步至您的 Notion 空間，我們不設任何中間伺服器，絕不窺探您的私人筆記。"
        },
        {
          "title": "持續維護與相容升級",
          "desc": "持續跟進 Notion 官方 API 與 Chrome 瀏覽器升級，買斷版享受所有後續功能迭代與技術支援。"
        }
      ],
      "faqBadge": "答疑解惑 · 消除顧慮",
      "faqTitle": "常見問題解答",
      "faqSubtitle": "挑選了大家最關心的幾個問題，為您一一道來。",
      "faqs": [
        {
          "q": "為什麼選擇一次性買斷，而不是按年訂閱？",
          "a": "我們認為核心生產力工具應當像一把好椅子，買下它就永遠屬於你。您無需為基礎工具無休止地按月/按年續費，一次購買即享終身使用與後續持續更新。"
        },
        {
          "q": "外掛會讀取或保存我的私人筆記與隱私數據嗎？",
          "a": "絕對不會。one2notion 基於本地瀏覽器與 Notion 官方 API 直連通信，不設任何中間伺服器轉存您的私人筆記內容，數據 100% 屬於您自己。"
        },
        {
          "q": "更換電腦或重新安裝瀏覽器後，我的授權還能用嗎？",
          "a": "完全可以。授權與您的 Notion 帳號綁定。在任何新電腦或新瀏覽器上，只需安裝擴充功能並確保瀏覽器登入有所綁定的 Notion 帳號，即可自動啟用並使用全部功能。"
        },
        {
          "q": "支援哪些瀏覽器？",
          "a": "支援 Chrome、Edge、Brave、Arc、Opera 等所有主流 Chromium 核心瀏覽器。"
        },
        {
          "q": "支援哪些快捷鍵？是否支援自訂？",
          "a": "全鏈路支援鍵盤快捷操作，且完全支援在瀏覽器擴充功能設定中自訂。您可以自由綁定專屬喚起快速鍵（如 Alt + S 或 Alt + Shift + E 等），在剪藏彈窗內按 Ctrl + Enter（Mac 為 ⌘ + Enter）極速靜默保存，完全契合您的個人肌肉記憶。"
        },
        {
          "q": "遇到使用問題如何獲得技術支援？",
          "a": "歡迎隨時發送郵件至 faiz2agi@gmail.com，開發者將在第一時間為您排查並提供技術支援。"
        }
      ],
      "contactPrefix": "還有其他疑問？歡迎直接發送郵件至 ",
      "contactSuffix": "，我們會第一時間為您解答。"
    },
    "floatingCta": {
      "text": "立即獲取"
    },
    "footer": {
      "tagline": "重新定義個人數位人生中樞的資訊輸入流。",
      "helpText": "使用說明",
      "privacyText": "隱私政策",
      "termsText": "服務條款",
      "supportEmailLabel": "支援信箱：",
      "copyright": "版權所有。Notion 是 Notion Labs, Inc. 的註冊商標。此產品為獨立第三方擴充功能。"
    }
  },
  "en": {
    "header": {
      "guideTitle": "User Guide",
      "switchLang": "Switch Language"
    },
    "pricing": {
      "regionCn": "🇨🇳 China (WeChat Pay / CNY)",
      "regionGlobal": "🌍 Global (Cards / USD)",
      "monthlyTab": "Monthly Pass",
      "lifetimeTab": "Lifetime Member Edition",
      "cnyCardTitle": "Lifetime Pro",
      "globalPassCardTitle": "Global Pass",
      "cnyPeriod": "/ lifetime",
      "cnyPeriodMonth": "/ + 30 day",
      "featuresAll": "All features included",
      "featuresDevices": "Unlimited clips & devices",
      "featuresUpdates": "Lifetime updates & priority support",
      "featuresUpdatesMonth": "Updates & support during membership",
      "getStarted": "Get Started",
      "buyMonthlyPass": "Get Monthly Pass",
      "buyLifetimePass": "Buy Lifetime License",
      "permanentActive": "✓ Lifetime Pass Active",
      "buyGlobalPass": "Buy Global Pass",
      "badge": "Flexible Access · Instant Sync",
      "popularBadge": "Popular",
      "channelWechat": "WeChat Pay",
      "footerNotice": "Automatically binds to your Notion account upon payment. Instant activation with zero license key friction."
    },
    "cashier": {
      "titleMonth": "one2notion Monthly Pass",
      "titlePro": "one2notion Lifetime Pro",
      "badgeMonth": "Monthly Pass · 30-day access",
      "badgePro": "Lifetime License · One-time Payment",
      "descMonth": "30-day unlimited access to all advanced clipping features.",
      "descPro": "One-time purchase, lifetime access to all advanced features:",
      "channelWechat": "WeChat Pay",
      "channelCreem": "Credit Card / Apple Pay",
      "wechatGuarantee": "Direct WeChat Pay · Instant automated activation",
      "creemGuarantee": "Direct Creem Gateway · Instant automated activation",
      "popularBadge": "Popular",
      "closeAria": "Close",
      "notionIdentityTitle": "Notion Account Identity",
      "boundWithExtension": "✓ Connected to extension",
      "noCodeDetected": "No login code detected",
      "bindNotionAccountTitle": "Connected Notion Account",
      "browserAccountLabel": "Current browser session",
      "openNotionLogin": "Open notion.so to login / switch ↗",
      "emailInputLabel": "Delivery & License Email",
      "touristEmailLabel": "Notion Email for License",
      "referrerCodeTitle": "Referral Code",
      "friendCodeTitle": "Invite Code",
      "inputReferralPlaceholder": "Enter code (10% off)",
      "removeReferrer": "Remove referral",
      "referralLabel": "Referral / Promo Code",
      "referralApplied": "{percent}% discount applied",
      "selfReferralWarning": "Self-referrals cannot receive referral discounts",
      "codeFormatError": "Format: ONE-XXXXXXXX",
      "codeNotFound": "Referral code not found (no discount)",
      "verifying": "Verifying...",
      "autoBindNotice": "License will be instantly tied to this Notion account and active in the extension.",
      "touristAutoBindNotice": "No extension install required beforehand. Install the extension later and log in with this Notion email to activate instantly.",
      "totalPayable": "Total Due",
      "creatingOrder": "Creating WeChat order...",
      "submitWechat": "Confirm & Pay with WeChat",
      "creatingCheckout": "Opening secure checkout...",
      "submitCreem": "Proceed to Secure Checkout (Creem)",
      "pollingBadge": "WeChat Pay",
      "pollingTitle": "Scan with WeChat to complete payment",
      "pollingSubtitle": "Page will auto-update upon payment. No manual action needed.",
      "qrLoading": "Loading QR code...",
      "payAmountLabel": "Amount:",
      "bindCodeLabel": "User Code:",
      "returnToEdit": "← Back to edit details",
      "successTitleMonth": "Payment Successful! Monthly Pass Active",
      "successTitlePro": "Payment Successful! Lifetime Pro Active",
      "successSubtitleMonth": "Your Notion account and code are extended for 30 days.",
      "successSubtitlePro": "Your Notion account and code are upgraded to Lifetime Pro.",
      "authCodeLabel": "License Code:",
      "boundEmailLabel": "Connected Email:",
      "successTipMonth": "License connected to your Notion account. Enjoy clipping across any browser with one2notion installed.",
      "successTipPro": "Lifetime license permanently connected. Enjoy clipping across any browser with one2notion installed.",
      "permanentUserBadge": "💎 Lifetime Pro Active",
      "permanentUserTitle": "Lifetime License Already Activated",
      "permanentUserDesc": "You already have lifetime access. You can use it directly in the extension without repurchasing.",
      "closeAndReturn": "Done & Return",
      "errorInvalidEmail": "Please enter a valid email for license delivery",
      "errorCreateOrderFailed": "Failed to create payment order. Please try again.",
      "errorCreateCheckoutFailed": "Failed to create checkout session. Please try again.",
      "errorNetwork": "Network error. Please check your connection and retry.",
      "errorTimeout": "Payment session timed out. Please try again.",
      "retry": "Retry"
    },
    "hero": {
      "title1": "Turn Web Clutter into Clean Assets",
      "title2": "Pure Notion Capture by one2notion",
      "subtitle": "The refined browser extension built for Notion power users. Strip ads, preserve typography, and sync inline highlights directly to your personal knowledge base.",
      "button1Text": "Add to Chrome — Free",
      "button2Text": "Lifetime Pass",
      "disclaimer": "Notion is a trademark of Notion Labs, Inc. one2notion is an independent third-party tool and is not affiliated with Notion Labs.",
      "pill1": "0s Silent Save · No Lag",
      "pill2": "S3 Permanent Cloud · Never Breaks"
    },
    "features": {
      "preview": "Preview",
      "badge": "Full-Spectrum Capture · 6 Next-Gen Perks",
      "title": "Organize the Web Effortlessly into Notion",
      "subtitle": "Say goodbye to messy copy-pasting. Build a clean, high-performance input pipeline for your Second Brain.",
      "categories": [
        "Articles & Threads",
        "Emails & Invoices",
        "Image Markup & Annotations",
        "Micro-Anchor Highlights",
        "Video Embed & Covers",
        "Multi-Scenario Auto-Routing"
      ],
      "items": [
        {
          "title": "Pure Web Article & Social Post Capture",
          "desc": "Automatically strip intrusive ads and clutter. Seamlessly preserve full X (Twitter) threads, GitHub Markdown code blocks, and LaTeX math equations with pixel-perfect typography.",
          "badge": "X Threads + Markdown Deep Parser"
        },
        {
          "title": "Email Thread Collapsing & Invoice PDF Archival",
          "desc": "Multi-round email conversations are automatically organized into clean Toggle headings. Extract invoice and receipt PDFs directly with instant in-Notion previews.",
          "badge": "Invoice PDF + Toggle Email Threads"
        },
        {
          "title": "Canvas Screenshot Markup & Image Tuning",
          "desc": "No third-party tools needed! Built-in Markup Studio lets you capture screenshots, draw arrows, add rectangles, mosaic, and replace inline images before saving.",
          "badge": "Built-in Markup Studio · Zero Friction"
        },
        {
          "title": "Distraction-Free Micro-Anchor Highlights & Inline Comments",
          "desc": "Say goodbye to bulky toolbars blocking your reading and copying flow. Our 24px micro-anchor stays subtly out of the way. Inline thoughts anchor right beside sentences, syncing as native Notion floating comments for a paper-like reading experience.",
          "badge": "24px Micro-Anchor · Distraction-Free Flow"
        },
        {
          "title": "Embedded In-Notion Video Player & Cover Capture",
          "desc": "Save YouTube, Bilibili, and TikTok videos with 1-click. Play videos directly inside Notion with a native 16:9 player without leaving your workspace, and extract HD covers.",
          "badge": "Play Inside Notion + Custom Covers"
        },
        {
          "title": "Smart 5-Scenario Auto-Routing · Zero-Switch Database Archival",
          "desc": "Stop hunting through database dropdowns for every clip. Articles flow into your reading hub, videos into media room, and invoices into finance automatically. Instantly inherits database properties and templates to effortlessly standardize your digital knowledge vault.",
          "badge": "5-Scenario Auto-Routing + Property & Template Sync"
        }
      ],
      "bentoBadge": "Under-the-Hood Perks",
      "bentoTitle": "Crafted for Pure Productivity",
      "bentoSubtitle": "Every detail is engineered to eliminate friction from your daily capture flow.",
      "bentoItems": [
        {
          "title": "0-Second Instant Silent Saving",
          "desc": "Modal closes in milliseconds after clicking Save. Uploading and formatting run silently in the background."
        },
        {
          "title": "Inherit Notion Database Templates",
          "desc": "Directly read and apply your Notion database templates, inheriting predefined properties and layout automatically."
        },
        {
          "title": "Recent 10 History Quick Recall",
          "desc": "Automatically keeps the latest 10 clipped records locally. Jump back or reopen pages with a single click."
        },
        {
          "title": "Smart Workspace & Account Isolation",
          "desc": "Intelligently identifies active personal vs. team workspaces to ensure clips always land in the correct database."
        }
      ]
    },
    "comparison": {
      "badge": "Feature Comparison · Zero Hype",
      "title": "Web Clipper Comparison",
      "subtitle": "Say goodbye to broken formatting, dead image links, and expensive subscriptions. Compare real-world features at a glance.",
      "scenarioCol": "Scenario & Benefit",
      "one2notionBadge": "Next-Gen",
      "saveToNotionSub": "Traditional",
      "readwiseSub": "Sync App",
      "officialClipper": "Official Clipper",
      "officialSub": "Basic",
      "rows": [
        {
          "name": "Save without Waiting (Custom Shortcuts)",
          "desc": "Press custom shortcuts to save and close immediately; background uploads silently",
          "one2notion": {
            "status": "supported",
            "note": "Instant & Silent"
          },
          "official": {
            "status": "partial",
            "note": "Must wait"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Must wait"
          },
          "readwise": {
            "status": "partial",
            "note": "To reader first"
          }
        },
        {
          "name": "Inline Thoughts next to Sentence",
          "desc": "Keeps reading context intact; never thrown to the bottom of page",
          "one2notion": {
            "status": "supported",
            "note": "Native Inline Note"
          },
          "official": {
            "status": "unsupported",
            "note": "Not supported"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Dumped at bottom"
          },
          "readwise": {
            "status": "partial",
            "note": "Exported table only"
          }
        },
        {
          "name": "Images Never Break",
          "desc": "Original site modified or deleted? Your saved images stay safe forever",
          "one2notion": {
            "status": "supported",
            "note": "Permanent Storage"
          },
          "official": {
            "status": "partial",
            "note": "Breaks easily"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Pro only ($5.99/mo)"
          },
          "readwise": {
            "status": "supported",
            "note": "Hosted in App"
          }
        },
        {
          "name": "Built-in Screenshot & Blur Tool",
          "desc": "Draw arrows and blur sensitive privacy data directly in browser",
          "one2notion": {
            "status": "supported",
            "note": "Full Markup Studio"
          },
          "official": {
            "status": "unsupported",
            "note": "Not supported"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Raw image only"
          },
          "readwise": {
            "status": "unsupported",
            "note": "Not supported"
          }
        },
        {
          "name": "Apply Your Custom Page Template",
          "desc": "Automatically carries your custom layout, icon, and tags",
          "one2notion": {
            "status": "supported",
            "note": "Auto Template"
          },
          "official": {
            "status": "unsupported",
            "note": "Title only"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Forms (Free limited)"
          },
          "readwise": {
            "status": "unsupported",
            "note": "Fixed table only"
          }
        },
        {
          "name": "Multi-Turn Email Thread",
          "desc": "Tidily folded by reply rounds; who said what is clear at a glance",
          "one2notion": {
            "status": "supported",
            "note": "3-Tier Toggles"
          },
          "official": {
            "status": "unsupported",
            "note": "Blank on webmail"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Cluttered text"
          },
          "readwise": {
            "status": "partial",
            "note": "Flat text"
          }
        },
        {
          "name": "Invoices & Papers Preview",
          "desc": "Auto-fills invoice amount and tax; scroll and read PDF in note directly",
          "one2notion": {
            "status": "supported",
            "note": "Auto Data + Preview"
          },
          "official": {
            "status": "unsupported",
            "note": "Not supported"
          },
          "saveToNotion": {
            "status": "unsupported",
            "note": "Cannot parse"
          },
          "readwise": {
            "status": "partial",
            "note": "No PDF viewer"
          }
        },
        {
          "name": "Bilibili & YouTube In-Note Player",
          "desc": "Watch full video directly inside Notion without opening external tabs",
          "one2notion": {
            "status": "supported",
            "note": "Plays in Note"
          },
          "official": {
            "status": "partial",
            "note": "Static link only"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Bookmark only"
          },
          "readwise": {
            "status": "partial",
            "note": "Transcript only"
          }
        },
        {
          "name": "Math & Code Stay True",
          "desc": "Complex math formulas and code indentation stay 100% accurate",
          "one2notion": {
            "status": "supported",
            "note": "100% Faithful"
          },
          "official": {
            "status": "unsupported",
            "note": "Broken layout"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Math broken"
          },
          "readwise": {
            "status": "partial",
            "note": "Text reader only"
          }
        },
        {
          "name": "Full Long Threads & Galleries",
          "desc": "Captures full thread series; multi-photos arranged into clean galleries",
          "one2notion": {
            "status": "supported",
            "note": "Full Series + Grid"
          },
          "official": {
            "status": "unsupported",
            "note": "Fails on login wall"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Capped on free"
          },
          "readwise": {
            "status": "supported",
            "note": "Thread merge"
          }
        },
        {
          "name": "WeChat & RED Photo Articles",
          "desc": "Bypasses anti-hotlinking; multi-images saved safely without missing",
          "one2notion": {
            "status": "supported",
            "note": "Zero Missing Pics"
          },
          "official": {
            "status": "unsupported",
            "note": "All broken links"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Prone to 403"
          },
          "readwise": {
            "status": "partial",
            "note": "Poor CN support"
          }
        },
        {
          "name": "Pricing & Cost",
          "desc": "Affordable lifetime option with 20% affiliate cashback",
          "isText": true,
          "one2notion": "One-time Lifetime / Permanent",
          "official": "Free (Feature-frozen)",
          "saveToNotion": "~$70 / year recurring",
          "readwise": "~$120 / year recurring"
        }
      ]
    },
    "trustAndFaq": {
      "trustBadge": "Security & Privacy Guarantee",
      "trustTitle": "Your Data Always Belongs to You 100%",
      "trustSubtitle": "We uphold strict zero-transit privacy standards to ensure your clips remain confidential.",
      "securityBadges": [
        {
          "title": "Official Secure Auth",
          "desc": "Connects directly via official Notion secure protocol. Zero credential logging with full permission transparency."
        },
        {
          "title": "Zero-Server Transit Privacy",
          "desc": "Clips are sent straight to your Notion workspace from your browser. No intermediary servers, no data inspection."
        },
        {
          "title": "Continuous Maintenance & Updates",
          "desc": "Actively maintained alongside Notion API and Chrome updates. Buyout includes all future feature iterations."
        }
      ],
      "faqBadge": "FAQ · Zero Ambiguity",
      "faqTitle": "Frequently Asked Questions",
      "faqSubtitle": "Everything you need to know about one2notion licensing, privacy, and workflows.",
      "faqs": [
        {
          "q": "Why choose a one-time lifetime license over annual subscription?",
          "a": "We believe essential productivity tools should belong to you forever like a great chair. No recurring monthly or yearly fees—buy once and enjoy lifetime updates and support."
        },
        {
          "q": "Does the extension read or store my private notes?",
          "a": "Absolutely not. one2notion connects directly from your local browser to official Notion APIs without any intermediate database or servers storing your content. Your data stays 100% yours."
        },
        {
          "q": "Can I still use my license if I change computers or reinstall browsers?",
          "a": "Yes, absolutely. Your license is automatically bound to your Notion account. On any new computer or browser, simply install the extension and make sure your browser is logged into the bound Notion account—it will activate automatically without any manual setup."
        },
        {
          "q": "Which browsers are supported?",
          "a": "Supported on Google Chrome, Microsoft Edge, Brave, Arc, Opera, and all Chromium-based desktop browsers."
        },
        {
          "q": "Which keyboard shortcuts are supported? Can they be customized?",
          "a": "Fully keyboard-driven and completely customizable via browser extension settings. You can freely bind your preferred summon shortcut (such as Alt + S or Alt + Shift + E), and press Ctrl + Enter (⌘ + Enter on Mac) to save silently."
        },
        {
          "q": "How can I get support if I encounter an issue?",
          "a": "Feel free to email developer support at faiz2agi@gmail.com anytime. We investigate and resolve user feedback promptly."
        }
      ],
      "contactPrefix": "Have more questions? Reach out directly to ",
      "contactSuffix": ". We are always here to help."
    },
    "floatingCta": {
      "text": "Get Started"
    },
    "footer": {
      "tagline": "Redefining the input stream for your personal Second Brain.",
      "helpText": "Help & Docs",
      "privacyText": "Privacy Policy",
      "termsText": "Terms of Service",
      "supportEmailLabel": "Support: ",
      "copyright": "All rights reserved. Notion is a trademark of Notion Labs, Inc. This product is an independent third-party tool."
    }
  },
  "ja": {
    "header": {
      "guideTitle": "ユーザーガイド",
      "switchLang": "言語切替"
    },
    "pricing": {
      "regionCn": "🇨🇳 中国エリア (WeChat Pay / CNY)",
      "regionGlobal": "🌍 国際エリア (クレジットカード / USD)",
      "monthlyTab": "月額プラン",
      "lifetimeTab": "永久プロ版",
      "cnyCardTitle": "永久プロ版",
      "globalPassCardTitle": "Global Pass 海外版",
      "cnyPeriod": "/ 永久利用",
      "cnyPeriodMonth": "/ + 30 日",
      "featuresAll": "すべての機能を利用可能",
      "featuresDevices": "クリップ数・デバイス無制限",
      "featuresUpdates": "永久アップデートと技術サポート",
      "featuresUpdatesMonth": "会員期間中のアップデートとサポート",
      "getStarted": "今すぐ利用開始",
      "buyMonthlyPass": "月額プランを開始",
      "buyLifetimePass": "永久ライセンスを購入",
      "permanentActive": "✓ 永久会員として有効",
      "buyGlobalPass": "Global Pass を購入",
      "badge": "買い切りライセンス · 永久アップデート",
      "popularBadge": "人気",
      "channelWechat": "WeChat Pay",
      "footerNotice": "お支払い完了後、Notionアカウントに自動連携されます。コードの手動入力不要で即座に有効化されます。"
    },
    "cashier": {
      "titleMonth": "one2notion 月額プラン",
      "titlePro": "one2notion 永久プロ版",
      "badgeMonth": "月額プラン · 30日間有効",
      "badgePro": "永久ライセンス · 買い切り",
      "descMonth": "30日間、すべての高度なクリッピング機能を利用可能。",
      "descPro": "一度の購入で、すべての高度な生産性機能を永久に利用可能：",
      "channelWechat": "WeChat Pay",
      "channelCreem": "クレジットカード / Apple Pay",
      "wechatGuarantee": "WeChat公式連携 · 即時自動アクティベーション",
      "creemGuarantee": "Creem公式決済 · 即時自動アクティベーション",
      "popularBadge": "おすすめ",
      "closeAria": "閉じる",
      "notionIdentityTitle": "Notionアカウント識別",
      "boundWithExtension": "✓ 拡張機能と連携済み",
      "noCodeDetected": "ログインコードが検出されません",
      "bindNotionAccountTitle": "連携Notionアカウント",
      "browserAccountLabel": "現在のブラウザのログインアカウント",
      "openNotionLogin": "notion.so を開いてログイン / 切替 ↗",
      "emailInputLabel": "ライセンス送信用メールアドレス",
      "touristEmailLabel": "ライセンス受信用Notionメール",
      "referrerCodeTitle": "紹介者コード",
      "friendCodeTitle": "招待コード",
      "inputReferralPlaceholder": "招待コードを入力 (10%OFF)",
      "removeReferrer": "紹介者を削除",
      "referralLabel": "紹介コード / クーポン",
      "referralApplied": "{percent}% 割引適用済み",
      "selfReferralWarning": "自己紹介コードは割引対象外です",
      "codeFormatError": "形式: ONE-XXXXXXXX",
      "codeNotFound": "招待コードが存在せず、割引なし",
      "verifying": "検証中...",
      "autoBindNotice": "お支払い後、ライセンスは即座に対象Notionアカウントに連携され、拡張機能ですぐに使えます。",
      "touristAutoBindNotice": "事前の拡張機能のインストールは不要です。後から拡張機能を導入し、このNotionメールでログインすれば即時自動有効化されます。",
      "totalPayable": "お支払い合計",
      "creatingOrder": "WeChat注文を作成中...",
      "submitWechat": "内容を確認してWeChatで支払う",
      "creatingCheckout": "安全な決済ページを作成中...",
      "submitCreem": "安全な決済ページへ進む (Creem)",
      "pollingBadge": "WeChatスキャン決済",
      "pollingTitle": "WeChatでスキャンしてお支払いを完了してください",
      "pollingSubtitle": "決済完了後、自動的にライセンスが有効化されます",
      "qrLoading": "QRコード読み込み中...",
      "payAmountLabel": "支払金額：",
      "bindCodeLabel": "連携コード:",
      "returnToEdit": "← 情報を修正する",
      "successTitleMonth": "決済完了！月額会員が有効化されました",
      "successTitlePro": "決済完了！永久プロ版が有効化されました",
      "successSubtitleMonth": "お客様のNotionアカウントとコードの有効期限が30日間延長されました",
      "successSubtitlePro": "お客様のNotionアカウントとコードが永久プロ版にアップグレードされました",
      "authCodeLabel": "ライセンスコード：",
      "boundEmailLabel": "連携Notionメール：",
      "successTipMonth": "ライセンスはNotionアカウントに連携されました。拡張機能をインストールしたどのブラウザでもそのままご利用いただけます。",
      "successTipPro": "ライセンスはNotionアカウントに永久連携されました。拡張機能をインストールしたどのブラウザでもそのままご利用いただけます。",
      "permanentUserBadge": "💎 すでに永久Pro会員です",
      "permanentUserTitle": "現在のNotionアカウントは永久ライセンスが有効です",
      "permanentUserDesc": "すでに無制限の永久アクセス権をお持ちです。再購入の必要はありません。",
      "closeAndReturn": "完了して戻る",
      "errorInvalidEmail": "有効なメールアドレスを入力してください",
      "errorCreateOrderFailed": "注文の作成に失敗しました。もう一度お試しください。",
      "errorCreateCheckoutFailed": "決済セッションの作成に失敗しました。もう一度お試しください。",
      "errorNetwork": "ネットワークエラーが発生しました。接続を確認してください。",
      "errorTimeout": "決済がタイムアウトしました。最初からやり直してください。",
      "retry": "再試行"
    },
    "hero": {
      "title1": "Web上の乱雑な情報を",
      "title2": "整理されたNotionデジタル資産へ",
      "subtitle": "知識を探求する人のための軽量ブラウザ拡張機能。不要なノイズを自動除去し、美しい組版を維持したまま、本文やハイライト・メディアを直接Notionへ保存します。",
      "button1Text": "Chrome拡張を無料インストール",
      "button2Text": "買い切りプランを見る",
      "disclaimer": "免責事項：NotionはNotion Labs, Inc.の登録商標です。one2notionは独立したサードパーティツールです。",
      "pill1": "0秒サイレント保存 · 待ち時間ゼロ",
      "pill2": "公式S3ストレージ · 画像リンク切れなし"
    },
    "features": {
      "preview": "プレビュー",
      "badge": "全シナリオ知識収集 · 6つのコア体験",
      "title": "Webのコンテンツを美しくNotionへ整理",
      "subtitle": "散らかったコピペに別れを告げ、あなたのセカンドブレインへ純粋で高効率なインプットを提供します。",
      "categories": [
        "記事＆スレッド",
        "メール＆領収書",
        "画像マークアップ",
        "マイクロアンカーハイライト",
        "動画埋め込み＆カバー",
        "シナリオ自動ルーティング"
      ],
      "items": [
        {
          "title": "Web記事とSNS投稿のクリーンな収集",
          "desc": "煩わしい広告やサイドバーを自動除去。X (Twitter) の連続スレッド、GitHubコードハイライト、LaTeX数式を美しく保存します。",
          "badge": "SNSスレッド ＋ マークダウン自動整形"
        },
        {
          "title": "メールスレッドの整理と請求書PDFの自動保存",
          "desc": "往復メールのやり取りを自動でトグル見出しに整理。請求書や領収書PDFを抽出し、Notion上で直接プレビュー可能です。",
          "badge": "請求書PDF ＋ メールトグル整形"
        },
        {
          "title": "Webスクショのマークアップと画像調整",
          "desc": "外部ツール不要！内蔵のマークアップエディタでスクリーンショット撮影、枠線や矢印の描画、モザイク処理、画像の差し替えやトリミングが可能です。",
          "badge": "Markup Studio内蔵 · 外部アプリ不要"
        },
        {
          "title": "邪魔にならない極小アンカーハイライト · 原文隣接コメント",
          "desc": "テキスト選択時に大きなポップアップが邪魔をするストレスを解消。独自の24px極小アンカーで快適な読書を妨げません。メモは原文のすぐ横に付き、Notionネイティブのコメントとして同期されます。",
          "badge": "24px極小アンカー · 集中を途切れさせない"
        },
        {
          "title": "主要動画のNotion内再生とカバー画像カスタマイズ",
          "desc": "YouTube、Bilibili、TikTok等の動画を1クリックで保存。Notion内で直接動画を再生でき、高画質サムネイルを自動でページカバーに設定できます。",
          "badge": "Notion内直接再生 ＋ カバー画像設定"
        },
        {
          "title": "5大シナリオ自動振分け · 手動選択ゼロの快適アーカイブ",
          "desc": "毎回データベース一覧を探す手間を解消。記事は読書ノートへ、動画はメディアライブラリへ、メールは家計簿へ自動振り分け。属性やテンプレートもミリ秒単位で同期します。",
          "badge": "5大シナリオ自動ルーティング ＋ 属性・テンプレート即時同期"
        }
      ],
      "bentoBadge": "こだわりの細部 · 快適なデザイン",
      "bentoTitle": "強力なだけでなく、驚くほど手に馴染む",
      "bentoSubtitle": "すべての細部が、日常の生産性を最大化するために設計されています。",
      "bentoItems": [
        {
          "title": "待ち時間ゼロのサイレント保存",
          "desc": "保存ボタンを押すとポップアップが即座に閉じ、アップロードと整形はバックグラウンドで自動完了します。"
        },
        {
          "title": "Notionデータベーステンプレートを直接適用",
          "desc": "Notionデータベースの既存テンプレートを自動読込。既定の属性やレイアウトを1クリックで適用できます。"
        },
        {
          "title": "直近10件の履歴クイック呼出",
          "desc": "ローカルに直近10件のクリップ履歴を自動保持。1クリックで保存先ページを瞬時に開けます。"
        },
        {
          "title": "ワークスペース間の混同防止",
          "desc": "個人用とチーム用のNotionワークスペースを自動判別し、保存先の間違いを確実に防止します。"
        }
      ]
    },
    "comparison": {
      "badge": "機能検証 · 誇大広告なし",
      "title": "Webクリッパー比較",
      "subtitle": "崩れたレイアウト、切れた画像リンク、高額な月額課金にさよなら。各ツールの実力を一目で比較。",
      "scenarioCol": "実際の利用シーンと効果",
      "one2notionBadge": "次世代ネイティブ",
      "saveToNotionSub": "従来プラグイン",
      "readwiseSub": "後で読むアプリ中継",
      "officialClipper": "Notion 公式",
      "officialSub": "基本ブックマーク",
      "rows": [
        {
          "name": "待ち時間なしの保存（カスタムショートカット対応）",
          "desc": "ショートカットキーを押して即保存・即終了。バックグラウンドで静かにアップロードされます",
          "one2notion": {
            "status": "supported",
            "note": "即時サイレント保存"
          },
          "official": {
            "status": "partial",
            "note": "保存完了まで待機"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "同期完了まで待機"
          },
          "readwise": {
            "status": "partial",
            "note": "リーダーアプリ経由"
          }
        },
        {
          "name": "原文のすぐ横にハイライト・メモ",
          "desc": "文脈を保ったまま、メモが文章のすぐ隣に浮かびます。文末に埋もれることはありません",
          "one2notion": {
            "status": "supported",
            "note": "インライン注釈"
          },
          "official": {
            "status": "unsupported",
            "note": "ハイライト非対応"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "文末にまとめられる"
          },
          "readwise": {
            "status": "partial",
            "note": "別テーブルに出力"
          }
        },
        {
          "name": "画像リンク切れ永久ゼロ",
          "desc": "元のウェブページが削除されたり転載防止されても、画像はNotion公式ストレージで半永久に安全です",
          "one2notion": {
            "status": "supported",
            "note": "公式永久保管"
          },
          "official": {
            "status": "partial",
            "note": "外部リンク切れ頻発"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "無料版は切れやすい"
          },
          "readwise": {
            "status": "supported",
            "note": "アプリ内保持"
          }
        },
        {
          "name": "スクショマークアップ＆モザイク",
          "desc": "撮影後すぐに赤枠追加やモザイク処理。外部ツールを起動する必要はありません",
          "one2notion": {
            "status": "supported",
            "note": "エディタ内蔵"
          },
          "official": {
            "status": "unsupported",
            "note": "非対応"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "原画像のみ"
          },
          "readwise": {
            "status": "unsupported",
            "note": "非対応"
          }
        },
        {
          "name": "カスタムテンプレートを直接適用",
          "desc": "Notion上のレイアウトやアイコン、プロパティをそのまま継承して保存できます",
          "one2notion": {
            "status": "supported",
            "note": "テンプレート自動適用"
          },
          "official": {
            "status": "unsupported",
            "note": "タイトルのみ"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "フォーム入力のみ"
          },
          "readwise": {
            "status": "unsupported",
            "note": "固定形式のみ"
          }
        },
        {
          "name": "往復メールのトグル折りたたみ整理",
          "desc": "複数回のメールのやり取りを送信者ごとに美しくトグル化し、一覧性が抜群です",
          "one2notion": {
            "status": "supported",
            "note": "往復トグル自動整理"
          },
          "official": {
            "status": "unsupported",
            "note": "空白になることが多い"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "テキストが混ざる"
          },
          "readwise": {
            "status": "partial",
            "note": "プレーンテキスト化"
          }
        },
        {
          "name": "領収書・PDFのインラインプレビュー",
          "desc": "金額や税率を自動抽出。Notion内でそのままページ送りして閲覧できます",
          "one2notion": {
            "status": "supported",
            "note": "自動抽出＋プレビュー"
          },
          "official": {
            "status": "unsupported",
            "note": "PDF非対応"
          },
          "saveToNotion": {
            "status": "unsupported",
            "note": "PDF解析不可"
          },
          "readwise": {
            "status": "partial",
            "note": "文字のみ"
          }
        },
        {
          "name": "YouTube・動画のNotion内直接再生",
          "desc": "外部ブラウザに飛ばずにNotion内で直接動画を再生可能です",
          "one2notion": {
            "status": "supported",
            "note": "Notion内フル再生"
          },
          "official": {
            "status": "partial",
            "note": "テキストリンクのみ"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "単なるブックマーク"
          },
          "readwise": {
            "status": "partial",
            "note": "文字起こしのみ"
          }
        },
        {
          "name": "数式とコードの美しいハイライト",
          "desc": "LaTeX数式やコードのインデントを崩さず、100%忠実に保存します",
          "one2notion": {
            "status": "supported",
            "note": "完全再現"
          },
          "official": {
            "status": "unsupported",
            "note": "インデント崩れ"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "数式文字化け"
          },
          "readwise": {
            "status": "partial",
            "note": "テキスト重視"
          }
        },
        {
          "name": "長文スレッド＆画像ギャラリーの一括保存",
          "desc": "Twitterスレッドを一括でまとめ、複数画像をきれいなギャラリー形式で保存します",
          "one2notion": {
            "status": "supported",
            "note": "スレッド＋ギャラリー"
          },
          "official": {
            "status": "unsupported",
            "note": "取得失敗が多い"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "無料版制限あり"
          },
          "readwise": {
            "status": "supported",
            "note": "スレッド結合対応"
          }
        },
        {
          "name": "画像ブロック耐性（転載防止対策）",
          "desc": "防盗リンクを自動回避し、複数枚の画像も欠落することなく保存します",
          "one2notion": {
            "status": "supported",
            "note": "画像欠落ゼロ"
          },
          "official": {
            "status": "unsupported",
            "note": "ほぼ全て破損"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "空白になりやすい"
          },
          "readwise": {
            "status": "partial",
            "note": "国内対応が弱い"
          }
        },
        {
          "name": "料金体系とコスト",
          "desc": "毎月のサブスクを排除。高コスパな買い切りと20%アフィリエイト還元を提供",
          "isText": true,
          "one2notion": "買い切り / 永久ライセンス",
          "official": "無料 (機能極少)",
          "saveToNotion": "約 $70/年 (定期課金)",
          "readwise": "約 $120/年 (定期課金)"
        }
      ]
    },
    "trustAndFaq": {
      "trustBadge": "安心・安全のプライバシー設計",
      "trustTitle": "あなたの知識とデータは、100%あなたのもの",
      "trustSubtitle": "透明性の高いプライバシー基準を守り、すべてのクリッピングの安全をお約束します。",
      "securityBadges": [
        {
          "title": "公式セキュリティ認証",
          "desc": "Notion公式の安全なプロトコルで直接通信。パスワードを保持せず、権限管理も透明です。"
        },
        {
          "title": "サーバー中継なし・完全なプライバシー",
          "desc": "クリップ内容はブラウザから直接お客様のNotionへ送信されます。中間サーバーは存在せず、ノートを覗き見することはありません。"
        },
        {
          "title": "継続的な保守とアップデート",
          "desc": "Notion公式APIやChromeの更新に迅速に対応。買い切り版でも今後の機能改善やサポートを受けられます。"
        }
      ],
      "faqBadge": "よくあるご質問 · 不安を解消",
      "faqTitle": "よくあるご質問",
      "faqSubtitle": "皆さまからよく寄せられる質問をまとめました。",
      "faqs": [
        {
          "q": "サブスクではなく買い切りを採用している理由は何ですか？",
          "a": "日常の生産性ツールは、良い椅子のように一度手に入れたら永遠に自分のものになるべきだと考えています。月額の支払いに追われることなく、一度の購入で永久アップデートとサポートを提供します。"
        },
        {
          "q": "拡張機能がプライベートなノートや個人情報を読み取ることはありますか？",
          "a": "一切ありません。one2notionはブラウザとNotion公式API間で直接暗号化通信を行い、サーバーを中継してデータを保管することは一切ありません。データはお客様だけのものです。"
        },
        {
          "q": "パソコンの買い替えやブラウザ再インストール時も再利用できますか？",
          "a": "はい、もちろん可能です。ライセンスはお客様のNotionアカウントに紐づいているため、新しい環境で拡張機能を導入し、同じアカウントでログインするだけで自動的に有効化されます。"
        },
        {
          "q": "どのブラウザに対応していますか？",
          "a": "Google Chrome、Microsoft Edge、Brave、Arc、Operaなど、すべての主要Chromium系ブラウザで動作します。"
        },
        {
          "q": "ショートカットキーは対応していますか？カスタマイズは可能ですか？",
          "a": "全操作でキーボードショートカットに対応しており、ブラウザ拡張の設定から自由にカスタマイズ可能です。ポップアップ内で Ctrl + Enter（Macは ⌘ + Enter）を押すだけで、一瞬でバックグラウンド保存されます。"
        },
        {
          "q": "問題が発生した場合のサポート窓口はありますか？",
          "a": "いつでも faiz2agi@gmail.com までお気軽にお問い合わせください。開発チームが迅速に調査・対応いたします。"
        }
      ],
      "contactPrefix": "ご不明な点がございましたら、直接メールでお問い合わせください：",
      "contactSuffix": "（迅速に対応いたします）。"
    },
    "floatingCta": {
      "text": "今すぐ入手"
    },
    "footer": {
      "tagline": "セカンドブレインのための新しいインプット体験。",
      "helpText": "ヘルプ＆使い方",
      "privacyText": "プライバシーポリシー",
      "termsText": "利用規約",
      "supportEmailLabel": "サポート窓口：",
      "copyright": "All rights reserved. NotionはNotion Labs, Inc.の登録商標です。本製品は独立したサードパーティ製拡張機能です。"
    }
  },
  "ko": {
    "header": {
      "guideTitle": "사용자 가이드",
      "switchLang": "언어 변경"
    },
    "pricing": {
      "regionCn": "🇨🇳 중국 전용 (WeChat Pay / CNY)",
      "regionGlobal": "🌍 글로벌 (신용카드 / USD)",
      "monthlyTab": "월간 패스",
      "lifetimeTab": "평생 프로",
      "cnyCardTitle": "평생 프로",
      "globalPassCardTitle": "Global Pass 글로벌",
      "cnyPeriod": "/ 평생 이용",
      "cnyPeriodMonth": "/ + 30 일",
      "featuresAll": "모든 기능 포함",
      "featuresDevices": "무제한 클립 및 디바이스",
      "featuresUpdates": "평생 업데이트 및 기술 지원",
      "featuresUpdatesMonth": "회원 기간 내 업데이트 및 지원",
      "getStarted": "시작하기",
      "buyMonthlyPass": "월간 플랜 시작",
      "buyLifetimePass": "평생 라이선스 구매",
      "permanentActive": "✓ 평생 회원 활성화됨",
      "buyGlobalPass": "Global Pass 구매",
      "badge": "평생 라이선스 · 영구 업데이트",
      "popularBadge": "추천",
      "channelWechat": "WeChat Pay",
      "footerNotice": "결제 완료 후 Notion 계정에 자동으로 연결됩니다. 코드 입력 없이 즉시 영구 권한이 활성화됩니다。"
    },
    "cashier": {
      "titleMonth": "one2notion 월간 멤버십",
      "titlePro": "one2notion 평생 프로",
      "badgeMonth": "월간 라이선스 · 30일 이용",
      "badgePro": "평생 라이선스 · 영구 소장",
      "descMonth": "30일 동안 모든 프리미엄 클리핑 기능 무제한 이용.",
      "descPro": "한 번의 구매로 모든 고급 생산성 기능을 평생 이용:",
      "channelWechat": "WeChat Pay",
      "channelCreem": "신용카드 / Apple Pay",
      "wechatGuarantee": "WeChat 공식 연동 · 즉시 자동 활성화",
      "creemGuarantee": "Creem 공식 결제 · 즉시 자동 활성화",
      "popularBadge": "인기",
      "closeAria": "닫기",
      "notionIdentityTitle": "Notion 계정 고유 식별",
      "boundWithExtension": "✓ 확장 프로그램과 연결됨",
      "noCodeDetected": "로그인 코드를 찾을 수 없음",
      "bindNotionAccountTitle": "연결된 Notion 계정",
      "browserAccountLabel": "현재 브라우저 로그인 계정",
      "openNotionLogin": "notion.so 열어 로그인 / 계정 전환 ↗",
      "emailInputLabel": "라이선스 수신용 이메일",
      "touristEmailLabel": "라이선스를 받을 Notion 이메일",
      "referrerCodeTitle": "추천인 코드",
      "friendCodeTitle": "초대 코드",
      "inputReferralPlaceholder": "초대 코드 입력 (10% 할인)",
      "removeReferrer": "추천인 삭제",
      "referralLabel": "추천인 코드 / 할인 코드",
      "referralApplied": "{percent}% 할인 적용됨",
      "selfReferralWarning": "자기 추천 코드는 할인 적용이 불가합니다",
      "codeFormatError": "형식: ONE-XXXXXXXX",
      "codeNotFound": "초대 코드가 존재하지 않음 (할인 없음)",
      "verifying": "확인 중...",
      "autoBindNotice": "결제 완료 즉시 해당 Notion 계정에 라이선스가 연결되어 확장 프로그램에서 바로 사용 가능합니다.",
      "touristAutoBindNotice": "사전에 확장 프로그램을 설치할 필요가 없습니다. 결제 후 확장 프로그램을 설치하고 해당 Notion 이메일로 로그인하면 즉시 자동 활성화됩니다.",
      "totalPayable": "결제 예정 금액",
      "creatingOrder": "WeChat 주문 생성 중...",
      "submitWechat": "정보 확인 및 WeChat으로 결제",
      "creatingCheckout": "안전 결제 창으로 이동 중...",
      "submitCreem": "안전 결제 페이지로 이동 (Creem)",
      "pollingBadge": "WeChat QR 결제",
      "pollingTitle": "WeChat으로 스캔하여 결제를 완료하세요",
      "pollingSubtitle": "결제 완료 시 페이지가 자동으로 업데이트됩니다",
      "qrLoading": "QR 코드 생성 중...",
      "payAmountLabel": "결제 금액:",
      "bindCodeLabel": "연결 코드:",
      "returnToEdit": "← 정보 수정으로 돌아가기",
      "successTitleMonth": "결제 성공! 월간 회원이 활성화되었습니다",
      "successTitlePro": "결제 성공! 평생 프로가 활성화되었습니다",
      "successSubtitleMonth": "고객님의 Notion 계정과 코드 유효기간이 30일 연장되었습니다",
      "successSubtitlePro": "고객님의 Notion 계정과 코드가 평생 프로로 업그레이드되었습니다",
      "authCodeLabel": "라이선스 코드:",
      "boundEmailLabel": "연결된 Notion 이메일:",
      "successTipMonth": "라이선스가 Notion 계정에 연결되었습니다. 클리퍼 확장 프로그램이 설치된 모든 브라우저에서 바로 사용하실 수 있습니다.",
      "successTipPro": "라이선스가 Notion 계정에 영구 연결되었습니다. 클리퍼 확장 프로그램이 설치된 모든 브라우저에서 바로 사용하실 수 있습니다.",
      "permanentUserBadge": "💎 이미 평생 Pro 회원입니다",
      "permanentUserTitle": "현재 Notion 계정에 평생 라이선스가 활성화되어 있습니다",
      "permanentUserDesc": "이미 평생 이용 권한을 보유하고 계십니다. 다시 구매하실 필요 없이 확장 프로그램에서 바로 사용하실 수 있습니다.",
      "closeAndReturn": "완료 후 돌아가기",
      "errorInvalidEmail": "라이선스를 수신할 유효한 이메일을 입력해주세요",
      "errorCreateOrderFailed": "결제 주문 생성에 실패했습니다. 잠시 후 다시 시도해주세요.",
      "errorCreateCheckoutFailed": "해외 결제 세션 생성에 실패했습니다. 잠시 후 다시 시도해주세요.",
      "errorNetwork": "네트워크 오류가 발생했습니다. 연결 확인 후 다시 시도해주세요.",
      "errorTimeout": "결제 시간이 초과되었습니다. 다시 시도해주세요.",
      "retry": "재시도"
    },
    "hero": {
      "title1": "웹의 복잡한 정보를",
      "title2": "깔끔한 Notion 디지털 자산으로",
      "subtitle": "지식 탐색가를 위한 가벼운 브라우저 확장 프로그램. 웹 노이즈를 스마트하게 제거하고 서식을 완벽히 유지하여, 본문과 인라인 메모를 Notion 지식 베이스에 바로 동기화합니다.",
      "button1Text": "Chrome 확장 프로그램 무료 설치",
      "button2Text": "평생 플랜 보기",
      "disclaimer": "면책 고지: Notion은 Notion Labs, Inc.의 등록 상표입니다. one2notion은 독립적인 서드파티 생산성 도구입니다.",
      "pill1": "0초 백그라운드 저장 · 대기 없음",
      "pill2": "S3 공식 클라우드 · 이미지 깨짐 방지"
    },
    "features": {
      "preview": "미리보기",
      "badge": "모든 시나리오 지식 수집 · 6대 핵심 경험",
      "title": "웹 콘텐츠를 Notion에 깔끔하게 정리",
      "subtitle": "지저분한 복사-붙여넣기에서 벗어나, 당신의 세컨드 브레인을 위한 깨끗하고 효율적인 입력 파이프라인을 구축하세요.",
      "categories": [
        "아티클 및 스레드",
        "이메일 및 영수증",
        "이미지 마크업 및 캡처",
        "마이크로 앵커 하이라이트",
        "동영상 임베드 및 커버",
        "시나리오 자동 라우팅"
      ],
      "items": [
        {
          "title": "웹 아티클 및 소셜 게시물 깔끔한 수집",
          "desc": "불필요한 광고와 사이드바를 자동으로 제거합니다. X (트위터) 스레드 전체, 코드 하이라이트, LaTeX 수식을 완벽한 서식으로 보존합니다.",
          "badge": "X 스레드 + 마크다운 딥 파서"
        },
        {
          "title": "이메일 대화 정리 및 영수증 PDF 자동 아카이빙",
          "desc": "주고받은 이메일 대화를 깔끔한 토글 헤딩으로 자동 정리합니다. 청구서 및 영수증 PDF를 추출하여 Notion 내에서 바로 미리 볼 수 있습니다.",
          "badge": "영수증 PDF + 이메일 토글 서식"
        },
        {
          "title": "웹 스크린샷 마크업 및 이미지 미세 조정",
          "desc": "외부 캡처 도구가 필요 없습니다! 내장된 마크업 스튜디오로 스크린샷 캡처, 화살표/박스 표기, 모자이크 처리 및 본문 이미지 교체/크롭을 지원합니다.",
          "badge": "내장 마크업 스튜디오 · 서드파티 불필요"
        },
        {
          "title": "방해 없는 마이크로 앵커 하이라이트 · 원문 밀착 메모",
          "desc": "글을 드래그할 때마다 나타나 시야와 복사를 방해하던 툴바와 작별하세요. 24px 마이크로 앵커로 방해 없이 몰입할 수 있으며, 문장 옆에 남긴 생각이 Notion 네이티브 코멘트로 동기화됩니다.",
          "badge": "24px 마이크로 앵커 · 몰입형 독서"
        },
        {
          "title": "Notion 내 동영상 바로 재생 및 커버 지정",
          "desc": "YouTube, Bilibili, TikTok 등 주요 동영상을 클릭 한 번으로 저장합니다. 외부 창으로 나갈 필요 없이 Notion 내에서 바로 재생하며, 고화질 커버 이미지를 자동 추출합니다.",
          "badge": "Notion 내 직접 재생 + 커버 설정"
        },
        {
          "title": "5대 시나리오 자동 분류 · 수동 전환 없는 간편 아카이빙",
          "desc": "클리핑할 때마다 긴 목록에서 데이터베이스를 일일이 찾던 번거로움을 끝냅니다. 아티클은 독서 노트로, 영상은 미디어 보관함으로, 메일은 장부로 자동 라우팅되며 속성과 템플릿을 즉시 상속합니다.",
          "badge": "5대 시나리오 자동 라우팅 + 속성 및 템플릿 즉시 동기화"
        }
      ],
      "bentoBadge": "디테일한 경험 · 세심한 설계",
      "bentoTitle": "강력할 뿐만 아니라, 손에 착 감기는 사용감",
      "bentoSubtitle": "모든 디테일이 당신의 일상적인 생산성을 극대화하도록 설계되었습니다.",
      "bentoItems": [
        {
          "title": "0초 백그라운드 즉시 저장",
          "desc": "저장을 누르면 팝업이 즉시 닫히며, 업로드와 서식 처리는 백그라운드에서 조용히 완료됩니다."
        },
        {
          "title": "Notion 페이지 템플릿 바로 적용",
          "desc": "Notion 데이터베이스에 설정된 템플릿을 자동으로 불러와 서식과 기본 속성을 한 번에 적용합니다."
        },
        {
          "title": "최근 10개 히스토리 즉시 조회",
          "desc": "최근 클리핑한 10개 기록을 로컬에 자동 보관하여, 언제든 클릭 한 번으로 빠르게 다시 열 수 있습니다."
        },
        {
          "title": "워크스페이스 및 계정 격리",
          "desc": "개인용 및 팀용 Notion 워크스페이스를 스마트하게 식별하여 다른 계정이나 DB로 잘못 저장되는 일을 방지합니다."
        }
      ]
    },
    "comparison": {
      "badge": "기능 실측 비교 · 과장 없는 팩트",
      "title": "웹 클리퍼 비교",
      "subtitle": "깨진 서식, 엑스박스 이미지, 부담스러운 정기 구독과 작별하세요. 실제 성능과 사용성을 한눈에 비교해 드립니다.",
      "scenarioCol": "실제 사용 시나리오 및 효과",
      "one2notionBadge": "차세대 네이티브",
      "saveToNotionSub": "기존 확장 프로그램",
      "readwiseSub": "스크랩 중계 앱",
      "officialClipper": "Notion 공식",
      "officialSub": "기본 북마크",
      "rows": [
        {
          "name": "대기 없는 초고속 저장 (단축키 지원)",
          "desc": "단축키를 누르면 즉시 닫히고 백그라운드에서 조용히 업로드됩니다",
          "one2notion": {
            "status": "supported",
            "note": "즉시 백그라운드 저장"
          },
          "official": {
            "status": "partial",
            "note": "저장 대기 필요"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "동기화 대기 필요"
          },
          "readwise": {
            "status": "partial",
            "note": "리더 앱 경유"
          }
        },
        {
          "name": "문장 옆에 바로 붙는 인라인 메모",
          "desc": "문맥을 그대로 유지하며 문장 옆에 메모가 떠오릅니다. 페이지 끝에 몰아넣지 않습니다",
          "one2notion": {
            "status": "supported",
            "note": "인라인 원위치 메모"
          },
          "official": {
            "status": "unsupported",
            "note": "하이라이트 미지원"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "문서 맨 끝에 누적"
          },
          "readwise": {
            "status": "partial",
            "note": "별도 테이블로 분리"
          }
        },
        {
          "name": "이미지 엑스박스 방지 (영구 보관)",
          "desc": "원문 글이 삭제되거나 핫링크가 차단되어도 이미지가 영구적으로 깨지지 않습니다",
          "one2notion": {
            "status": "supported",
            "note": "공식 S3 영구 저장"
          },
          "official": {
            "status": "partial",
            "note": "외부 링크 깨짐 빈번"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "무료 버전 깨짐 위험"
          },
          "readwise": {
            "status": "supported",
            "note": "앱 내 보관"
          }
        },
        {
          "name": "화면 캡처 마크업 및 모자이크",
          "desc": "캡처 후 즉시 빨간 박스를 치거나 모자이크 탈민 처리가 가능합니다",
          "one2notion": {
            "status": "supported",
            "note": "마크업 스튜디오 내장"
          },
          "official": {
            "status": "unsupported",
            "note": "캡처 도구 없음"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "원본 이미지만 저장"
          },
          "readwise": {
            "status": "unsupported",
            "note": "캡처 도구 없음"
          }
        },
        {
          "name": "Notion 커스텀 템플릿 즉시 적용",
          "desc": "정성껏 만든 페이지 레이아웃과 속성을 그대로 가져와 저장합니다",
          "one2notion": {
            "status": "supported",
            "note": "템플릿 자동 상속"
          },
          "official": {
            "status": "unsupported",
            "note": "제목만 입력 가능"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "단순 폼 입력"
          },
          "readwise": {
            "status": "unsupported",
            "note": "고정 테이블만 제공"
          }
        },
        {
          "name": "주고받은 이메일 토글 접기 정리",
          "desc": "여러 번 오간 이메일을 작성자별로 접을 수 있게 정리하여 한눈에 파악합니다",
          "one2notion": {
            "status": "supported",
            "note": "회차별 토글 자동 접기"
          },
          "official": {
            "status": "unsupported",
            "note": "빈 페이지 캡처 빈번"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "내용이 뒤섞임"
          },
          "readwise": {
            "status": "partial",
            "note": "단순 텍스트 변환"
          }
        },
        {
          "name": "영수증 및 PDF 인라인 미리보기",
          "desc": "금액과 세금 정보를 자동 입력하며, 노트 내에서 PDF를 직접 넘겨봅니다",
          "one2notion": {
            "status": "supported",
            "note": "데이터 추출+뷰어"
          },
          "official": {
            "status": "unsupported",
            "note": "PDF 미지원"
          },
          "saveToNotion": {
            "status": "unsupported",
            "note": "PDF 판독 불가"
          },
          "readwise": {
            "status": "partial",
            "note": "텍스트만 추출"
          }
        },
        {
          "name": "YouTube 등 동영상 노트 내 바로 재생",
          "desc": "외부 웹사이트로 이동하지 않고 Notion 노트 내에서 전체 화면으로 감상합니다",
          "one2notion": {
            "status": "supported",
            "note": "노트 내 직접 재생"
          },
          "official": {
            "status": "partial",
            "note": "단순 텍스트 링크"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "일반 북마크 형태"
          },
          "readwise": {
            "status": "partial",
            "note": "자막 텍스트만 추출"
          }
        },
        {
          "name": "수식 및 코드 서식 완벽 보존",
          "desc": "LaTeX 수학 공식과 코드 들여쓰기가 깨지지 않고 원본 그대로 유지됩니다",
          "one2notion": {
            "status": "supported",
            "note": "100% 원형 보존"
          },
          "official": {
            "status": "unsupported",
            "note": "들여쓰기 및 서식 깨짐"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "수식 깨짐 발생"
          },
          "readwise": {
            "status": "partial",
            "note": "단순 텍스트 위주"
          }
        },
        {
          "name": "긴 스레드 및 멀티 이미지 한 번에 저장",
          "desc": "트위터 스레드 전체를 한 번에 묶고, 여러 장의 이미지를 깔끔한 갤러리로 배치합니다",
          "one2notion": {
            "status": "supported",
            "note": "전체 스레드+갤러리"
          },
          "official": {
            "status": "unsupported",
            "note": "수집 실패 빈번"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "무료 버전 분량 제한"
          },
          "readwise": {
            "status": "supported",
            "note": "스레드 병합 지원"
          }
        },
        {
          "name": "SNS 핫링크 차단 완벽 우회",
          "desc": "외부 링크 차단을 우회하여 여러 장의 사진도 누락 없이 완벽히 보관합니다",
          "one2notion": {
            "status": "supported",
            "note": "이미지 누락 0%"
          },
          "official": {
            "status": "unsupported",
            "note": "대부분 엑스박스"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "차단으로 깨짐 발생"
          },
          "readwise": {
            "status": "partial",
            "note": "지원 범위 제한적"
          }
        },
        {
          "name": "비용 및 라이선스 모델",
          "desc": "월간 구독료 부담 없이 합리적인 평생 소장과 20% 추천 캐시백 혜택 제공",
          "isText": true,
          "one2notion": "합리적 평생 소장 / 영구 라이선스",
          "official": "무료 (기능 매우 제한)",
          "saveToNotion": "약 $70/년 (정기 구독)",
          "readwise": "약 $120/년 (정기 구독)"
        }
      ]
    },
    "trustAndFaq": {
      "trustBadge": "보안 및 개인정보 보호 약속",
      "trustTitle": "당신의 지식과 데이터는 100% 당신의 것입니다",
      "trustSubtitle": "투명한 개인정보 보호 원칙을 준수하여, 모든 클리핑이 안전하게 보관되도록 보장합니다.",
      "securityBadges": [
        {
          "title": "공식 보안 인증",
          "desc": "Notion 공식 보안 프로토콜을 통해 직접 연결됩니다. 계정 비밀번호를 저장하지 않으며 권한이 투명합니다."
        },
        {
          "title": "중계 서버 0개, 순수한 프라이버시",
          "desc": "클리핑된 내용은 브라우저에서 Notion으로 직접 전송됩니다. 중간 서버가 없어 사용자의 노트를 절대 열람하지 않습니다."
        },
        {
          "title": "지속적인 유지관리 및 호환성 업데이트",
          "desc": "Notion 공식 API 및 Chrome 업데이트에 발맞추어 지속적으로 유지관리되며, 평생 라이선스에도 모든 업데이트가 포함됩니다."
        }
      ],
      "faqBadge": "자주 묻는 질문 · 궁금증 해결",
      "faqTitle": "자주 묻는 질문",
      "faqSubtitle": "가장 궁금해하시는 핵심 질문들을 모아 정리했습니다.",
      "faqs": [
        {
          "q": "구독제가 아닌 일회성 평생 라이선스를 선택한 이유는 무엇인가요?",
          "a": "핵심 생산성 도구는 좋은 의자처럼 한 번 구매하면 영원히 자신의 것이 되어야 한다고 믿습니다. 매달 나가는 구독료 걱정 없이, 한 번의 결제로 평생 업데이트와 지원을 누리실 수 있습니다."
        },
        {
          "q": "확장 프로그램이 저의 개인 노트나 비공개 데이터를 읽거나 저장하나요?",
          "a": "절대 그렇지 않습니다. one2notion은 로컬 브라우저와 Notion 공식 API 간 직접 통신으로 작동하며, 중간에 노트를 저장하는 서버가 전혀 없습니다. 데이터의 소유권은 100% 사용자에게 있습니다."
        },
        {
          "q": "컴퓨터를 바꾸거나 브라우저를 재설치해도 라이선스를 계속 사용할 수 있나요?",
          "a": "네, 가능합니다. 라이선스는 Notion 계정에 귀속되므로 새로운 컴퓨터나 브라우저에서 확장 프로그램을 설치하고 연결된 계정으로 로그인하기만 하면 즉시 활성화됩니다."
        },
        {
          "q": "지원되는 브라우저는 무엇인가요?",
          "a": "Chrome, Edge, Brave, Arc, Opera 등 모든 Chromium 기반 데스크톱 브라우저를 지원합니다."
        },
        {
          "q": "단축키 기능이 지원되나요? 사용자 지정도 가능한가요?",
          "a": "모든 과정에서 단축키를 지원하며 브라우저 확장 프로그램 설정에서 자유롭게 변경할 수 있습니다. 팝업 창에서 Ctrl + Enter (Mac은 ⌘ + Enter)를 누르면 즉시 백그라운드로 저장됩니다."
        },
        {
          "q": "사용 중 문제가 생기면 어떻게 기술 지원을 받나요?",
          "a": "언제든지 faiz2agi@gmail.com 으로 문의 메일을 보내주시면 개발자가 신속히 확인하여 지원해 드립니다."
        }
      ],
      "contactPrefix": "더 궁금한 점이 있으신가요? 다음 주소로 직접 문의해 주세요: ",
      "contactSuffix": " (신속하게 답변해 드립니다)."
    },
    "floatingCta": {
      "text": "지금 시작하기"
    },
    "footer": {
      "tagline": "당신의 세컨드 브레인을 위한 새로운 인풋 파이프라인.",
      "helpText": "사용 가이드",
      "privacyText": "개인정보처리방침",
      "termsText": "서비스 약관",
      "supportEmailLabel": "지원 이메일: ",
      "copyright": "All rights reserved. Notion은 Notion Labs, Inc.의 등록 상표입니다. 본 제품은 독립된 서드파티 확장 프로그램입니다."
    }
  },
  "pt": {
    "header": {
      "guideTitle": "Guia do Usuário",
      "switchLang": "Mudar Idioma"
    },
    "pricing": {
      "regionCn": "🇨🇳 China (WeChat Pay / CNY)",
      "regionGlobal": "🌍 Global (Cartões / USD)",
      "monthlyTab": "Passe Mensal",
      "lifetimeTab": "Vitalício Pro",
      "cnyCardTitle": "Pro Vitalício",
      "globalPassCardTitle": "Global Pass Internacional",
      "cnyPeriod": "/ vitalício",
      "cnyPeriodMonth": "/ + 30 dias",
      "featuresAll": "Todos os recursos inclusos",
      "featuresDevices": "Clipes e dispositivos ilimitados",
      "featuresUpdates": "Atualizações vitalícias e suporte",
      "featuresUpdatesMonth": "Atualizações e suporte no período",
      "getStarted": "Começar Agora",
      "buyMonthlyPass": "Assinar Plano Mensal",
      "buyLifetimePass": "Comprar Licença Vitalícia",
      "permanentActive": "✓ Licença Vitalícia Ativa",
      "buyGlobalPass": "Comprar Global Pass",
      "badge": "Acesso Vitalício · Atualizações Sempre",
      "popularBadge": "Popular",
      "channelWechat": "WeChat Pay",
      "footerNotice": "Após a confirmação do pagamento, vincula-se automaticamente à sua conta Notion. Ativação instantânea sem atrito."
    },
    "cashier": {
      "titleMonth": "one2notion Passe Mensal",
      "titlePro": "one2notion Pro Vitalício",
      "badgeMonth": "Acesso Mensal · 30 dias",
      "badgePro": "Licença Vitalícia · Pagamento Único",
      "descMonth": "30 dias de acesso ilimitado a todos os recursos avançados.",
      "descPro": "Pagamento único, acesso vitalício a todos os recursos avançados:",
      "channelWechat": "WeChat Pay",
      "channelCreem": "Cartão de Crédito / Apple Pay",
      "wechatGuarantee": "Conexão direta WeChat · Ativação instantânea",
      "creemGuarantee": "Conexão direta Creem · Ativação instantânea",
      "popularBadge": "Popular",
      "closeAria": "Fechar",
      "notionIdentityTitle": "Identificação da Conta Notion",
      "boundWithExtension": "✓ Conectado à extensão",
      "noCodeDetected": "Nenhum código detectado",
      "bindNotionAccountTitle": "Conta Notion Conectada",
      "browserAccountLabel": "Sessão atual do navegador",
      "openNotionLogin": "Abrir notion.so para entrar / trocar ↗",
      "emailInputLabel": "E-mail para Receber a Licença",
      "touristEmailLabel": "E-mail do Notion para Licença",
      "referrerCodeTitle": "Código de Indicação",
      "friendCodeTitle": "Código de Convite",
      "inputReferralPlaceholder": "Digite o código (10% OFF)",
      "removeReferrer": "Remover indicação",
      "referralLabel": "Código de Indicação",
      "referralApplied": "{percent}% de desconto aplicado",
      "selfReferralWarning": "Autoindicação não é elegível para desconto",
      "codeFormatError": "Formato: ONE-XXXXXXXX",
      "codeNotFound": "Código de convite não encontrado (sem desconto)",
      "verifying": "Verificando...",
      "autoBindNotice": "A licença será vinculada imediatamente a esta conta Notion e ativada na extensão.",
      "touristAutoBindNotice": "Não é necessário instalar a extensão com antecedência. Instale-a mais tarde e faça login com este e-mail do Notion para ativar instantaneamente.",
      "totalPayable": "Total a Pagar",
      "creatingOrder": "Criando pedido WeChat...",
      "submitWechat": "Confirmar e Pagar via WeChat",
      "creatingCheckout": "Criando sessão de checkout...",
      "submitCreem": "Ir para o Checkout Seguro (Creem)",
      "pollingBadge": "Pagamento via WeChat QR",
      "pollingTitle": "Escaneie com o WeChat para concluir o pagamento",
      "pollingSubtitle": "A página será atualizada automaticamente após a confirmação do pagamento",
      "qrLoading": "Carregando código QR...",
      "payAmountLabel": "Valor:",
      "bindCodeLabel": "Código do Usuário:",
      "returnToEdit": "← Voltar e editar informações",
      "successTitleMonth": "Pagamento Concluído! Passe Mensal Ativado",
      "successTitlePro": "Pagamento Concluído! Pro Vitalício Ativado",
      "successSubtitleMonth": "Sua conta Notion e código foram estendidos por mais 30 dias",
      "successSubtitlePro": "Sua conta Notion e código foram atualizados para o Pro Vitalício",
      "authCodeLabel": "Código de Licença:",
      "boundEmailLabel": "E-mail Notion Conectado:",
      "successTipMonth": "Licença vinculada à sua conta Notion. Use livremente em qualquer navegador com a extensão instalada.",
      "successTipPro": "Licença vitalícia vinculada permanentemente. Use livremente em qualquer navegador com a extensão instalada.",
      "permanentUserBadge": "💎 Já é Membro Vitalício",
      "permanentUserTitle": "Licença Vitalícia já Ativada nesta Conta Notion",
      "permanentUserDesc": "Você já possui acesso vitalício. Basta usar diretamente na extensão sem necessidade de nova compra.",
      "closeAndReturn": "Concluir e Voltar",
      "errorInvalidEmail": "Por favor, insira um e-mail válido para entrega da licença",
      "errorCreateOrderFailed": "Falha ao criar o pedido de pagamento. Tente novamente.",
      "errorCreateCheckoutFailed": "Falha ao criar a sessão de pagamento internacional. Tente novamente.",
      "errorNetwork": "Erro de conexão. Verifique sua internet e tente novamente.",
      "errorTimeout": "O tempo de pagamento expirou. Por favor, tente novamente.",
      "retry": "Tentar novamente"
    },
    "hero": {
      "title1": "Transforme a desordem da Web",
      "title2": "em ativos digitais limpos no Notion",
      "subtitle": "A extensão de navegador leve para usuários do Notion. Elimine ruídos, preserve a tipografia e sincronize destaques inline diretamente para sua base de conhecimento.",
      "button1Text": "Instalar Extensão Chrome Grátis",
      "button2Text": "Ver Plano Vitalício",
      "disclaimer": "Aviso legal: Notion é uma marca registrada da Notion Labs, Inc. one2notion é uma ferramenta independente de terceiros.",
      "pill1": "Salvamento Silencioso em 0s · Sem Espera",
      "pill2": "Armazenamento S3 Oficial · Imagens Sempre Vivas"
    },
    "features": {
      "preview": "Visualizar",
      "badge": "Captura Completa · 6 Recursos Principais",
      "title": "Organize o Conteúdo da Web no Notion com Facilidade",
      "subtitle": "Diga adeus ao copiar e colar bagunçado. Crie um fluxo de entrada limpo e de alto desempenho para o seu Segundo Cérebro.",
      "categories": [
        "Artigos & Threads",
        "E-mails e Faturas",
        "Marcação de Imagem",
        "Destaques Micro-Âncora",
        "Vídeos e Capas",
        "Roteamento Inteligente"
      ],
      "items": [
        {
          "title": "Captura Limpa de Artigos e Posts",
          "desc": "Remova anúncios e distrações automaticamente. Preserve threads do X (Twitter), blocos de código e fórmulas LaTeX com tipografia perfeita.",
          "badge": "Threads do X + Parser Markdown"
        },
        {
          "title": "Organização de E-mails e Faturas em PDF",
          "desc": "Conversas de e-mail organizadas em listas expansíveis. Extraia faturas e recibos em PDF com pré-visualização instantânea no Notion.",
          "badge": "Fatura PDF + Threads em Toggle"
        },
        {
          "title": "Captura de Tela com Anotações e Ajuste de Imagem",
          "desc": "Sem necessidade de ferramentas externas! O Markup Studio integrado permite capturar telas, adicionar setas, retângulos, desfoques e substituir imagens inline.",
          "badge": "Markup Studio Integrado · Sem Atrito"
        },
        {
          "title": "Destaques Micro-Âncora Sem Distração & Comentários Inline",
          "desc": "Diga adeus a barras de ferramentas volumosas que atrapalham sua leitura e cópia. Nossa micro-âncora de 24px fica sutilmente fora do caminho, sincronizando como comentários flutuantes nativos do Notion.",
          "badge": "Micro-Âncora 24px · Fluxo Sem Distrações"
        },
        {
          "title": "Player de Vídeo Integrado no Notion e Capas",
          "desc": "Salve vídeos do YouTube, Bilibili e TikTok com 1 clique. Assista aos vídeos diretamente no Notion e extraia capas em alta definição.",
          "badge": "Reproduzir no Notion + Capa Personalizada"
        },
        {
          "title": "Roteamento Inteligente em 5 Cenários · Arquivamento Automático",
          "desc": "Chega de procurar bancos de dados em listas longas. Artigos vão para sua biblioteca de leitura, vídeos para mídia e recibos para finanças automaticamente.",
          "badge": "Roteamento em 5 Cenários + Sincronização Instantânea"
        }
      ],
      "bentoBadge": "Detalhes Cuidadosos · Design Pensado",
      "bentoTitle": "Mais do que Poderoso, Feito para Fluir",
      "bentoSubtitle": "Cada detalhe foi projetado para eliminar o atrito do seu fluxo de trabalho.",
      "bentoItems": [
        {
          "title": "Salvamento Silencioso Instantâneo",
          "desc": "A janela fecha em milissegundos após clicar em Salvar. O upload ocorre em segundo plano sem interromper seu foco."
        },
        {
          "title": "Herde Templates de Bancos de Dados do Notion",
          "desc": "Leia e aplique templates pré-definidos dos seus bancos de dados do Notion com apenas um clique."
        },
        {
          "title": "Histórico das Últimas 10 Capturas",
          "desc": "Guarda automaticamente os últimos 10 registros localmente. Acesse ou reabra suas notas salvas com um clique."
        },
        {
          "title": "Isolamento Inteligente de Espaços e Contas",
          "desc": "Identifica espaços pessoais e de equipe ativos, garantindo que as notas sempre caiam no banco de dados correto."
        }
      ]
    },
    "comparison": {
      "badge": "Comparativo Real de Recursos",
      "title": "Comparativo de Clippers",
      "subtitle": "Diga adeus a formatações quebradas, imagens perdidas e assinaturas caras. Compare os recursos reais em um só lugar.",
      "scenarioCol": "Cenários Reais e Benefícios",
      "one2notionBadge": "Nova Geração",
      "saveToNotionSub": "Extensão Tradicional",
      "readwiseSub": "App Intermediário",
      "officialClipper": "Notion Oficial",
      "officialSub": "Básico",
      "rows": [
        {
          "name": "Salvar sem Espera (Atalhos Customizáveis)",
          "desc": "Pressione o atalho para salvar e fechar na hora; o upload acontece silenciosamente em segundo plano",
          "one2notion": {
            "status": "supported",
            "note": "Instantâneo e Silencioso"
          },
          "official": {
            "status": "partial",
            "note": "Obrigado a esperar"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Aguarda sincronização"
          },
          "readwise": {
            "status": "partial",
            "note": "Vai pro app leitor"
          }
        },
        {
          "name": "Comentários Anotados ao Lado da Frase",
          "desc": "Mantém o contexto completo; notas flutuam ao lado da frase sem se perder no final da página",
          "one2notion": {
            "status": "supported",
            "note": "Nota Inline Nativa"
          },
          "official": {
            "status": "unsupported",
            "note": "Sem destaques"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Jogado no final"
          },
          "readwise": {
            "status": "partial",
            "note": "Tabela separada"
          }
        },
        {
          "name": "Imagens Nunca Quebram",
          "desc": "Mesmo se o site original apagar o post, as imagens ficam seguras na nuvem oficial da Notion",
          "one2notion": {
            "status": "supported",
            "note": "Armazenamento Permanente"
          },
          "official": {
            "status": "partial",
            "note": "Links quebram fácil"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Plano gratuito quebra"
          },
          "readwise": {
            "status": "supported",
            "note": "Hospedado no App"
          }
        },
        {
          "name": "Captura de Tela com Ferramenta de Desfoque",
          "desc": "Desenhe setas e oculte dados confidenciais diretamente no navegador sem outros apps",
          "one2notion": {
            "status": "supported",
            "note": "Markup Studio Completo"
          },
          "official": {
            "status": "unsupported",
            "note": "Sem ferramenta"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Apenas imagem bruta"
          },
          "readwise": {
            "status": "unsupported",
            "note": "Sem ferramenta"
          }
        },
        {
          "name": "Aplique seus Próprios Templates do Notion",
          "desc": "Carrega automaticamente layouts, ícones e propriedades personalizadas",
          "one2notion": {
            "status": "supported",
            "note": "Template Automático"
          },
          "official": {
            "status": "unsupported",
            "note": "Apenas título"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Formulários básicos"
          },
          "readwise": {
            "status": "unsupported",
            "note": "Apenas tabela fixa"
          }
        },
        {
          "name": "Conversas de E-mail com Toggles por Pessoa",
          "desc": "Várias rodadas de e-mail dobradas ordenadamente; saiba quem falou o quê com clareza",
          "one2notion": {
            "status": "supported",
            "note": "Toggles em 3 Níveis"
          },
          "official": {
            "status": "unsupported",
            "note": "Gera páginas em branco"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Texto desordenado"
          },
          "readwise": {
            "status": "partial",
            "note": "Texto sem formatação"
          }
        },
        {
          "name": "Pré-visualização de Faturas e PDFs na Nota",
          "desc": "Preenche valores e impostos automaticamente; folheie o PDF diretamente na página",
          "one2notion": {
            "status": "supported",
            "note": "Dados Auto + Preview"
          },
          "official": {
            "status": "unsupported",
            "note": "Sem suporte a PDF"
          },
          "saveToNotion": {
            "status": "unsupported",
            "note": "Não lê PDFs"
          },
          "readwise": {
            "status": "partial",
            "note": "Apenas texto"
          }
        },
        {
          "name": "Player de Vídeo Direto na Nota",
          "desc": "Assista a vídeos do YouTube sem precisar abrir novas abas",
          "one2notion": {
            "status": "supported",
            "note": "Player Integrado"
          },
          "official": {
            "status": "partial",
            "note": "Apenas link comum"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Apenas bookmark"
          },
          "readwise": {
            "status": "partial",
            "note": "Apenas transcrição"
          }
        },
        {
          "name": "Fórmulas e Códigos 100% Fidedignos",
          "desc": "Fórmulas matemáticas complexas e indentação de código ficam perfeitamente alinhadas",
          "one2notion": {
            "status": "supported",
            "note": "Fidelidade Total"
          },
          "official": {
            "status": "unsupported",
            "note": "Formatação quebra"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Fórmulas falham"
          },
          "readwise": {
            "status": "partial",
            "note": "Focado em texto"
          }
        },
        {
          "name": "Threads Completas e Galerias de Imagens",
          "desc": "Salve uma sequência inteira do Twitter e organize várias fotos em galerias elegantes",
          "one2notion": {
            "status": "supported",
            "note": "Thread + Galeria"
          },
          "official": {
            "status": "unsupported",
            "note": "Falha com frequência"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Corte no plano grátis"
          },
          "readwise": {
            "status": "supported",
            "note": "Mescla threads"
          }
        },
        {
          "name": "Resistência a Bloqueio de Imagens Externas",
          "desc": "Evita bloqueios de hotlinking e guarda múltiplas imagens sem perdas",
          "one2notion": {
            "status": "supported",
            "note": "Zero Fotos Perdidas"
          },
          "official": {
            "status": "unsupported",
            "note": "Imagens quebradas"
          },
          "saveToNotion": {
            "status": "partial",
            "note": "Sujeito a erro 403"
          },
          "readwise": {
            "status": "partial",
            "note": "Suporte limitado"
          }
        },
        {
          "name": "Preços e Investimento",
          "desc": "Sem mensalidades recorrentes. Acesso vitalício acessível e 20% de comissão de afiliados",
          "isText": true,
          "one2notion": "Vitalício Acessível / Permanente",
          "official": "Grátis (Recursos Mínimos)",
          "saveToNotion": "~$70 / ano recorrente",
          "readwise": "~$120 / ano recorrente"
        }
      ]
    },
    "trustAndFaq": {
      "trustBadge": "Garantia de Segurança e Privacidade",
      "trustTitle": "Seus Dados Pertencem 100% a Você",
      "trustSubtitle": "Mantemos padrões rígidos de privacidade zero-trânsito para que suas notas fiquem sempre seguras.",
      "securityBadges": [
        {
          "title": "Autenticação Oficial Segura",
          "desc": "Conecta diretamente pelo protocolo oficial do Notion. Não salvamos senhas e as permissões são transparentes."
        },
        {
          "title": "Zero Trânsito em Servidores",
          "desc": "As notas vão direto do seu navegador para o Notion. Não temos servidores intermediários e nunca inspecionamos seus dados."
        },
        {
          "title": "Manutenção Contínua e Atualizações",
          "desc": "Mantido ativamente em sincronia com atualizações do Notion e Chrome. A licença vitalícia inclui melhorias futuras."
        }
      ],
      "faqBadge": "Perguntas Frequentes · Sem Dúvidas",
      "faqTitle": "Perguntas Frequentes",
      "faqSubtitle": "Tudo o que você precisa saber sobre licenças, privacidade e funcionamento.",
      "faqs": [
        {
          "q": "Por que escolher uma licença vitalícia em vez de assinatura anual?",
          "a": "Acreditamos que ferramentas fundamentais de produtividade devem ser suas para sempre, como uma boa cadeira. Sem mensalidades ou anuidades intermináveis—compre uma vez e aproveite atualizações vitais."
        },
        {
          "q": "A extensão lê ou armazena minhas notas privadas?",
          "a": "De forma alguma. O one2notion conecta seu navegador diretamente às APIs oficiais do Notion, sem qualquer servidor ou banco de dados intermediário. Seus dados permanecem 100% seus."
        },
        {
          "q": "Ainda posso usar minha licença se trocar de computador?",
          "a": "Sim, com certeza. A licença é vinculada à sua conta do Notion. Basta instalar a extensão em qualquer novo navegador e fazer login na conta vinculada para ativação automática."
        },
        {
          "q": "Quais navegadores são compatíveis?",
          "a": "Compatível com Google Chrome, Microsoft Edge, Brave, Arc, Opera e todos os navegadores desktop baseados em Chromium."
        },
        {
          "q": "Quais atalhos de teclado são suportados? Posso personalizá-los?",
          "a": "Totalmente navegável por atalhos e personalizável nas configurações de extensões do navegador. Na janela de captura, aperte Ctrl + Enter (⌘ + Enter no Mac) para salvar instantaneamente em segundo plano."
        },
        {
          "q": "Como posso obter suporte se encontrar algum problema?",
          "a": "Envie um e-mail a qualquer momento para faiz2agi@gmail.com. Investigamos e respondemos o mais rápido possível."
        }
      ],
      "contactPrefix": "Dúvidas adicionais? Entre em contato diretamente pelo e-mail ",
      "contactSuffix": ". Responderemos o mais rápido possível."
    },
    "floatingCta": {
      "text": "Começar Agora"
    },
    "footer": {
      "tagline": "Redefinindo o fluxo de entrada para o seu Segundo Cérebro.",
      "helpText": "Ajuda e Documentação",
      "privacyText": "Política de Privacidade",
      "termsText": "Termos de Serviço",
      "supportEmailLabel": "Suporte: ",
      "copyright": "Todos os direitos reservados. Notion é uma marca registrada da Notion Labs, Inc. Este produto é uma ferramenta independente de terceiros."
    }
  }
}

export default LOCALES
