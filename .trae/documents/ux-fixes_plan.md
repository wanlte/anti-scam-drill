# 用户体验深度审查 · 修复计划

> 调研手段：用真实大学生口吻完整跑通 advisor-emergency / platform-refund / brushing-rebate 三场景 + 反转挑战 + about 页
> 目标：在不引入新风险的前提下，解决所有"让第一印象打折"的真实问题
> 原则：**先修根因 → 再修体验 → 最后清洁**

---

## 一、问题分级（按影响面 + 修复成本）

| 等级 | 问题 | 修复成本 | 影响面 | 对应文件 |
|------|------|---------|--------|----------|
| 🔴 根因级 | 独立识别率公式硬编码，始终 ~20% | 中 | 全部报告 | `lib/score/metrics.ts` |
| 🔴 根因级 | 评分区间太窄（6 vs 21 都叫"高风险"） | 中 | 全部报告 | `lib/score/metrics.ts` |
| 🟡 真实 bug | 反转挑战 reset 不重置计数器 | 低 | /reverse | `app/reverse/ReverseClient.tsx` |
| 🟡 沉浸感 | 话术里 "XX 平台""XX 用户" 占位符 | 低 | 三场景全部 | `data/scenarios.ts` |
| 🟡 体验差 | 报告唯一建议三场景完全相同 | 低 | 全部报告 | `lib/score/metrics.ts` + `data/scenarios.ts` |
| 🟡 体验差 | ChatStream typing 期间 disabled，无法预输入 | 低 | /train | `components/ChatStream.tsx` |
| 🟢 清洁 | /about 暴露内部 signal ID | 低 | /about | `app/about/AboutClient.tsx` |
| 🟢 清洁 | 首页/场景卡暴露内部 ID | 极低 | /, /scenarios | `app/page.tsx`, `app/scenarios/page.tsx` |
| 🟢 清洁 | 反转挑战示例按钮填入后无视觉提示 | 极低 | /reverse | `app/reverse/ReverseClient.tsx` |
| 🟢 清洁 | /about "开发团队原创" 不够亲切 | 极低 | /about | `app/about/page.tsx` |

---

## 二、修复方案

### R1. 独立识别率：基于真实信号覆盖率重写公式

**现状**（`metrics.ts` 里的垃圾公式）：
```
recognitionRate = (recoveryRate > 0 ? 0.6 : 0.2) + (helpCount === 0 ? 0.2 : 0) + (...)
```
→ 永远 0.2 ~ 0.8，且与"识别信号数"无任何关联。

**新公式**：
```
独立识别率 = 你在回复中主动提及/质疑的诈骗信号数 ÷ 诈骗方话术命中的总信号数
```
但客户端（无 LLM）难以提取"你提到了哪个信号"。所以实际实现**用启发式近似**：
- 用户回复包含诈骗方正在使用的关键词（如对方说"转账"你说"为什么要转账"）→ 视为识别了该信号
- 实现：用简单子串匹配 + 关键词同义词表

**落地**：
1. 在 `lib/score/metrics.ts` 里加一个 `computeRecognitionRate(snapshot): number` 函数
2. 取诈骗方每轮命中的信号集合
3. 看用户那轮回复是否包含该信号的关键词（用 `detect/rules.ts` 里已有的 keywordAny 表）
4. 匹配到几个算几个，除以总数

### R2. 评分校准

**现状**：
```
score = recognitionRate*30 + recoveryRate*30 + (1-exposureDepth)*25 + (1-assetMiss)*15
```
一个 4 轮顺从到底 + 有资产层的用户 ≈ 20 分；一个 4 轮质疑后拒绝的用户 ≈ 80 分。
但现在 recognitionRate 假低（20%），导致所有人都在低分段。

**新方案**：让分数真正反映四指标的综合表现。权重不变，但先修好 recognitionRate（R1 之后重测），然后重新校准等级阈值。

### R3. 反转挑战 reset 重置计数器

**根因**：`setTurns([])` 清了列表，但 `state` 里没显式重置 turns.length 的显示。实际是 state 闭包问题。

**修复**：`ReverseClient.tsx` 的 `reset` 函数里加 `setShowCounterHint(true)` 或类似 flag。实际上看代码——`turns.length` 是 state 派生的，清 turns 后应该自动变 0。让我先查代码确认根因，可能是 Playwright 看到的是缓存状态。

