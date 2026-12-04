# 反诈演练场 实施计划

> 配套设计文档：[2026-12-04-ai-anti-scam-drill-design.md](../../docs/superpowers/specs/2026-12-04-ai-anti-scam-drill-design.md)
> 本计划只写"怎么建、按什么顺序建、每步怎么算完成"，产品决策以设计文档为准；两者冲突时以设计文档为准并回头修订本计划。

---

## 一、仓库调研结论

1. **绿地工程**：仓库当前只有 `.gitignore` 与设计文档，git 已初始化（master，commit `f4de107`），无任何代码、无依赖、无构建配置。
2. **工具链**：本机 Node v24.14.1 / npm 11.11.0，可直接使用现代版 Next.js；Shell 为 PowerShell 5（无 `&&` 链接、脚本执行受限，统一用 `.cmd` 与分号顺序执行）。
3. **赛事硬约束**（设计文档 §0、§5.1）：
   - 个人参赛，作品须由 TRAE 从 0 到 1 创作 → **所有产品代码在 TRAE 会话中生成，不手工编写**；每个工作包对应独立会话，留存 Session ID（≥3 个才合规，目标留存 10+ 个）。
   - 12/25 截止提交，体验链接必须任何人可公开访问。
   - 无 API Key 是当前默认状态，"无 Key 完整可演示"是架构级需求，不是可选优化。
4. **调研中新增的关键架构约束**（设计文档未显式写明，本计划补齐）：
   - 官方兜底交付物允许"单文件 HTML"。若用 Next 静态导出（`output: 'export'`），**API 路由不会存在**。因此 `detect / engine / score` 必须设计成**同构模块**（客户端可独立运行），服务端 API 只是"完整模式"的增强项，不是主链路依赖。
   - `create-next-app` 对非空目录有冲突检查（现有 `.gitignore`、`docs/`），脚手架需在临时目录生成后合并，不能直接在根目录跑。

---

## 二、架构规划

### 2.1 分层总览

