# Task 2 执行报告: 服务端支付下单接口防篡改与价格安全重算

## 1. 任务概述 (Overview)
- **任务目标**: 在支付下单接口 `POST /api/pay/create-order` 中确立服务端绝对计费主权，彻底废弃前端传入的 `amount` 字段；为 `clipper-pro` 引入裂变邀请码服务端存在性核验与百分比动态折扣计算，并在自荐、非法格式或月度会员场景下严格保持原价。
- **状态 (Status)**: `DONE`
- **Git Commit Hash**: `3e55cdb52edbb44e579f0f400dcd1ceedd8eaf31`

## 2. 交付物清单 (Deliverables)
- 测试文件：[`__tests__/pages/api/pay/create-order-discount.test.js`](file:///home/morav/myblog/NotionNext/__tests__/pages/api/pay/create-order-discount.test.js)
- 核心代码：[`pages/api/pay/create-order.js`](file:///home/morav/myblog/NotionNext/pages/api/pay/create-order.js)

## 3. TDD 执行全流程 (TDD Execution Flow)
1. **RED 阶段**:
   - 编写针对防篡改与折扣安全计算的单元测试 `__tests__/pages/api/pay/create-order-discount.test.js`。
   - 运行 `npm test -- __tests__/pages/api/pay/create-order-discount.test.js` 验证红灯，确认未实现邀请码折扣核验前用例失败。
2. **GREEN 阶段**:
   - 在 `pages/api/pay/create-order.js` 中引入 `deriveUserCode`, `isValidUserCode`, `lookupUserByCodeInNotion`, `redisClient`。
   - 实现服务端价格重算：
     - 忽略前端恶意传入的 `req.body.amount`；
     - 仅对 `clipper-pro` 允许邀请码折扣；
     - 严格校验 `isValidUserCode(cleanRef)` 及买家非自荐规则；
     - 查询 Redis (`clipper:code:${cleanRef}`) 与 Central Notion 数据库校验有效性；
     - 校验通过后，基于 `CLIPPER_REFERRAL_DISCOUNT_PERCENT` 动态计算折后金额向 Z-Pay 发起下单；
     - `param` 中记录规范化的 `ref`, `buyer_code`, `uid` 等元数据。
   - 再次运行测试，全部用例通过（GREEN）。
3. **REFACTOR & VERIFY 阶段**:
   - 验证所有关联的支付与记账测试套件（9 个测试套件，150 个用例全部 100% PASS）。
4. **COMMIT 阶段**:
   - 提交信息：`feat(pay): enforce server-side price recalculation and discount verification in create-order`。

## 4. 测试覆盖与结果 (Test Coverage)
- `__tests__/pages/api/pay/create-order-discount.test.js` (7/7 用例通过):
  - `should ignore frontend amount: 0.01 and charge 125.10 with valid referral code for clipper-pro`
  - `should NOT discount for monthly product even with valid referral code`
  - `should NOT discount if referral code is self-referral (buyerCode match)`
  - `should NOT discount if referral code is self-referral (derived buyerUid match)`
  - `should NOT discount if referral code does not exist in Notion or Redis`
  - `should respect custom CLIPPER_REFERRAL_DISCOUNT_PERCENT (e.g. 20% -> 111.20)`
  - `should include correct metadata in param passed to createNativeOrder`
- 关联全量支付测试：`__tests__/pages/api/pay/create-order.test.js`, `__tests__/pages/api/pay/notify.test.js`, `__tests__/pages/api/pay/verify-ref.test.js` 等均 100% 通过。