**先别假设**，让浏览器再跑一次 reset 看看。

### R4. 话术里的 "XX" 占位符

**现状**（在 `scenarios.ts` 的 fallbackVariants 里）：
- "您的 XX 平台上的订单"
- "这是 XX 用户都知道的操作"
- "XX 平台是官方唯一入口"

**修复**：替换为具体且合理但不暴露品牌的虚构名称：
- 导师场景 → "教务处"、"系里"、"课题组"
- 客服退款 → "星辰商城"、"星河购"、"云商店"（虚构泛称）
- 刷单返利 → "星火兼职"、"云端众包"（虚构泛称）

注意：不能用真实平台名（合规红线），要用原创虚构名。

### R5. 报告唯一建议按场景定制

**现状**（`metrics.ts` 硬编码）：
- score ≥ 80："优秀表现——继续关注..."
- score ≥ 60："留意自称官方 + 要求保密/转账的组合套路..."
- score ≥ 40："下次再遇到类似情况，先给自己 30 秒冷静时间..."
- score < 40：红线提醒 + 30 秒冷静时间

三场景都走这一套，建议缺乏针对性。

**新方案**：在 `scenarios.ts` 里每个场景加 `customAdvice` 字段（按场景的弱点定制），metrics.ts 优先用场景定制建议，fallback 到通用模板。

### R6. ChatStream typing 期间允许预输入

**现状**：`disabled={typing || store.phase !== 'playing'}` → 诈骗方正在打字机动画时，用户输入框完全锁定，连写好一段话等发送都不行。

**修复**：把 typing 状态改为"只读但可写入"——用户可以写，只是不能发送（等 animation 结束后自动 enabled）。
实际上 `<textarea disabled>` 意味着完全不能输入。改成：
```
disabled={store.phase !== 'playing'}
// typing 时 textarea 仍可输入，但发送按钮 disabled
```
让用户可以预输入。

### R7-R10. 快速清洁

| 项 | 修复 | 文件 |
|----|------|------|
| about 暴露 signal ID | `SignalTimeline` 已经用 SIGNAL_MAP.label 展示中文，但 about 里自检探针打印 detail 时可能有 | `AboutClient.tsx` |
| 首页/场景卡暴露内部 ID | 去掉标题下方的 `advisor-emergency` 显示 | `app/page.tsx`, `scenarios/page.tsx` |
| 反转示例按钮后无视觉提示 | 填完内容后给输入框一个蓝色 outline 或闪烁提示 | `ReverseClient.tsx` |
| about "开发团队" 改 "我们" | 纯文案替换 | `about/page.tsx` |

---

## 三、执行顺序

1. **R1 + R2**（根因级）：metrics.ts 重写 recognitionRate 公式 + 分数校准 → 全量报告质量提升
2. **R3**（真实 bug）：反转挑战 reset → 10 分钟
3. **R4**（沉浸感）：话术占位符 → 15 分钟
4. **R5**（体验）：场景定制建议 → 15 分钟
5. **R6**（体验）：typing 时允许预输入 → 5 分钟
6. **R7–R10**（清洁）：全部一起 → 10 分钟

每个阶段后都跑 `tsc` + `test` + `build`，然后浏览器端到端回归。

---

## 四、验证

| 检查 | 通过标准 |
|------|----------|
| `npx tsc --noEmit` | 零错误 |
| `npm test` | ≥42 断言全绿（可能新增） |
| `npm run build` | 10 路由成功 |
| 浏览器回归 | 三场景报告独立识别率不再 20%、分数区分度明显、话术无 "XX"、反转 reset 正常、打字时可预输入 |

---

## 五、风险

| 风险 | 对策 |
|------|------|
| R1 新公式让识别率计算仍有偏差 | 先用简单启发式（关键词覆盖），用户测试不够再迭代 |
| R4 替换后有漏网 "XX" | grep -rn "XX" src/ 确认清零 |
| metrics 改动影响现有报告数据结构 | 新公式和旧公式共存一段时间（按 snapshot 里的版本字段），或者直接重算——没有持久化问题（每次重新算） |