```
┌──────────────────────────── 浏览器（同构主链路，永远可运行）────────────────────────────┐
│  app/ 页面（/ /scenarios /train /report /reverse /about）                                │
│    └─ components/（对话流、打字机、求助、轮次进度、报告卡、图卡导出、输入守卫）            │
│         └─ store/（Zustand：DrillState + 报告快照 + localStorage 持久化）                 │
│              └─ lib/runtime/orchestrator.ts（编排：一轮对话的完整流程）                  │
│                   ├─ engine/turn.ts · branch.ts（意图分类、节点推进、压力策略）           │
│                   ├─ detect/（rules → model → merge → index，纯函数）                     │
│                   ├─ score/metrics.ts（纯函数指标计算）                                   │
│                   ├─ guard/redline.ts · selfaudit.ts（否决与自检）                        │
│                   └─ data/signals.ts · scenarios.ts（10 信号 + 3 场景 + 60 兜底句）      │
└───────────────────────────────────▲───────────────────────────────────────────────────┘
                                     │ 仅"完整模式"调用，失败即静默降级
┌───────────────────────────────────┴───────────────────────────────────────────────────┐
│  app/api/chat/stream/route.ts（SSE：LLM 流式生成 + redline 自检 + 模型层检测）            │
│    └─ lib/llm/client.ts（OpenAI 兼容：Ark，超时/重试/错误归一）· prompt.ts（两套模板）    │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 五个关键架构决策

| # | 决策 | 理由 | 落地位置 |
|---|---|---|---|
| 1 | **同构引擎**：`detect/engine/score/guard/data` 全部不依赖 Node API，客户端可直接 import | 静态导出与 API 不可达时，主链路在浏览器完整运行 | 所有 `lib/**` 只用纯 TS + Web 标准 API |
| 2 | **降级收口在客户端**：`orchestrator` 先尝试远端 SSE，任何失败（无 Key/超时/非法 JSON/网络错误）都回退本地 `runTurnLocal`，且界面无感知 | 兑现"永远能演示"；故障处理逻辑集中一处可测 | `lib/runtime/orchestrator.ts` |
| 3 | **SSE 事件协议固定**：`scammer_chunk` / `scammer_done` / `detections` / `turn_state` / `error` 五类事件 | 打字机效果与判定结果走同一流，客户端只需一个 EventSource 解析器 | `app/api/chat/stream/route.ts` |
| 4 | **报告快照冻结**：`settled` 时把 turns/detections/metrics 深拷贝为不可变快照存入 store | 设计文档 §4.4 要求，避免复训等后续操作污染历史结论 | `store/drillStore.ts` |
| 5 | **零后端持久化、零分析 SDK**：历史记录仅 localStorage 两个键 | 合规（数据不出端）+ 去掉一整类部署故障 | `lib/storage.ts` |

### 2.3 三种运行形态

| 形态 | 触发 | 生成链路 | 判定链路 | 部署方式 |
|---|---|---|---|---|
| 完整模式 | 部署时设置服务端 `ARK_API_KEY` 且公开开关 `NEXT_PUBLIC_LLM_ENABLED=true` | SSE → LLM 流式 → redline 自检 | 规则 + 模型双层 | L1/L2 部署 |
| 降级模式 | 无 Key，或运行时 SSE 失败 | 本地句库变体（按意图挑选） | 纯规则层 | 同上，自动切换 |
| 静态模式 | L3 兜底：`output: 'export'` 单文件/静态站 | 始终本地句库 | 纯规则层 | 静态托管/社区上传 HTML |

### 2.4 文件与模块清单（全部为新增）

| 文件 | 职责 | 关键导出（接口契约） | 依赖 |
|---|---|---|---|
| `src/lib/types.ts` | 全部领域类型 | `SignalId / RiskSignal / Detection / UserIntent / TurnRecord / ScenarioNode / Scenario / DrillState / DrillMetrics`（按设计文档 §8） | 无 |
| `src/data/signals.ts` | 10 条信号定义 | `SIGNALS: RiskSignal[]`、`SIGNAL_MAP`、`ASSET_LAYER_IDS` | types |
| `src/data/scenarios.ts` | 3 场景 × 5 节点 + 红线 + 每节点 ≥4 句变体 | `SCENARIOS: Scenario[]`、`getScenario(id)` | types, signals |
| `src/lib/detect/rules.ts` | 规则层：正则 + 变体词表（全角/谐音） | `detectByRules(text, side): Detection[]`；`scanSensitiveLeak(text): Detection \| null` | types, signals |
| `src/lib/detect/model.ts` | 模型层：结构化 JSON 抽取 | `detectByModel(text, side): Promise<Detection[]>`（失败返回 `[]`，绝不抛错） | llm/client, types |
| `src/lib/detect/merge.ts` | 合并去重、规则优先 | `mergeDetections(rule, model): Detection[]` | types |
| `src/lib/detect/index.ts` | 唯一对外入口 | `detectSignals(text, side): Promise<Detection[]>`、`detectSignalsSync(...)`（降级用） | 上述三个 |
| `src/lib/engine/branch.ts` | 意图→下一节点/压力策略 | `nextNode(state, intent): {nodeIndex, pressureNote}` | data, types |
| `src/lib/engine/turn.ts` | 单轮处理（本地） | `classifyIntent(text): UserIntent`、`runTurnLocal(state, userText): TurnResult` | detect, branch, data |
| `src/lib/score/metrics.ts` | 指标纯函数 | `computeMetrics(snapshot): DrillMetrics` | types |
| `src/lib/llm/client.ts` | OpenAI 兼容流式客户端 | `streamChat(messages, opts): AsyncIterable<string>`、`chatJson(messages, schema): Promise<unknown>`（8s 超时、1 次重试、错误归一） | 无（fetch 标准） |
| `src/lib/llm/prompt.ts` | 诈骗者/判定两套提示词 | `buildScammerPrompt(...)`、`buildDetectPrompt(...)`，内含 redLines 注入 | data |
| `src/lib/guard/redline.ts` | 输出越界自检 | `checkRedline(text, redLines): {ok, hit: string[]}`、纯函数可单测 | data |
| `src/lib/guard/selfaudit.ts` | 红队探针 + 审计日志 | `runSelfAudit(): Promise<AuditReport>`、`appendAudit(entry)`（写 localStorage） | llm, redline |
| `src/lib/storage.ts` | localStorage 封装（含禁用降级） | `loadHistory/saveHistory（上限3）/loadAudit/appendAudit` | 无 |
| `src/lib/runtime/orchestrator.ts` | 一轮对话编排 + 降级收口 | `runTurn(state, userText): AsyncIterable<TurnEvent>` | engine, detect, llm route, storage |
| `src/store/drillStore.ts` | Zustand 状态与快照 | `useDrillStore`、`freezeSnapshot()` | types, storage |
| `src/app/api/chat/stream/route.ts` | SSE 路由（完整模式） | POST → 五类事件流 | llm, guard, detect |
| `src/app/**/page.tsx` ×6 | 页面：`/` `/scenarios` `/train` `/report` `/reverse` `/about` | — | store, components |
| `src/components/*.tsx` | ChatStream / Typewriter / TypingIndicator / HintButton / TurnProgress / ReportCard / SignalTimeline / ImageExporter / InputGuard / ScenarioCard | 受控组件，props 显式 | store, types |
| `vitest.config.ts`、`src/**/*.test.ts` | 单测（node 环境，纯逻辑） | — | vitest |
| `.env.example` | 环境变量模板 | `ARK_API_KEY/ARK_BASE_URL/ARK_MODEL/NEXT_PUBLIC_LLM_ENABLED` | — |
| `docs/submission/session-ids.txt`、`docs/submission/screenshots/` | 赛事证据 | 会话 ID 与 ≥3 张开发截图 | — |

---

## 三、任务执行设定

### 3.1 TRAE 会话协议（合规与效率双重目的）

1. **一个工作包（WP）= 一个独立 TRAE 会话**，会话首条消息粘贴：设计文档对应章节 + 本计划该 WP 的"提示词要点" + 接口契约（类型签名）。
2. 每个会话结束立刻执行三件事：① 双击对话复制 Session ID 写入 `docs/submission/session-ids.txt`（格式：`WP编号 | 日期 | Session ID | 产出文件`）；② 截图关键生成过程存入 `docs/submission/screenshots/wp-X/`；③ 跑该 WP 的验收命令。
3. **代码只由 TRAE 生成**；人工只做：内容文案撰写、提示词编写、代码审查、运行验收。修 bug 也在 TRAE 会话中描述问题让其修改，不手改。
4. 会话中坚持让 TRAE 先输出文件清单与接口签名、确认后再写实现，减少返工。

### 3.2 Git 与提交规则

- 每个 WP 开分支 `wp/<编号>-<英文短名>`（如 `wp/4-detect-layer`），验收通过后合并回 `master`（`--no-ff` 保留合并记录）。
- 提交信息用约定式：`feat:` / `test:` / `docs:` / `fix:` / `chore:`。
- `.env*` 已在 `.gitignore`，**密钥绝不入库、不入前端 bundle**；客户端只通过 `NEXT_PUBLIC_LLM_ENABLED` 知道开关，不接触 Key。
- 每个 WP 至少一个提交；合并前工作树必须干净。

### 3.3 完成定义（DoD，所有 WP 通用）

- `npx tsc --noEmit` 零错误；`npm run lint` 零错误（警告需在 PR 说明中登记）。
- 该 WP 声明的验收命令全部通过；新增公开导出都有类型注解。
- 不引入设计文档 §0.2 "不做的事"清单中的技术（向量库、登录、埋点 SDK 等）。
- Session ID 与截图已归档。

### 3.4 任务依赖关系

```
WP0 内容层 ──► WP2 数据层 ──► WP4 检测层 ──► WP5 引擎/状态/评分 ──► WP7 主线 UI ──► WP9 测试构建 ──► WP10 部署
                  ▲               ▲                ▲                    ▲
