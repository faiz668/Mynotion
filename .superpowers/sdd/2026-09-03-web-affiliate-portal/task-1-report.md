# Task 1 Implementation Report: [Backend/Lib] 跨国银行清算算法工具函数 (lib/bankValidators.js)

## 1. 任务概述与交付状态
- **任务名称**: 跨国银行清算算法工具函数 (`lib/bankValidators.js`)
- **交付状态**: **DONE**
- **代码仓库**: `/home/morav/myblog/NotionNext`
- **提交哈希**: `99f258fc3 feat(affiliate): add bank validators for IBAN, US routing, UK sort code, and AU BSB`
- **依赖说明**: 零第三方 npm 依赖，基于纯数学算法与精准字符串处理。

---

## 2. 核心算法与实现规范

### 1) 国际银行账号验证 (`validateIBAN`)
- **预处理**: 去除所有空格与连字符，统一转为大写。
- **结构校验**: 长度限制 15 至 34 字符，前 2 位国家码、第 3-4 位校验码，后续 11-30 位 BBAN 字母数字。
- **移位与编码**: 前 4 位移至尾部，字母字符转换为 `10~35`（`A=10 ... Z=35`）。
- **防溢出大数模 97 算法**: 采用 7 位步长分块取模计算 `(remainder * 10^k + chunk) % 97`，彻底避免 JavaScript 64 位双精度浮点数（IEEE-754）溢出。
- **校验逻辑**: 余数恒等于 1 时判定有效。

### 2) 美国美联储路由号验证 (`validateUSRoutingNumber`)
- **预处理与格式**: 去除空格/连字符，严格匹配 9 位纯数字 (`/^\d{9}$/`)。
- **ABA / Fedwire 加权校验和算法**:
  $$\left[ 3 \times (d_1 + d_4 + d_7) + 7 \times (d_2 + d_5 + d_8) + 1 \times (d_3 + d_6 + d_9) \right] \pmod{10} = 0$$
- **校验逻辑**: 校验和模 10 为 0 时判定有效。

### 3) 英国清算代码验证与格式化 (`validateUKSortCode`)
- **预处理与格式**: 校验 6 位数字输入。
- **格式化输出**: 自动格式化为 `XX-XX-XX` 标准展示形态。

### 4) 澳大利亚 BSB 代码验证与格式化 (`validateAUBSB`)
- **预处理与格式**: 校验 6 位数字输入。
- **格式化输出**: 自动格式化为 `XXX-XXX` 标准展示形态。

---

## 3. TDD 测试覆盖与验证结果

- **测试文件**: `__tests__/lib/bankValidators.test.js`
- **执行命令**: `npm test __tests__/lib/bankValidators.test.js`
- **测试结果**: **15 / 15 Passed (100%)**
- **用例矩阵**:
  1. `validateIBAN`: 包含德国 (DE)、英国 (GB)、法国 (FR)、荷兰 (NL) 等有效样例；篡改校验位失败用例；超长/超短用例；非法字符与异常输入 (null/undefined/number) 兜底。
  2. `validateUSRoutingNumber`: 包含摩根大通、美洲银行、达拉斯联储等有效路由号；加权校验和篡改失败用例；位数不足/超长/含字母/异常输入用例。
  3. `validateUKSortCode`: 包含连字符、空格、纯数字格式化为 `XX-XX-XX`；非 6 位或含字母的错误返回；异常输入兜底。
  4. `validateAUBSB`: 包含连字符、空格、纯数字格式化为 `XXX-XXX`；非 6 位或含字母的错误返回；异常输入兜底。

---

## 4. 涉及文件清单
- 新建: [`lib/bankValidators.js`](file:///home/morav/myblog/NotionNext/lib/bankValidators.js)
- 新建: [`__tests__/lib/bankValidators.test.js`](file:///home/morav/myblog/NotionNext/__tests__/lib/bankValidators.test.js)
- 报告: [`task-1-report.md`](file:///home/morav/myblog/NotionNext/.superpowers/sdd/2026-09-03-web-affiliate-portal/task-1-report.md)
