# Task 6 交付报告: [Frontend/UI] 官网推广与提现中心独立大盘页面 (pages/affiliate.js)

## 1. 任务背景与产品价值 (Background & Value)
承接 Chrome 扩展端解耦后的外跳跳转，彻底消除 404 错误。在官方网站（NotionNext，域名 `https://clipper.one2agi.com`）构建全新、顶级信任感的 Web 推广与提现中心（`pages/affiliate.js`），支持国内支付宝与国际 Wise 双轨结算、实时公开市场汇率折算、Node 原生 Scrypt 提现密码体系、渐进式重置与单表独占状态机。

---

## 2. 核心功能与架构实现 (Features & Architecture)

### 2.1 凭证提取与即时清洗 (Hash Token & Seamless Hydration)
- 页面加载瞬间自动解析 `window.location.hash` 中的 `#token=LIC2...`；
- 抓取后写入 `sessionStorage`，并立即调用 `window.history.replaceState` 清洗地址栏，封死 Token 泄露风险；
- 携带 Bearer Token 请求 `/api/affiliate/info`，毫秒级水合大盘数据。

### 2.2 首次进入地域引导与顶部常驻双模胶囊 (Region Routing & Capsule Switcher)
- 首次访问弹出地域选择模态框：
  - 🇨🇳 **中国大陆**：支付宝打款，人民币按实时汇率等值发放，免手续费；
  - 🌐 **国际海外**：Wise 本地银行打款，支持 USD / EUR / GBP / AUD / CAD 等原币直达；
- 选择结果持久化至 `localStorage`；
- 顶部导航栏提供常驻双模切换胶囊，支持随时一键无缝切换。

### 2.3 方案 A：首次登录提现安全密码设定 (Initial Password Setup Modal)
- 当用户通过合法 Token 访问且 `has_password === false` 时，自动弹出毛玻璃安全密码设置弹窗；
- 只读展示 Notion 账号与专属邀请码，输入两次密码（6~32 位）后调用 `POST /api/affiliate/password` (`action: 'init'`)；
- 设置成功后 Toast 提示并更新状态，终生不再重复弹出。

### 2.4 公开名片模式 vs 认证大盘模式 (Public Card vs Dashboard)
- **公开名片模式**：无 Token / 未登录访客展示精美推广卡片、邀请特权福利（双方 24h Pro、满 3 单免单、40% 现金返佣）与插件安装入口；
- **推荐人登录弹窗**：支持多设备/手机端输入 Notion 邮箱 + 用户专属码 + 提现密码，调用 `action: 'login'` 原地无刷新登入大盘；
- **认证大盘模式**：展示 USD 余额、参考折算金额、专属推广链接一键复制、提现管理与密码修改入口。

### 2.5 渐进式改密与防撞库找回 (Progressive Password Recovery)
- **常规阶段**：输入原密码 + 新密码 + 确认密码提交 `action: 'change_with_old'`；
- **错误保护**：连续输错 5 次后，界面自动渐进式展开为 6 位邮箱验证码模式，调用 `/api/affiliate/send-verify-code` 并提交 `action: 'reset_with_code'`。

### 2.6 国内支付宝面板 (Domestic Alipay Panel)
- 展示 USD 余额 + 实时汇率计算的预计 CNY 到账金额；
- 官方免责法定声明与实名认证强提醒；
- 首次绑定表单与换绑验证码流程；
- 提现表单（$30 起提）与单笔独占互斥锁（`待打款` 状态下按钮置灰为 `[ 审核打款中，完成后可发起下一笔 ]`）。

### 2.7 国际 Wise 级联面板 (Overseas Wise Panel)
- 跨境手续费用户承担与英文实名退票强提示；
- 级联国家表单与前端实时算法校验：
  - 🇪🇺 欧洲区：IBAN MOD-97 校验和算法；
  - 🇺🇸 美国：Fedwire / ACH 9 位加权校验算法 + Account Number + Checking/Savings + 英文住址；
  - 🇬🇧 英国：6 位 Sort Code (`XX-XX-XX`) + 8 位 Account Number；
  - 🇦🇺 澳大利亚：6 位 BSB (`XXX-XXX`) + Account Number；
  - 🇨🇦 加拿大：5 位 Transit + 3 位 Institution + Account Number；
  - 🌐 其他国家：SWIFT / BIC Code + Account Number；
- 提现提交与 $30 起提校验、互斥锁状态联动。

### 2.8 防抖与 Loading 保护
- 所有表单与操作按钮均配置 `disabled={loading}` 属性与加载指示器，杜绝重复提交。

---

## 3. 测试与验证结果 (Verification & Test Summary)

- **全量 Jest 自动化测试通过**：
  - `__tests__/pages/affiliate.test.js`：6/6 PASSED
  - `__tests__/pages/api/affiliate/info.test.js`：11/11 PASSED
  - `__tests__/pages/api/affiliate/withdraw.test.js`：9/9 PASSED
  - `__tests__/pages/api/affiliate/password.test.js`：23/23 PASSED
  - `__tests__/pages/api/affiliate/send-verify-code.test.js`：9/9 PASSED
  - `__tests__/pages/api/affiliate/bind-alipay.test.js`：9/9 PASSED
  - `__tests__/lib/bankValidators.test.js`：26/26 PASSED
  - **总计：93/93 测试 100% 全部通过**
- **代码提交**：
  - Commit SHA: `ed45dfc8f`
  - Commit Subject: `feat(pages): implement standalone web affiliate portal with dual-mode payout, password setup, and live FX`