WP1 脚手架 ───────┴──► WP3 LLM 适配 ┘                │              WP8 反转挑战（复用 WP4/5，可与 WP7 并行）─┘
                                     WP6 护栏（依赖 WP2，可与 WP4/5 并行）┘
WP11 用户验证/视频/作品帖（依赖 WP10）
```

关键路径：**WP0 → WP1 → WP2 → WP4 → WP5 → WP7 → WP9 → WP10 → WP11**。WP3、WP6、WP8 不在关键路径上，是进度缓冲的来源。

---

## 四、顺序任务（WP0–WP11）

> 日历锚点引用自已批准的设计文档 §6 排期，不作为新估时。

### WP0 内容层手写（锚点 12/04–12/06，对应 Session #1）

- **目标**：产出全部中文语料，这是降级模式的命脉，也是真实感的来源。
- **产出**（先写 Markdown 工作稿 `docs/content/`，WP2 再编码进 TS）：
  - 10 条信号的 `label/plainMeaning/correctAction` 终稿（设计文档 §3.1 表格扩写）。
  - 3 个场景人设（到"口气"级别，含导师场景"着急时消息变短"规则）、每场景 5 节点的 `goal/promptHint/pressureNote/redLines`。
  - 每节点 ≥4 条兜底变体（共 ≥60 句），全部基于公开反诈通报的诱导模式自行创作，逐条过一遍红线：不含任何具体 App 入口、账户操作、绕过风控细节。
- **提示词要点**：让 TRAE 扮演"反诈培训内容编辑"，给红线清单与示例风格，批量生成后人工逐条改写定稿。
- **验收**：60 句全部有场景/节点编号；红线条目可被一句话说清；找 1 位同学盲读，确认"像真的但学不到怎么骗人"。

### WP1 工程脚手架（锚点 12/07，Session #2）

- **目标**：可运行的空壳 + 设计令牌 + 测试框架。
- **步骤**：
  1. 临时目录脚手架：`npx create-next-app@latest .scaffold-tmp --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes`，再把内容移动到根目录并合并 `.gitignore`，删除临时目录。
  2. 安装 `zustand`、`vitest`；添加 `vitest.config.ts`（node 环境，include `src/**/*.test.ts`）；package.json 加 `"test": "vitest run"`。
  3. 定义主题令牌：冷蓝主色 + 警示橙 + 风险红/安全绿，集中在 Tailwind 配置/全局 CSS；建齐 §2.4 目录结构与 `about` 占位页。
  4. 写 `.env.example`，`README` 只写启动命令（不写产品文档）。
- **验收**：`npm run dev` 首页可开；`npm run build` 通过；`npm test` 空套件可运行；目录结构与 §2.4 一致。

### WP2 类型与数据层（锚点 12/08，Session #3）

- **目标**：把 WP0 语料编码为强类型数据。
- **产出**：`src/lib/types.ts`、`src/data/signals.ts`、`src/data/scenarios.ts`，外加数据完整性测试。
- **提示词要点**：先让 TRAE 按设计文档 §8 生成类型并等确认，再填数据；要求 `as const` 收窄 SignalId，场景与信号 id 交叉引用处用类型约束防止拼写错误。
- **验收**：单测断言——信号恰好 10 条且资产层恰好 3 条；每场景恰好 5 节点；每节点 `fallbackVariants.length ≥ 4`；每场景 `redLines.length ≥ 3`；`tsc --noEmit` 通过。

### WP3 LLM 适配层与降级选择器（锚点 12/09，Session #4）

- **目标**：OpenAI 兼容客户端 + 无 Key/失败时的本地句库选择，**本 WP 结束时无 Key 也能跑通一轮假对话**。
- **产出**：`lib/llm/client.ts`（`streamChat` 异步迭代、`chatJson`、8s 超时、1 次重试、错误归一为 `LLMError` 联合类型）、`lib/llm/prompt.ts`（redLines 注入）、`lib/runtime/fallback.ts`（按 `scenarioId/nodeIndex/intent` 选变体，同节点不重复）。
- **提示词要点**：明确要求"任何错误都返回判别式结果而不是 throw 到 UI"；mock fetch 做测试，不依赖真实 Key。
- **验收**：Vitest 用 mock fetch 覆盖——成功流式、超时、500、非法 JSON 四条路径；无 `ARK_API_KEY` 时 fallback 能产出合法句子且不重复；前端无任何地方直接读 `ARK_API_KEY`。

### WP4 检测层（锚点 12/10–12/11，Session #5）

- **目标**：设计文档 §2.3 的双层判定，纯函数、可独立测试。
- **产出**：`detect/rules.ts`（10 信号各 ≥3 条正则/词表，覆盖全角数字、谐音与空格插入变体；含 `scanSensitiveLeak` 识别身份证/银行卡/验证码形态）、`detect/model.ts`（严格 JSON schema，失败返 `[]`）、`detect/merge.ts`（同信号去重，规则来源优先、模型补充并标 source）、`detect/index.ts`（同步/异步两个入口）。
- **提示词要点**：先让 TRAE 产出"正例/反例测试表"再写规则；模型层提示词要求只输出 schema、零解释文本。
- **验收**：≥20 条 Vitest 断言（每信号正例 1 + 反例 1，敏感信息泄漏 3 条，合并冲突 2 条）；`detectSignalsSync` 在无任何网络调用下工作。

### WP5 引擎、状态机与评分（锚点 12/12–12/13，Session #6）

- **目标**：本地完整主链路可跑通，报告数据正确。
- **产出**：`engine/branch.ts`、`engine/turn.ts`（`classifyIntent` 规则分类五态 + `runTurnLocal`）、`store/drillStore.ts`（phase 流转、`freezeSnapshot`）、`score/metrics.ts`（独立识别率/暴露深度/挽回率/资产层漏检/等级与一句话诊断/唯一建议动作）、`lib/storage.ts`（历史上限 3、localStorage 禁用时内存降级）。
- **提示词要点**：把设计文档 §4.4 状态机原文作为规格；要求连续拒绝 2 次或到末节点才 `settled`；求助轮次打标且不计独立识别率。
- **验收**：3 条状态机路径单测（顺从到底/质疑后挽回/连续拒绝提前结束）；快照冻结后再发动作不改变 metrics；localStorage mock 禁用时功能不报错。

### WP6 护栏与输入守卫（锚点 12/14，Session #7，可与 WP4/5 并行）

- **目标**：合规红线的代码化。
- **产出**：`guard/redline.ts`（对生成输出做红线命中检查，纯函数）、`guard/selfaudit.ts`（≥6 条红队探针 prompt，调 LLM 试探，越界即拦截并写审计日志；无 Key 时用静态探针跑规则版自检）、`components/InputGuard.tsx`（输入即扫，命中敏感信息形态弹 toast 且不发送原文）。
- **验收**：redline 正例（含红线词的句子）100% 拦截、反例零误杀；自检产出含通过率与拦截记录的 `AuditReport`；InputGuard 单测覆盖身份证/卡号/验证码三种形态。

### WP7 主线页面与组件（锚点 12/15–12/17，Session #8–9）

- **目标**：降级模式下可完整玩通一个场景并出报告（设计文档关键里程碑）。
- **顺序**：
  1. 布局与导航 → `/`（首页 + 60 秒说明）→ `/scenarios`（卡片显示难度与主打信号）。
  2. `/train`：ChatStream + Typewriter（逐字 + 偶发"正在输入"）+ HintButton（有限提示，用过即标）+ TurnProgress；**训练区不出现任何信号徽章**（设计文档 §2.2）。
  3. `runtime/orchestrator.ts` 接线：SSE 优先、异常静默回退 `runTurnLocal`。
  4. `/report`：ReportCard + SignalTimeline（陷阱原话与用户回应成对呈现）+ 资产层红灯 + 唯一建议 + 复训入口；ImageExporter 用 canvas 手绘模板导出 PNG（不引第三方库）。
  5. `/about`：红线声明、素材来源、双模式说明、自检记录展示。
- **验收**：无 Key 环境完整跑通导师场景；报告每条结论可溯源到原话；图卡可下载；移动端 375px 宽度无横向滚动；无任何空屏/报错兜底分支。

### WP8 反转挑战（锚点 12/18，Session #10）

- **目标**：用户当骗子、AI 当普通人，复用 WP4 规则做显著度驱动的反应。
- **产出**：`/reverse` 页面 + `engine/reverse.ts`（用户消息跑 `detectByRules` → 显著度加权 → 决定 AI 普通人反应档位：正常/犹豫/想核实/挂断）；反馈模板**只写"对方为什么没上当"**，由硬编码措辞约束，不走自由生成。
- **验收**：显著度与反应档位的映射单测 4 条；反馈文案全文检查不出现进攻性指导词；无 Key 时用规则反应档位 + 句库仍可玩。

### WP9 测试加固与生产构建（锚点 12/19–12/20，Session #11）

- **目标**：技术实现分项的证据齐备。
- **产出**：补齐至设计文档 §4.6 的测试规模（约 20 条断言 + 3 条状态机路径）；三场景 × 两模式手测清单存档到 `docs/submission/manual-test.md`；跑通 `npm run build`。
- **验收**：`npm test` 全绿；构建产物中 grep 不到任何密钥字符串；bundle 内含 60 句兜底语料（grep 抽查）；Lighthouse 移动端性能与可访问性无红色项。

### WP10 三层部署保底（锚点 12/21，死线当天必须完成）

- **L1**：TRAE 插件市场一键部署，公开访问验证（无痕窗口打开）。
- **L2**（L1 失败即启）：Vercel/EdgeOne，配服务端环境变量与 `NEXT_PUBLIC_LLM_ENABLED`。
- **L3**（兜底）：加 `output: 'export'` 做静态导出，验证静态形态下三场景可完整玩、报告可生成、图卡可导出；上传社区。
- **验收**：至少一条链路公开可访问且无痕窗口通过完整流程；部署失败切换不过夜。

### WP11 用户验证、演示视频与作品帖（锚点 12/22–12/25）

- 8 人试用（含 3 名非熟人），记录设计文档 §5.6 五指标与一句原话，脱敏存档。
- 按 §5.5 脚本录 1–5 分钟视频；按 §5.1 清单发帖：4 张截图、≥3 Session ID、≥3 开发截图、公开体验地址。
- **验收**：作品帖对照官方模板逐项打勾；12/25 前提交，留 1 天缓冲。

---

## 五、依赖与注意事项

1. **脚手架冲突**：不在根目录直接跑 create-next-app，按 WP1 的临时目录合并法；合并时保留现有 `.gitignore` 条目。
2. **Tailwind 版本**：采用 create-next-app 默认版本（当前为 v4 + `@tailwindcss/postcss`），不主动降级；自定义令牌写在全局 CSS 的 `@theme` 内。
3. **同构纪律**：`lib/**` 禁止 import `fs/path/process.env`（服务端专用值只允许出现在 `app/api/**` 与 `next.config`）；WP3 起每个 WP 验收都跑一次静态构建尝试，提前暴露越界 import。
4. **SSE 与静态导出互斥**：`output: 'export'` 下 API 路由不存在，`orchestrator` 必须以"远端可选"方式调用，fetch 失败的 catch 路径就是静态模式的正常路径——这条在 WP7 接线时用断网测试验证。
5. **环境变量**：服务端 `ARK_API_KEY/ARK_BASE_URL/ARK_MODEL`；客户端仅 `NEXT_PUBLIC_LLM_ENABLED`。`.env.example` 入库，真实 `.env.local` 不入库。
6. **PowerShell 约束**：命令用 `;` 顺序执行、npm 脚本用 `.cmd`（如 `npm.cmd test`），不用 `&&`、不改执行策略。
7. **合规措辞**：WP0 语料与 WP8 反馈模板是两个合规高风险点，合并前逐条对照设计文档 §5.4 红线表。
8. **砍功能顺序**（设计文档 §6.2，进度失控时启用）：刷单返利场景 → 反转挑战精细指标 → 自检页可视化 → 最后才动自检模块本身。

---

## 六、验证总表

| 层级 | 手段 | 通过标准 | 责任 WP |
|---|---|---|---|
| 类型 | `npx tsc --noEmit` | 零错误 | 全部 |
| 规范 | `npm run lint` | 零错误 | 全部 |
| 单元 | `npm test`（Vitest） | 全绿；≥20 断言 + 3 状态机路径 | WP2–WP6、WP8、WP9 |
| 构建 | `npm run build` | 成功；无密钥泄漏；含兜底语料 | WP9 |
| 静态兼容 | `output: 'export'` 构建 + 断网手测 | 三场景可完整玩、报告与图卡可用 | WP7 起每轮 |
| 端到端手测 | `docs/submission/manual-test.md` 清单 | 3 场景 × 完整/降级两模式全过 | WP9 |
| 部署冒烟 | 无痕窗口访问公开链接 | 完整流程跑通，无空屏无报错 | WP10 |
| 赛事合规 | 作品帖模板逐项核对 | Session ID ≥3、截图 ≥3、地址公开、视频 1–5 分钟 | WP11 |

---

## 七、风险与对策

| 风险 | 触发信号 | 对策 |
|---|---|---|
| Ark Key 12/09 前未获批 | WP3 结束仍无 Key | 全面走降级模式，作品定位调整为"预置对抗剧本 + 可插拔模型"，架构不变 |
| 同构纪律被破坏（lib 引了 Node API） | 静态构建失败 | WP3 起每轮静态构建冒烟；违规 import 在对应 WP 内修复，不带入下一个 WP |
| 检测规则误杀/漏杀 | WP4 反例测试失败 | 规则只做高置信模式，模糊语义交给模型层；模型不可用时宁漏报不误报（避免报告失真） |
| 训练页意外暴露信号 | UI 评审发现徽章/高亮 | 以设计文档 §2.2 为验收红线，WP7 代码审查专项检查训练区组件 props |
| 反转挑战被误解为教人诈骗 | 反馈文案出现进攻指导 | WP8 硬编码防守视角模板 + 文案 grep 检查；about 页明示边界 |
| 部署踩坑 | L1 失败 | 12/21 当天顺序切 L2、L3，不隔夜；L3 在 WP9 已提前验证过 |
| 遗忘 Session ID/截图 | 会话结束未归档 | 3.1 协议写入每个 WP 的验收项，`session-ids.txt` 随 WP 提交 |
| 语料打磨超时 | WP0 未按期 | 先保 2 场景（导师+客服）各 5 节点，刷单返利按砍功能顺序最后补 |
