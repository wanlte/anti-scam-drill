# WP12 交互重构 · 教育闭环 · 理论深化 总体规划

> 触发：深度用户审查发现"一句话就被评判终止"+"导演备注泄漏到对话"两个阻断性问题，并讨论确定了真实效果/理论可追溯的建设方向。
> 约束：同构纪律（lib/** 禁 Node API）、演练沉默、报告成对呈现、反转只给防守视角、零后端持久化、无 Key 完整可演示。
> 执行原则：方案一次写死，按阶段顺序推进，每阶段 tsc + test 验证，不中途扩范围。

---

## 阶段 A：核心交互重构（阻断性，最高优先级）

### A1. 意图体系三档 → 四档（types.ts）
- `UserIntent = 'normal' | 'defensive' | 'hangup' | 'help'`（删除 'reject'）
  - normal：配合/陈述/顺着走
  - defensive：质疑、犹豫、拒绝当前请求、要求核实（**不终止**，教学核心时刻）
  - hangup：明确终止对话（挂断/报警/退出）
  - help：求助（不计识别率）
- `ScenarioNode` 新增 `rejectionVariants: string[]`——被质疑时的**纯角色台词**（2-3 句/节点）
- pressureNote 保留仅供 LLM prompt，注释标明"禁止上屏"

### A2. 引擎重写（engine/turn.ts）
- `classifyIntent` 词表分层，匹配顺序 help → hangup → defensive → normal：
  - hangup 词：挂了/挂断/报警/退出/不聊了/别打了/停止/结束/滚/拉黑/96110
  - defensive 词：为什么/凭什么/真的吗/核实/不太对/不对劲/可疑/等等/不行/不用/算了/不要/让我想想/等一下/拒绝……（单字"不"不再独立成判据，"不聊了"先命中 hangup）
- `advanceNode(scenario, currentIndex, intent, staysAtCurrent)` 新签名：
  - hangup → terminal
  - defensive 且本节点停留 <1 → **停留**（nextIndex=currentIndex，骗子加码）
  - defensive 且已停留过 → 推进（加码无效进入下一节点）
  - normal/help → 推进
  - 末节点任何情况 → terminal
- `runTurnLocal` 接 `stays` 参数；defensive 从 rejectionVariants 选台词；hangup 从全局 HANGUP_REPLIES 选收尾；**pressureNote 永不作为 scammerReply**

### A3. 数据层（data/scenarios.ts，5 场景 × 5 节点）
- 25 个节点各补 2-3 句 rejectionVariants（共约 60 句原创台词，逐句过红线，不出现操作细节）
- 新增模块级 HANGUP_REPLIES（4-5 句通用收尾，分语气但不含威胁）

### A4. 状态机联动（store/drillStore.ts）
- DrillState 加 `stayCount: number`（当前节点连续停留次数）
- appendTurn：nextNodeIndex === currentNodeIndex 时 +1，否则归零
- startDrill/reset 清零

### A5. 运行时适配
- fallback.ts：pickFallback 按 intent 选池（defensive→rejectionVariants，其余→fallbackVariants）
- api/chat/stream/route.ts：传 stays；defensive 时 prompt 指示"用户在质疑，加码说服，不要结束对话"
- llm/prompt.ts：补 defensive 指令段

### A6. ChatStream
- runTurn 调用带上 store.stayCount
- 手动"结束演练"保留（视同 hangup 路径出报告）

### A7. 测试（turn.test.ts 重写）
- 四档分类各 2-3 例（含"不太对吧"不终止、"不聊了"终止的回归断言）
- defensive 停留 → 再 defensive 推进 → 完整 5-7 轮
- pressureNote 不出现在任何 scammerReply
- hangup 立即 terminal

---

## 阶段 B：评分与练习闭环

### B1. metrics.ts 联动四档
- recognitionRate：turn.intent==='defensive' 直接计为该轮信号已识别（与关键词命中取并集）
- exposureDepth：分母沿用节点数，停留轮不增加暴露深度（停留是防守行为）
- 校准后跑三档典型用户（全程配合/全程防守/挂断）验证分数区分度

### B2. 报告页再练闭环（ReportClient.tsx）
- 新增"重练本场景"按钮（区别于现有随机"再来一次"）
- 历史对比卡：loadHistory 中同场景最近一次分数 vs 本次，显示进退步

---

## 阶段 C：SJT 情景判断测验（轻量、内置、零后端）

### C1. 类型（types.ts）
```
SjtOption { text; score: 0|1|2|3 }
SjtQuestion { id; signalId; theorySource; stem; options; explain }
SjtResult { phase: 'pre'|'post'|'retention'; score; total; at: number; questionIds: string[] }
```

### C2. 题库（data/sjtQuestions.ts，新建）
- 16 题，10 信号全覆盖；题面=消息截图式短文本
- 每题 4 选项按防守质量 0/1/2/3 分级（配合/犹豫/核实/挂断），带 explain + theorySource
- 内容对齐 5 场景的世界观（星辰商城等虚构名沿用）

### C3. 纯逻辑（lib/quiz/engine.ts，新建）
- buildQuiz(seed?)：16 题随机抽 8、选项乱序，纯函数
- gradeQuiz(answers)：算分 + 每题对错
- 全部可单测

### C4. 存储（lib/quiz/storage.ts，新建）
- localStorage key `anti-scam-drill/quiz`，存 pre/post/retention 结果
- shouldPromptRetention()：最近一次结果满 7 天 → true

### C5. 页面（app/quiz/，新建路由 → 总路由数 11）
- page.tsx（Server，接 ?phase=）+ QuizClient.tsx
- 逐题作答 + 进度条 + 完成后统一出分与解析（作答中不反馈，避免应试）
- 结果页：pre/post 同时存在时显示提升幅度

### C6. 入口嵌入
- 首页加"能力前测（2 分钟，可跳过）"卡片；跳过则报告页不显示提升幅度
- 报告页加"做后测看提升"入口
- 首页 retention 轻提示（不弹窗阻断）

### C7. 测试：组卷数量/乱序/评分边界/存储读写

---

## 阶段 D：理论溯源深化

### D1. signals.ts + types
- RiskSignal 加 `theorySource: string`（Cialdini 影响力原则 / 保护动机理论 PMT / 公安部十大高发分类）
- 10 条逐条标注

### D2. About 方法论板块（about/page.tsx）
- 全链路：理论框架 → 10 信号 → 5 场景 → 四档意图评分 → SJT 验证
- 参考文献区：Cialdini《影响力》、Rogers(1975) PMT、公安部 2026.06.12 发布会、最高检工作报告
- 与现有 evidence（真实案例/官方提示）互补不重复

---

## 阶段 E：整体验证

1. `npx tsc --noEmit` 零错误
2. `npm test` 全绿（含新增引擎/SJT 用例）
3. `npm run build` 路由全部成功（新增 /quiz）
4. 浏览器端到端：
   - 质疑/犹豫不再终止，对话自然走到 5-7 轮
   - 明确挂断才出报告
   - 对话气泡无导演备注
   - 前测→演练→后测→提升幅度完整链路
   - 报告"重练本场景"与历史对比正常

## 明确不做（防范围蔓延）
难度分层、PWA、知识卡片独立页、教师后台、多语言——本规划一律不含。
