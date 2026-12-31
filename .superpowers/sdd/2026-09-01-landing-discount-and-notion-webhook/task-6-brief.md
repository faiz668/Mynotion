# Task 6 Brief: NotionNext 全量测试核验与质量门禁验收

## 必读规范与技能 (Mandatory Documents & Skills)
- **研发准则**：`AGENTS.md` (全量测试 100% 通过、类型检查 0 报错、构建成功)
- **业务规格说明**：`/home/morav/projects/notion-clipper/docs/SPEC_ACCOUNT_CENTER_REFERRAL_DISCOUNT_AND_SECURITY.md` (全 AC 验收)
- **实施计划来源**：`/home/morav/projects/notion-clipper/docs/superpowers/plans/2026-09-01-landing-discount-and-notion-webhook.md` (Task 6)

## 工作目录 (Working Directory)
- 根目录：`/home/morav/myblog/NotionNext`

## 契约与功能规格 (Contract & Requirements)
1. **全量测试套件执行**:
   - 运行 `npm test`，确保所有 Jest 测试套件 100% PASS（0 failures）。
2. **构建与类型验证**:
   - 运行 `npm run build`，确保所有页面及 API 路由编译打包无报错。
3. **最终提交与收官报告**:
   - 若有未提交的改动或收官标记，执行 Git commit。
   - 编写最终执行报告至 `/home/morav/myblog/NotionNext/.superpowers/sdd/2026-09-01-landing-discount-and-notion-webhook/task-6-report.md`。

## 执行步骤
1. 执行 `npm test` 并记录测试输出。
2. 执行 `npm run build` 并确认构建状态。
3. 产出报告并提交。
