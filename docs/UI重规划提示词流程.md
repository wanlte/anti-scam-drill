# 反诈演练场 · 前端 UI 完全重规划提示词流程

> 适用项目：`anti-scam-drill`（F:\work\2026大学生trea创造力大赛）
> 本文档基于对项目源码的实际勘察写成（171 个 src 文件、globals.css「卷宗」设计系统、10 个路由页面）。
> 使用方法：按阶段顺序执行 S1→S8，每个 Prompt 模板开头的 `【项目事实卡】` 用第一部分原样替换。
> 每个阶段的输出物都要保存为文件（建议放 `docs/design/` 下），下一阶段的输入就是上一阶段的文件。
>
> **修订 2026-12-16**：依赖口径从「一家都不许装」改为**四档准入**（第 0 档抄进项目 / 第 1 档直接装 / 第 2 档先问再装 / 第 3 档只能读），并补「装完怎么接主题」三条判据；图表库仍永远不许装。此前的 §4.2 素材族谱、§4.3 尺寸映射、调用协议主体不变，协议从五步扩为六步（末步申报档位）。
> **修订 2026-12-15**：S4 整节重写。四处改动：① 计数全部换成本轮复核值（`src/**/*.tsx` 共 61 个，`src/components/phone/` 外 51 个），下文 file:line 一律以复核为准；② 新增 §4.1 实测基线，把「让 AI 自己 grep」改成「把答案贴给它」；③ 新增 §4.2 外部素材取用清单——`lucian-uxui-prompt` 只取无障碍骨架与状态清单（禁其配色），八家组件库只取「轴怎么切」（Element Plus / Naive UI / Arco / TDesign + Ant Design / MUI / shadcn / Base UI）；④ 同日补 **§4.2 素材 B2：第三族 CSS-class 派**（daisyUI 5 零依赖 Tailwind 插件 / HeroUI v3 / Semi / Carbon）+ **素材 D assistant-ui**。组件回归「槽位制」：新外观不许新增 variant。

---

## 第一部分：项目事实卡（复制粘贴用，每个 Prompt 前置）

```text
【项目事实卡】
- 项目：反诈演练场（anti-scam-drill），2026 大学生 Trea 创造力大赛参赛作品
- 定位：AI 扮演诈骗分子做多轮诱导对话演练的公益教育 Web 应用；免费、无注册、数据不出浏览器
- 目标用户：16–35 岁青年（尤其大学生），以手机访问为主，使用场景是碎片时间主动自测
- 技术栈（精确版本）：Next.js 16.5.0（App Router）+ React 19.3.1 + Tailwind CSS 4.3.3
  （@tailwindcss/turbopack 集成，token 定义在 src/app/globals.css 的 :root 与 @theme inline 块）
  + zustand 5.1（src/store/）+ lucide-react 1.87（图标）+ vitest 5（测试）
- 无组件库（没有 Ant Design / Element / shadcn），全部手写组件
- 路由清单：/（首页）/train（模拟训练，含 TrainSetup 配置页与 TrainClient 对战场）
  /reverse（反转挑战：用户当骗子）/quiz（SJT 前后测）/report（复盘卷宗）
  /cases（真实案卷）/personas（诈骗画像）/settings（API 设置）/about /scenarios
- 核心业务流程：首页 → 开始随机演练（场景盲抽）→ 多轮对话 → 报告（判词/分数/信号时间线/心理曲线）→ 再练
- 现有设计语言：「卷宗」——宣纸底 #faf7f2 / 墨字 #1a1611 / 朱砂强调 #a8322a /
  赭石警告 #96701a / 朱红危险 #b3261e / 青瓷绿安全 #2c6b57；
  标题宋体（Songti/SimSun/思源宋体）正文黑体；圆角仅 2/4/6；卡片零阴影靠 1px 边框；
  纸纤维噪点背景；动效仅一次性淡入，尊重 prefers-reduced-motion（见 globals.css 注释）
- 受保护区（重设计不得改动视觉）：src/components/phone/ 下的仿真手机皮肤
  （WeChatSkin/SmsSkin/CallSkin/MarketplaceSkin/FakeAppSkin/PhoneFrame）——
  它们故意硬编码真实 App 色值（如 #07c160 微信绿）以还原诈骗现场，属于内容而非设计系统
- 硬约束：依赖按四档准入（基础组件第 0 档抄进 `src/components/ui/`，图表库永远不许装）；保持现有 lib/ 业务逻辑
  （engine/psychology/score/gamification）与 API 路由（/api/chat/stream、/api/reverse/stream）不变；
  AGENTS.md 声明此 Next.js 版本与常见训练数据有 breaking changes，写代码前必须读
  node_modules/next/dist/docs/ 对应文档
```

---

## 第二部分：项目诊断结论（已完成，作为 S1 的输入与校验基准）

### 2.1 已证实的 UI 问题（均有代码证据）

| 优先级 | 问题 | 证据 | 影响 |
|---|---|---|---|
| P1 | 字号系统形同虚设：全站 `text-[…px]` 任意值 510 处（phone/ 外 455），`text-[…]` 全量 582 处（非 phone 494），同层级文字出现 13.5/13/12.5/12/11.5/11/10.5/10/9.5 共 9 档混用 | 全局 grep（2026-12-15 复核）；典型如 `src/components/SignalTimeline.tsx:62-72`、`src/components/ScoreBreakdown.tsx:222-236` | 视觉层级不可预测，改一处要人肉找同类的全部 |
| P0 | 组件重复实现：`RankBadge` 有两份，**且一份是死代码**——`src/app/reverse/components/RankBadge.tsx` 被 `src/app/reverse/ReverseClient.tsx:23/:373` 真实引用，但其无 `'use client'` 且组件体内直接 `computeRank()`，SSR 期即读 localStorage | `src/components/RankBadge.tsx`（65 行，`SSR_FALLBACK` + 挂载后再 `loadRank()`）vs `src/app/reverse/components/RankBadge.tsx`（13 行，无兜底） | reverse 页段位徽标存在 hydration 失配风险，且与全站徽标形态不同（胶囊 vs 卡片） |
| P1 | 灰阶 token 有洞：`:root` 只定义了 neutral 50/100/200/300/500/600/700/900，缺 400/800，于是代码大量用透明度凑数（`text-foreground/85`、`/75`、`/70`） | `src/app/globals.css:68-75`；`src/components/EvidencePanel.tsx:54` | 「次级文字」没有统一定义，对比度不可审计 |
| P1 | 违反自定原则的漏网点：AppHeader 注释明说「不用毛玻璃/半透明」，但 header 用了 `bg-background/95` | `src/components/AppHeader.tsx:12 vs :48` | 设计意图与实现漂移，无强制机制 |
| P1 | 色彩语义重叠：`--accent`（朱砂 #a8322a）与 `--danger`（朱红 #b3261e）相距过近，同为红却承担「强调」与「危险」两种语义 | `src/app/globals.css:44 vs :56` | 报告页里「这是重点」和「这是损失」难以区分 |
| P2 | 间距/断点用法不一致：`py-16 md:py-20`、`gap-12 lg:gap-16` 等在首页各 section 重复出现但值不同，未沉淀为布局 token | `src/app/page.tsx` 多处 | 页面节奏靠手感，不靠系统 |
| P2 | 移动端策略未文档化：汉堡菜单 `md:` 断点、CTA `sm:` 显隐散落各组件，没有一份响应式契约 | `src/components/AppHeader.tsx:96,104,123` | 375px 下的体验只能逐页肉眼验证 |

### 2.2 已有的资产（重规划必须继承的）

- 一套**有明确世界观的设计语言**（「这不是 SaaS 后台，是摊开的案卷」）与完整 token 注释，这在学生项目里罕见，是作品辨识度来源；
- globals.css 里已修过的坑：入场动画不用 `animation-fill-mode: both`（后台标签页白屏）、不做 nth-child 交错延迟（闪烁）——见 `src/app/globals.css:320-326` 注释；
- 中文排版细节：行高 1.75、标点挤压 `font-feature-settings: "halt"`、数字 `tabular-nums`；
- 完整的 prefers-reduced-motion 兜底与 `:focus-visible` 朱砂焦点环。

### 2.3 关键决策点：演进还是重写？

**建议：语言不动、系统重建（演进）。** 判据：
- 选「演进」——若你认可「案卷」气质仍是作品的差异化卖点（比赛场景下强烈建议保留）；重规划 = 把 token 强制落地 + 补洞 + 组件归一。
- 选「重写」——仅当你判断目标用户（16–35 岁手机原住民）会觉得旧纸气质「像政务网站」而疏离。若选重写，S2 会产出全新风格方向，风险是失去辨识度、落入 AI 模板感。
- S1–S2 的提示词流程对两条路都适用，本文档主体按「演进」写，重写差异处已标注。

---

## 第三部分：分阶段提示词流程（S1–S8）

流程总览：

```
S1 设计系统审计 → S2 风格定位决策 → S3 Token 系统 v2 → S4 组件盘点与归一
→ S5 逐页重设计方案（每页一轮） → S6 响应式与专项 → S7 实现迁移（每页一轮） → S8 验收自检
```

规则：**每阶段一个 Prompt，一次只交付一件事，上一阶段输出文件是下一阶段输入。** 任何阶段 AI 提前写业务代码，回复它：「本阶段只产出文档/方案，代码在 S7。」

---

### S1 设计系统审计 Prompt

- **目标**：让 AI 把现状问题穷举成可编号的清单（本文第二部分只是预答卷，S1 要求它独立验证并超出）。
- **输入**：项目事实卡 + 让 AI 读 `src/app/globals.css` 与至少 6 个代表性组件文件。
- **输出格式**：`问题编号 A-01…` 表格：位置(file:line) / 类别(字号|色彩|间距|圆角|阴影|组件重复|状态|可访问性) / 现象 / 违反的设计系统条款 / 严重度 / 建议修复方向。
- **关键约束**：`src/components/phone/` 目录整体排除在问题清单外；每条必须给出 file:line，禁止「感觉不够统一」这类无锚点结论。
- **衔接**：A-nn 编号贯穿 S3/S4/S7，修复时逐条销账。

```text
【项目事实卡】

角色：你是设计系统审计工程师。
任务：审计本项目的 UI 一致性，输出穷举式问题清单。

步骤：
1. 先完整读 src/app/globals.css，把「卷宗」设计系统的既定规则提炼成一张
   「条款表」（色彩语义、圆角档位、阴影策略、字体分工、动效策略），这是审计基准；
2. 再逐个读这些代表性文件并横向对比：
   src/app/page.tsx, src/components/AppHeader.tsx, src/components/ReportCard.tsx,
   src/components/ScoreBreakdown.tsx, src/components/SignalTimeline.tsx,
   src/components/PersonaPicker.tsx, src/components/HelpPanel.tsx,
   src/components/SettingsClient.tsx, src/app/reverse/components/TurnBubble.tsx
3. 用 Grep 思维穷举：所有 text-[ 任意值字号、所有 /数字 透明度、所有 rounded-full、
   所有硬编码 hex（phone/ 目录除外）。

输出格式：Markdown 表格，列 = 编号(A-01起) / file:line / 类别 / 现象 / 违反条款 /
严重度(P0/P1/P2) / 修复方向。相同模式的多个位置合并为一行，file:line 列出前 5 处并注明总数。

禁止：把 src/components/phone/ 下的任何硬编码色值列为问题（那是故意的仿真内容）；
输出任何代码修改；给「建议引入组件库」类超出约束的方案。

自检：输出前确认每条都有 file:line 锚点；总数应≥20 条，少于 15 条说明你没穷举完。
```

---

### S2 风格定位决策 Prompt

- **目标**：对「演进 vs 重写」做一次有证据的决策，并把选定方向写成可执行的风格宪法。
- **输入**：项目事实卡 + S1 输出 + 你的一句话倾向（例如「保留案卷气质」）。
- **输出格式**：决策段（选哪条路 + 三条理由 + 两条放弃另一条路的代价）+ 风格宪法（≤10 条，每条必须是可判定真假的句子，例如「一屏内彩色只允许朱砂与语义色同时出现一次」）。
- **关键约束**：风格宪法必须逐条回答「AI 助手最容易违反的是哪条、如何用 grep/lint 检查它」；明确列出本项目禁止的 AI 模板味（米色底+衬线大标题+陶土色点缀已是本案卷语言的近亲，禁止再叠加；纯黑底+荧光色；卡片墙+同款阴影；每标题上方全大写眉标——项目已有 `.type-eyebrow`，要限定其使用场景而不是滥用）。
- **衔接**：宪法交给 S3 作为 token 命名与 S5 每页评审的裁决依据。

```text
【项目事实卡】

输入 1：以下是 S1 审计结果：{粘贴 S1 输出}
输入 2：我的倾向：{保留案卷气质做演进 / 换全新方向}

任务：输出「风格定位决策文档」。

1. 决策：明确选择 演进（保留案卷语言，重建执行系统）或 重写（新风格方向）。
   给出三条基于本项目用户的理由（考虑：16–35 岁手机端用户、比赛评委第一眼、
   公益反诈的信任感需求），和两条放弃另一条路的代价。
2. 风格宪法（若演进，从 globals.css 既有注释中提炼并补洞；若重写，重新起草）：
   ≤10 条，每条满足三点：可判定真假；写明对应检查手段（grep 正则或人工截图抽查）；
   写明违反后的修复动作。示例格式：
   「正文与辅助文字字号只允许 T1–T5 五档（S3 定义）｜检查：grep "text-\[" 排除
   phone/ 目录后应为 0 命中｜违反：替换为对应档位」。
3. 反面清单：本项目绝不允许出现的 8 种 AI 模板味设计（至少 4 条要与案卷语言的
   近亲风格相关，防止演进走样）。

禁止：本轮不定义具体 hex/px 数值（那是 S3），不写代码。
```

---

### S3 设计 Token v2 Prompt

- **目标**：产出 globals.css 的下一代 token 集，重点补 S1 发现的洞（字号阶梯、灰阶 400/800、accent/danger 区分）。
- **输入**：项目事实卡 + S2 风格宪法。
- **输出格式**：一张完整 token 表（分 色彩/字阶/间距/圆角/阴影/动效/断点 七组）：`token 名 / 值 / 语义 / 旧值映射`；随后是 `:root` + `@theme inline` 的 Tailwind 4 写法（只允许改 `src/app/globals.css`）；最后是迁移映射表（旧任意值 → 新 token，如 `text-[13.5px] → text-body`）。
- **关键约束**：字阶必须给出「中文宋体大字号」与「黑体正文」各自的档位与行高配对（项目结论：中文黑体正文行高 1.75 起步）；灰阶必须闭合 neutral-50…900；accent 与 danger 的同屏使用规则必须写明；新增 token 命名保持现有 `--color-*` 前缀风格以便 Tailwind 4 自动成类。
- **衔接**：token 表与迁移映射表是 S5 每页方案和 S7 每页迁移的唯一数值来源，之后任何「这里想改个字号」都必须引用 token 名。

```text
【项目事实卡】

输入：S2 风格宪法如下：{粘贴}

任务：设计「卷宗 v2」token 系统，输出三件套。

1. Token 总表（七组，每个 token 给 名称/值/用途/示例）：
   - 色彩：纸/墨/朱砂/语义色体系，必须解决 accent(#a8322a) 与 danger(#b3261e)
     过近的问题（给出可执行的同屏规则或微调后的新值，并解释色相/明度差理由）；
     补齐 neutral 400/800，并规定「透明度写法 text-foreground/NN 全部禁用，改用灰阶 token」；
   - 字阶：命名式阶梯（如 display/title/lead/body/meta/mono-meta，≤6 档），每档绑定
     font-size+line-height+字族（宋/黑）+允许的使用场景；必须给出 clamp() 的响应式规格；
   - 间距：4 倍数制，并单独定义「章节节奏」三档（页内 section 间距/组间/组内）；
   - 圆角/阴影/动效/断点：延续 2/4/6 与零阴影策略，断点必须与 AppHeader 现有
     md:/sm:/lg: 行为对齐后给出正式定义（移动优先）。
2. 直接可替换进 src/app/globals.css 的代码块：:root 与 @theme inline 两段，
   保留原注释风格（这个项目的设计注释是资产，新增 token 同样要写「为什么」）。
3. 旧→新迁移映射表：把 S1 穷举到的所有 text-[NNpx]、透明度写法、rounded-* 离群值，
   逐值映射到新 token（形如 text-[13.5px] → text-body）。映射不到的值必须显式标
   「无对应，需设计判断」，不许静默丢弃。

自检清单（输出末尾逐条回答✅/❌）：
档位≤6？灰阶闭合 50–900？每档有行高配对？accent/danger 同屏规则明确？
迁移表覆盖了 S1 全部 P0 项？Tailwind 4 @theme 语法正确（--color-x 自动产出 bg-x/text-x）？
```

---

### S4 组件盘点与归一 Prompt（2026-12-15 重写）

- **目标**：把 31 个非豁免组件收敛成 12 个有槽位语义的基础件，把「同一种交互 6 种外观、0 个组件」变成「1 个组件、2 个受限变体」，并给每个基础件一条 grep 可验证的存在理由。
- **输入**：项目事实卡 + S3 token 表（`docs/design/S3-tokens-v2.md`，**必须贴全文**，组件内部只许引它定义过的 token 名）+ 4.1 普查基线（本轮已复算，可直接贴给 AI，不必让它重跑）+ 4.2 外部素材取用清单。
- **输出格式**：① 31 行组件普查表：`现文件 / 归类 / 处置 / 目标路径 / 消灭的 A-nn / 理由`；② 12 个基础件的 API 规格卡（签名 + 状态矩阵 + 内部 token 名 + 它替换掉的旧写法 file:line + 1 段 <30 行关键片段）；③ 目录结构与命名规范一页；④ 一份 `ui/` 层的 grep 守卫清单（能证明"确实收敛了"的 5 条命令）。
- **关键约束（写死在模板里）**：
  - **组件是槽位，不是皮肤**：`Button` 提供 `variant` 语义槽位，不提供紫色渐变、不提供 `color` 任意色。任何「新外观 = 新 variant」的请求一律驳回，回 S2 宪法裁决。这条是为了挡住外部组件库最坏的习惯（四库全都开放 `color`/`type` 任意值）。
  - `src/components/phone/` 是**内容**不是设计系统：零 diff、零 import 进 ui/、零 token 回填。
  - **禁止新增依赖**；禁止在 ui/ 组件里 import `@/lib/*`（业务逻辑不进基础件）、禁止 import `@/store/*`、禁止 `useEffect` 读 localStorage——这三条决定了一个组件是不是纯 props 展示组件。
  - `'use client'` 白名单制：唯一预判需要的是 `Tabs`（受控/非受控切换）；`Field` **不应**需要——用 `<label>` 包裹 `<input>` 做隐式关联，就不必生成 id、不必 `useId`、不必上 client。其余 10 个必须是 server component。
  - 本轮**不写组件完整代码**：API 规格 + 关键片段（<30 行，只允许出现在规格卡里）。
- **衔接**：S5 每页方案描述布局时只能引用本清单里的组件名（写不出的组件名 = S4 漏了，回 S4 补，不许在 S5 现场造）；S7 工单 M-3/M-5 直接按本清单执行，M-12 用本节的 grep 守卫销账。

#### 4.1 普查基线（2026-12-15 复核值，直接贴给 AI，别让它重跑 grep）

组件清单（31 个非豁免 + 10 个豁免）：

| 目录 | 文件数 | 说明 |
|---|---|---|
| `src/components/`（phone/ 外） | 23 | AppHeader 164 行 … TypingIndicator 24 行；无任何 index.ts 桶文件 |
| `src/components/phone/` | 10 | **豁免层**：CallSkin/FakeAppSkin/FakeAssets/MarketplaceSkin/PhoneChat/PhoneFrame/PhoneStyle/shared/SmsSkin/WeChatSkin |
| `src/app/reverse/components/` | 8 | ChatStatusStrip 42 / ChatTopBar 55 / HintSystem 71 / RankBadge 13 / ReverseHistoryDrawer 87 / ReverseOutcomeCard 136 / ReverseSetup 299 / TurnBubble 129 |

`src/features/`、`src/ui/`、`src/app/**/components/`（reverse 之外）均不存在——colocate 目录全仓只有 reverse 一处。

重复实现与工具类使用面（全部实测）：

| 度量 | 数值 | 代表位置 |
|---|---|---|
| 同一段主 CTA class **逐字**复制（token 集合完全一致） | **3 份** | `src/app/page.tsx:164`、`src/app/about/page.tsx:300`、`src/app/scenarios/page.tsx:91`（同一串 `h-12 w-fit px-7 gap-2.5`） |
| 同族 `h-12`+`bg-primary`，只差宽度与 gap | 2 份（`px-7 gap-2.5` 但无 `w-*`）；另 2 份（`w-full px-6 gap-2`） | 前者：`src/app/quiz/QuizClient.tsx:114`、`src/app/page.tsx:389`；后者：`src/app/train/TrainSetup.tsx:352`、`src/app/reverse/components/ReverseSetup.tsx:297` |
| `h-12` 的 `bg-primary` 主 CTA 合计 | **7 处 / 3 种写法** | 3 + 2 + 2（按 class 集合逐字分组实测）。第八个 `h-12` 是 `src/app/about/page.tsx:307` 的描边次要按钮（`border-border px-6`，无 `bg-primary`），归 `variant="outline"`，不新增尺寸 |
| 同族 `h-11`+`bg-primary` 变体 | 8 份，`px-5`/`px-6`/`px-7` 混用、`text-sm`/`text-[13px]`/`text-[14px]` 混用，`gap-1.5`/`gap-2` 混用 | `src/app/report/ReportClient.tsx:55`、`:88`、`src/components/QuizEntry.tsx:65`、`src/components/SettingsClient.tsx:177`、`src/components/PersonaPicker.tsx:310`、`src/app/quiz/QuizClient.tsx:269`、`:360`、`src/app/reverse/components/ReverseOutcomeCard.tsx:137` |
| `shadow-primary` 有无不一致 | 有 14 处带、6 处同族不带 | `src/components/SettingsClient.tsx:177`（不带）vs `:186`（带）就在同一个文件里 |
| 手写 `border + rounded-card + bg-card`（绕开 `.paper-card`） | **16 处** | `src/app/cases/CasesClient.tsx:105/:179`、`src/app/page.tsx:289/:366`、`src/app/train/TrainSetup.tsx:119/:313`、`src/components/QuizEntry.tsx:41`、`src/app/report/ReportClient.tsx:195`、`src/components/PsychologyDashboard.tsx:55`、`src/components/RankBadge.tsx:47`、`src/components/SettingsClient.tsx:223`、`src/app/reverse/components/ReverseOutcomeCard.tsx:32`、`src/components/PersonaPicker.tsx:144/:238`、`src/app/reverse/components/ReverseSetup.tsx:87/:266`、`src/app/reverse/components/TurnBubble.tsx:76` |
| `.paper-card` 规范使用 | 7 处 / 7 文件 | `src/components/HelpPanel.tsx:50`、`EvidencePanel.tsx:12`、`PsychologyTimeline.tsx:62`、`ReportCard.tsx:49`、`StageDebrief.tsx:40`、`SignalTimeline.tsx:21`、`ScoreBreakdown.tsx:60` |
| `.paper-sunk` / `.stamp` / `.rule-accent` | 7 处 / 4 处 / **1 处** | 后两者几乎没被用起来：`.stamp` 仅 `CasesClient.tsx:230`、`ReportCard.tsx:63`、`ReverseOutcomeCard.tsx:36`；`.rule-accent` 仅 `src/app/layout.tsx:20` |
| 分段选择器实现 | **7 处 / 6 种外观 / 0 个组件** | `src/components/PersonaPicker.tsx:124-141`（`gap-px`+`bg-border` 描边法，全仓唯一）、`PersonaPicker.tsx:90-110`（`role="radiogroup"`，全仓唯一正确 ARIA）、`src/app/train/TrainSetup.tsx:124-155`（`-mb-px -mr-px grid border-t`）、`TrainSetup.tsx:287-307`、`src/app/cases/CasesClient.tsx:63-90`（`:66-70` 与 `:81-85` 两分支逐字重复）、`src/app/quiz/QuizClient.tsx:318-343`（`border-l-2`+`bg-accent-soft`）、`src/app/reverse/components/ReverseSetup.tsx:108/177/208/236`（四处 aria-pressed 组） |
| 表单控件 | `<label>` **全仓仅 1 个**、`<input>` 6 个、`<textarea>` 3 个、`<select>` 0 个 | 唯一 label 在 `src/components/SettingsClient.tsx:282`，但**无 `htmlFor`、input 无 `id`**；同构手写另有 4 处（`PersonaPicker.tsx:241-246`、`CasesClient.tsx:52-57`、`src/app/reverse/ReverseClient.tsx:447-460`、`SettingsClient.tsx:286-293`），全靠 placeholder 当标签 |
| `rounded-control` / `border-input` / `h-11` | 62 / 8 / 24 | `border-input` 只在 4 个文件出现过——输入框描边没被统一 |
| `bg-primary`(排除 soft/light/dark) / `type-eyebrow` / `rounded-full` | 29 / 77 / 19（非 phone） | `type-eyebrow` 77 次说明「眉标」是全站最高频的排版语义，值得升为组件 prop |

#### 4.2 外部素材取用清单（本轮新增，唯一允许引用的外部输入）

> **四族全景（与另两份提示词口径一致）**：A 风格化套件（Element Plus / Naive UI / Arco / TDesign / AntD）、
> B 无样式基元（Radix / Base UI / React Aria / Ark+Zag / Mantine / Chakra / shadcn）、
> B2 CSS-class 派（daisyUI / HeroUI / Semi / Carbon）、C 交互语料（lucian-uxui-prompt / assistant-ui）。
> **依赖分四档**：抄进项目（第 0 档，`git diff package.json` 为空）> 直接装（第 1 档）>
> 先问再装（第 2 档）> 物理装不了只能读（第 3 档）。图表库永远不许装。

**素材 A：`F:\work_git\lucian-uxui-prompt`（480 个交互元素样例，MIT，只读）**
路径规律：`api/v1/{en,ko}/catalog.tsv`（列：`id  cat  category  title  tags  shape  hash  summary`）、`api/v1/{en,ko}/e/{id}.txt`、`api/v1/{en,ko}/tokens.css`。27 个分类，与本任务相关的是 buttons(18)、toggles-pickers(19)、inputs-search(20)、forms-input(23)、menus-tabs(16)、cards-content(17)、alerts-feedback(14)、loading-progress(14)、empty-error-states(7)。

**只允许取两样东西，第三样明令禁止：**

| 允许取 | 具体怎么取 | 对应到本项目 |
|---|---|---|
| **① 无障碍骨架** | 抄它们的 ARIA 组合，不抄样式 | `047` Period segmented control → `role="radiogroup"`+`role="radio"`+`aria-checked`（正是 `PersonaPicker.tsx:90-110` 已经做对的那一套，把偶发正确变成默认正确）；`025`/`434` 输入态 → `aria-invalid`+`aria-describedby`；`013`/`433` 开关 → `role="switch"`+`aria-checked`；`039` → `role="tablist"`/`aria-selected`/`aria-controls`；`438`/`439` → `aria-busy`；`453` → `role="status"`；`462` → `role="slider"`+`aria-valuenow`；`086` → `role="group"`+`aria-live`；`435`/`436` → 焦点管理（`role="alertdialog"`）；`467` → 字数上限的 `aria-invalid` |
| **② 状态矩阵的完整性** | 用它当"我漏了哪个状态"的检查表 | 四库 + 这 480 个样例共同覆盖的状态全集：default / hover / active / focus-visible / disabled / loading / invalid / readonly / empty / error / success。**本项目每个基础件都要显式回答"这 11 个状态里我负责哪几个"，没列出的状态一律视为不需要**（防止过度设计） |
| **③（禁止）视觉与配色** | — | lucian 的 `tokens.css` 是紫蓝系（`--ux-accent:#6A57F2`、渐变 `#7B61FF→#3D8BFF→#1FB89A`）并大量 glass/shadow，与本项目 C-04（零阴影/零毛玻璃）与反面清单第 7 条（紫蓝渐变 SaaS 风）**正面冲突**。引用它的任何 `--ux-*` 变量、`backdrop-filter`、渐变即判为违规，S8 直接打回 |

> 取证说明（写进提示词，防止 AI 编造）：该仓**不含** Element Plus / Naive UI / Arco / TDesign 的代码或样式——全仓 grep 这四家以及 `antd`/`vuetify`/`shadcn`/`radix`/`mantine`/`chakra`/`vant`/`nutui` 均为 0 命中（唯一 9 处 `arco` 是压缩 JS 里的变量名子串），它的 480 个元素全是**零依赖手写 HTML/CSS/JS**，统一走 `--ux-*` 自己的变量。仓库结构与提交记录：`src/elements/NNN-slug.html`（001–200 界面零件 / 201–400 整段与动效 / 401–480 essentials）+ `api/v1/{en,ko}/`（`catalog.tsv`、`e/{id}.txt`、`tokens.css`，由 `node src/build.mjs` 生成）+ `prompt-uxui-lab/index.html`（4.7MB 预构建单文件画廊）。git：`main`（HEAD `8749838`，Merge PR #5 essentials-480）与 4 个远端分支；`1fa67f3 480 elements: 30 new focused components and the new card bar` 就是最近一次扩容。**结论：它的价值只在上面两栏**——想要"四库的组件规范"必须去四库官网/源码，不能从这仓里找。

**素材 B：四大组件库的 API 惯例（只取"轴怎么切"，不取"长什么样"）**

| 库 | Button 的轴 | 可迁移的惯例 | 不可迁移的部分 |
|---|---|---|---|
| [Element Plus](https://element-plus.org/zh-CN/component/button) | `type`(primary/success/warning/danger/info) + `plain`/`text`/`round`/`circle`/`dashed` + `size`(large/default/small) | **色与层级正交**：`type` 管语义、`text` 管"无容器" | 5 种语义色（本项目只要 4 种 variant）；`circle`（真圆仅 5 类白名单，见 S3 §1.4） |
| [Naive UI](https://github.com/tusen-ai/naive-ui/blob/main/src/button/demos/zhCN/index.demo-entry.md) | `type` 定色 + `secondary`/`tertiary`/`quaternary`/`text` 布尔定**层级** + `size`(tiny/small/medium/large) + `ghost`/`dashed`/`round`/`block`/`strong`/`bordered`；`loading` 时用 spinner **覆盖** icon 而不是追加 | **层级用独立布尔/枚举，不与色混在一个 prop**；`loading` 与 `disabled` 的视觉区分（loading 保留尺寸，disabled 降透明） | quaternary 四层过深，本项目只需两层容器（有底/无底） |
| [Arco Design](https://arco.design/react/components/button) | `type`(primary/secondary/dashed/outline/text) + `size`(mini 24px/small 28px/default 32px/large 36px) + `status`(warning/danger/success，**优先级高于 type**) | **`status` 正交于 `variant`**：危险按钮 = `variant` 不变 + `status="danger"`，不必新增 `variant="danger"` | 4 档尺寸（本项目只有 lg/md/sm 三档高度 + `square` 修正，见 §4.3）；24px 迷你档在 375px 触屏上低于 44px 触控下限 |
| [TDesign](https://tdesign.tencent.com/react/llms-full.txt) | `theme`(default/primary/danger/warning/success) + `variant`(base/outline/dashed/text) + `size`(small/medium/large) + `shape` | **`theme` 与 `variant` 拆成两个 prop**（本项目落地为 `variant` + `tone` 的取舍，见规格卡 S4-B1 的备选方案） | `shape` 任意圆角、`dashed` 变体（卷宗不用虚线按钮） |

**素材 C：第二梯队四家（用来交叉验证"哪些轴是真共识"，不是用来抄）**

| 库 | Button 的轴 | 用来验证什么 |
|---|---|---|
| [Ant Design 5](https://ant.design/components/button-cn) | `type`(primary/default/dashed/text/link) + `color`(default/primary/danger/PresetColors) + `variant`(outlined/dashed/solid/text/link) + `shape`/`ghost`/`danger:boolean` + `size`(large/middle/small) | **官方迁移史**：4.0 之后「危险从 type 变成属性」——`danger: boolean` 与 `color` 并存、`color` 优先。这是本项目 `status?: 'danger'` 不新增第 5 个 variant 的**最硬先例** |
| [MUI](https://mui.com/material-ui/api/button/) | `variant`(contained/outlined/text) + `color`(inherit/primary/secondary/…) + `size` | 只留 3 个层级 + 1 个色轴，照样撑起一整套设计系统——说明本项目 4 档 variant 不寒酸 |
| [shadcn/ui](https://ui.shadcn.com/docs/components/button) | CVA：`variant` + `size`，**代码复制进项目、不是依赖** | "不新增依赖"与"有规格的组件库"**不矛盾**：shadcn 的整个卖点就是零运行时依赖 + 你拥有源码。本项目 `src/components/ui/` 就是同一个模式的手写版 |
| [Base UI](https://base-ui.com/) | v1.0.0（2025-12-11）**35 个无样式组件**，行为与样式彻底分离 | 未来若要上无障碍原语，正确姿势是"无样式行为层 + 我方 token 皮肤层"，而不是引入一套带颜色的库 |

**跨十余家（A 四家 + C 四家 + B2 四家 + D）的共同结论（这才是本项目要抄的那一条）**：「语义色」「层级」「尺寸」是三个正交轴；**「状态」（disabled / loading / invalid）走独立布尔 prop，绝不做成 variant 的枚举值**；层级最多 3～4 档，再多就是设计没想清楚。反面教材是把它们揉进一个字符串——那正是本项目现在 `bg-primary px-… text-[13px] shadow-primary` 手写串的处境。

**素材 B2：第三族「CSS-class 派」（2026-12-15 补，比前两族更贴合本项目路线）**

| 库 | 形态 | 它能验证什么 |
|---|---|---|
| **daisyUI 5**（MIT · **零依赖** · Tailwind 4 插件 `@plugin "daisyui";`） | 不给组件，给 class 组合：`btn` + `btn-primary`（语义色）+ `btn-outline`（形态）三段式 | **纯 CSS 层同样必须把"形态"和"语义色"分成两段**，否则组合会爆。这是本项目"手写组件 + Tailwind"路线最同构的先例；另注意它的圆角是主题级 `--radius-box/field/selector` 三分，与本项目 `card/control/tag` 三分几乎一一对应 |
| HeroUI v3（Apache-2.0 · Tailwind v4） | Tailwind 原生组件库 | Tailwind 里怎么分层，而不是往 CSS-in-JS 走 |
| Semi Design（MIT） | 含 AIChatInput / AIButton / AITag | AI 原生组件（思考中／工具调用／流式中断）的边界怎么切 |
| Carbon（Apache-2.0 · `@carbon/react`） | IBM 设计系统 | token 分层最完整的一套，可对照 S3 的三层命名 |

**素材 D：`assistant-ui`（MIT）** —— 只补 lucian 缺的那一块：AI 对话流（streaming / tool-call / approval / interrupted）怎么切块。属第 2 档（自带主题栈），本轮只读其切块思路。

> **依赖四档与接主题（S4／S5 必带，2026-12-16 修订）**
> 更早的口径写成「八家组件库只取轴切法」，容易被读成"干脆别读省事"，于是 AI 开始自己发明 prop 轴；
> 后来一度走到另一个极端「一家都不许装」。现行口径是**按档位走**：
> 　第 0 档 抄进项目 → 复制进 `src/components/ui/` 改写成本项目 token，`package.json` 不动，**首选**；
> 　第 1 档 直接装 → daisyUI 5（`@plugin "daisyui";`，零 JS 依赖）、Base UI、React Aria、lucide；
> 　第 2 档 先问再装 → antd 6 / Arco / TDesign / Semi / Carbon / MUI / Chakra / Mantine，
> 　　　　　　　　　　装前须说清「为什么 0/1 档不够 / 主题怎么接 --color-* / 'use client' 蔓延多少」；
> 　第 3 档 只能读 → Element Plus、Naive UI（Vue 3 专用，peerDeps 实测 `{"vue":"^3.3.0"}`）。
> 判据：第 0 档 `git diff package.json` 为空；第 1/2 档只增申报过的包，一个不多。**图表库永远不许装。**
> **装完必须接主题（三条缺一即打回）**：① 页面不出现库默认色（antd #1677ff / MUI #1976d2 / Element #409eff）；
> ② 库主题配置里颜色写 `var(--color-*)` 不写十六进制；③ 圆角/阴影走 `--radius-*` 与 `--shadow-float`。
> antd 在 App Router 另需 `@ant-design/nextjs-registry` 的 `<AntdRegistry>` 包住 layout 防首屏闪烁。
> 调用协议六步（不许跳）：① 把问题写成"某组件某轴"一行 → ② 至少跨两族（A 风格化套件 /
> B 无样式基元 / C CSS-class 派任取两组）→ ③ 取证优先级 `*.d.ts` > 官方 API 表 > 源码，证据写成
> `<库> <版本> <file:line>` + 原文 → ④ 两族以上都分开才可照切，只有一族分开算"有争议"，
> 必须用现存用量做理由，三族都没有 → 不许发明 → ⑤ 落 token 并交移植报告（查了谁 / 原文 /
> 裁决 / 落点 / 映射 / 没借什么）→ ⑥ 申报档位（`第 N 档 | 依据 | package.json 变更`）。
> **不许搬的三样**：外部 size 档（`s/m/l/mini`，本项目只有 `h-9/h-11/h-12` 三档 + `square` 修正）、
> 外部 `radius` prop（本项目圆角是主题级 token，组件不给这个 prop）、外部 `info` 语义色
> （本项目没有这个槽，一律落 neutral）。

#### 4.3 `src/components/ui/` 层设计要点（供 AI 产出规格卡时对齐）

**尺寸档位与现状的一比一映射**（这是 S4 唯一的"数学"，先算清再让 AI 写 API）：

| 尺寸 | 高度 | 现状来源 | 用途 |
|---|---|---|---|
| `size="lg"` | `h-12`（48px） | 8 处：7 处 `bg-primary`（两种宽度写法）+ 1 处描边次要按钮（`src/app/about/page.tsx:307`） | 页面主 CTA（每页至多 1 个）；描边那种靠 `variant="outline"` 区分，不新增尺寸 |
| `size="md"` | `h-11`（44px） | 24 处，触控下限 | 表单提交、卡片内主操作、输入框高度 |
| `size="sm"` | `h-9`（36px） | 17 处（含 8 处图标按钮 `h-9 w-9`） | 顶栏/工具条；**仅限鼠标与已聚焦的桌面场景** |
| `square`（修正项，**不是第 4 档**） | `md` 或 `sm` + `square` → `w-9`／`w-11`，`p-0` | `AppHeader.tsx:115/:123`、`ChatTopBar.tsx:26/:50`、`src/app/reverse/ReverseClient.tsx:465` | 图标按钮 = 高度档 + 宽度拉平；强制 `aria-label` |

> 注意两个观测：`h-12` 的 8 处里 7 处是 `bg-primary`、只有 1 处描边；`h-9` 的 17 处里有 8 处是纯图标按钮（`h-9 w-9`）。结论是"**三档高度 + `square` 修正**"——**不是**照抄四库的 3～4 档，是从本项目的实际分布反推出来的；也不是第四档，因为图标按钮的高度本来就落在 `md`/`sm` 里，只差宽度。把它做成 `size="icon"` 会让"高度"和"是不是方的"这两件事互相打架（`icon + lg` 要怎么算？），做成 `square?: boolean` 就没有这个歧义。

**12 个基础件与它们消灭的重复**（清单本身是 S4 的产出物之一，AI 必须在规格卡里逐条引用这张表的 file:line）：

| # | 组件 | 一句话职责 | 消灭的重复实现 | 引用来源 |
|---|---|---|---|---|
| B1 | `Button` | 唯一可点击容器 | 15 处手写主 CTA（7 处 `h-12` + 8 处 `h-11`，共 3+2+2+8 种 class 集合）+ 1 处 `h-12` 描边次要按钮 + 若干 `h-11` 描边/危险按钮 | 八家库的 Button（四家主看轴切分，Ant/MUI/shadcn/Base 交叉验证） |
| B2 | `Badge` + `Stamp` | 状态标记的两档（软底标签 / 朱砂方印） | `.stamp` 4 处、`rounded-full` 胶囊 19 处（非 phone） | `012` Bookmark ribbon |
| B3 | `PaperCard` | 白纸卡片 + 可选 hover 加深 | 16 处手写 `border+rounded-card+bg-card` vs 7 处 `.paper-card` | `049` Layered editorial card |
| B4 | `Field`（`label`+`input`+`error` 三件套，单文件内三导出） | 表单最小单元，强制 `htmlFor`/`id` 关联 | `SettingsClient.tsx:270-296` 私有 `Field` + 4 处同构手写，`<label>` 全仓仅 1 个 | `025` Notched floating label、`434` Input states、`467` Character limit |
| B5 | `SegmentedControl` | 分段选择（2–5 项单选） | **6 种外观**（见 §4.1 那张表） | `047` Period segmented control、`039` Sliding pill tabs |
| B6 | `Chip` | 可选/可移除的浅底标签 | `TrainSetup.tsx:287-307` 与 `ReverseSetup` 的 aria-pressed 组 | `012`、`433` |
| B7 | `Switch` | 唯一开关 | `SettingsClient.tsx:242-255`（全仓仅 1 处，但值得固化） | `013` Stretchy switch、`433` |
| B8 | `Notice` | 提示条（info/warn/danger 三态） | 4 套并存：`StageTransitionNotice.tsx:56-57`、`RiskHintBanner.tsx:31`、`InputGuard.tsx:59`、`HintSystem.tsx:51`+`:61-76` | `072` Collapsing inline alerts、`073` Rolling banner |
| B9 | `EmptyState` | 空态/错误态（含可选的行动按钮） | `088`–`092` 五类空态在本项目里全无实现 | `088`、`090`、`092`、`440` |
| B10 | `Stat` | 数字 + 标签 + 可选趋势（`tabular` 内置） | `ScoreBreakdown.tsx` 与 `PsychologyDashboard.tsx` 的数字排版散写 | `454` Agent task steps 的数值行 |
| B11 | `Bubble` | 对话气泡壳（方向 / 状态 / 尾巴角） | `MultiBubble.tsx`、`TurnBubble.tsx`、`Typewriter.tsx`、`TypingIndicator.tsx` 四处分叉 | `086` Streaming AI answer、`453` Thinking text |
| B12 | `Tabs` | 页内切换（与 B5 的边界：B5 触发即时筛选，B12 触发面板切换） | `AppHeader.tsx` 导航 + `TrainSetup.tsx:124-155` 的 `-mb-px` 网格 | `039` Sliding pill tabs |

**硬性边界**（AI 越界即打回）：B1–B12 都是**槽位**，不是皮肤；不许出现 `color` 任意值 prop、不许出现渐变/毛玻璃/任意圆角 prop；`Button` 的 `variant` 只有 4 档（`primary`/`outline`/`text`/`stamp`），危险语义走 `status?: 'danger'`——这条同时被 [Arco](https://arco.design/react/components/button)（`status` 优先于 `type`）和 [Ant Design](https://ant.design/components/button-cn)（4.0 起"危险从 type 变成属性"、`danger: boolean` 与 `color` 并存）两家独立验证，而**不是**第 5 个 variant；`size` 只有 `lg/md/sm` **三档高度 + `square?: boolean`**（不是四档）。

**5 条 grep 守卫**（在仓库根跑。基线是本轮实测的**当前**命中数；`src/components/phone/` 全程排除）：

| # | 命令 | 当前基线 | 迁移后期望 | 期望值的含义 |
|---|---|---|---|---|
| G1 | `rg -n 'className="[^"]*(h-1[12][^"]*bg-primary\|bg-primary[^"]*h-1[12])' src -g '*.tsx' -g '!src/components/phone/**'` | **18** | **0** | 手写主 CTA 串全部被 `<Button>` 取代（18 = 15 处主 CTA + 3 处图标/其他同族） |
| G2 | `rg -n 'rounded-card' src -g '*.tsx' -g '!src/components/phone/**' \| rg 'border border'` | **30** | ≤2 | 手写卡片换成 `<PaperCard>` 或 `.paper-card`；留 ≤2 是 `PaperCard` 自身与 `.paper-card` 定义处 |
| G3 | `rg -n '<label' src -g '*.tsx' -g '!src/components/phone/**' \| rg -v 'src/components/ui/'` | **1** | **0** | 所有 `<label>` 只出现在 `ui/field.tsx` 内（B4 独占） |
| G4 | `rg -n 'text-\[[0-9]' src/components/ui/` | （目录尚不存在） | **0** | `ui/` 层内部零任意字号，只用 S3 六档字阶 |
| G5 | `rg -n 'gradient\|backdrop-blur\|shadow-' src/components/ui/ -g '!*field*' \| rg -v 'shadow-(primary\|float\|soft)'` | （目录尚不存在） | **0** | `ui/` 层零渐变、零毛玻璃、阴影只用白名单三档（C-04 的机器可验证形式） |

> 用 `rg` 而不是 `grep -rnE`：G5 需要 `(?!…)` 前瞻或管道过滤，`grep -E` 不支持。G4/G5 的基线为「目录不存在」——它们守的是**新建的** `ui/` 层，不是存量代码，所以从一开始就该是 0；一旦非 0 说明规格卡里混进了任意值。这 5 条要写进 `package.json` 的 `scripts.check:ui`，让 S7 每个工单一条命令自查。

```text
【项目事实卡】
输入：S3 token 表如下：{粘贴 docs/design/S3-tokens-v2.md 全文}
     组件普查基线：{粘贴本节 4.1 的三张表}
     外部素材取用清单：{粘贴本节 4.2}
     尺寸映射表：{粘贴本节 4.3 的第一张表}

任务：组件体系归一方案（只出文档，不写实现）。

0. 先声明你的判断，再动手：这 31 个组件里，哪几个「不该进 ui/」？
   给出编号清单和理由（无状态/只有一处使用/属于业务流/属于 phone/ 豁免层）。
   对照口径：12 个「进」指的是 B1–B12 这 12 个**基础件**（§4.3 表），
   它们是「能力」不是「文件」——一个基础件可能吞掉多个旧组件（B4 Field 吞掉
   SettingsClient 里的私有 Field），也可能一个旧组件都不吞（B9 EmptyState）。
   所以先回答：现存 31 个组件里，有几个会变成 ui/ 下的**文件**？预期答案 5–9 个
   （Button/Badge/Stamp/PaperCard/Field/SegmentedControl 有明确旧宿主，
   Notice/Chip/Switch 只有一个疑似宿主，EmptyState/Stat/Bubble/Tabs 只做能力沉淀）。
   如果你算出 12，说明你在把「能力」当「文件」数，请重算。

1. 普查归档：对 src/components/（除 phone/，23 个）与
   src/app/reverse/components/（8 个）逐个归档，四类：
   基础UI（进 ui/）/ 复合展示（页面级组装，留在原地或迁 ui/ 的复合档）/
   业务（含流程状态，不进 ui/）/ 皮肤豁免（phone/，零 diff）。
   表格列：现文件 / 行数 / 归类 / 处置(保留|合并|搬迁|删除) / 目标路径 /
   消灭的 A-nn / 理由（一句话）。删除类必须写「谁引用了它」（grep 证据）。
   必须给出裁决的 3 个争议项（事实已附，不要重新 grep，直接基于事实推理）：
   a) 两份 RankBadge —— 事实是：src/app/reverse/ReverseClient.tsx:23/:373 真实引用了
      src/app/reverse/components/RankBadge.tsx（13 行、无 'use client'、组件体内直接
      computeRank()）；而 src/components/RankBadge.tsx（65 行、'use client'）第 18 行定义了
      const SSR_FALLBACK: RankState = { xp: 0, drills: 0, reverseWins: 0 }，
      用 useState(SSR_FALLBACK) + useEffect(() => setRankState(loadRank()), [])，
      其注释第 14-16 行明写「渲染路径不再出现 loadRank() 调用」。
      注意 src/lib/score/rank.ts:26 的签名是 computeRank(rank?: RankState)，
      第 27 行 state = rank ?? loadRank()——所以两份的差异**不在签名**，
      而在「谁在渲染期调了 loadRank」。请据此给合并方案：
      保留哪份、反向页怎么改、是否要把 computeRank 拆成纯函数
      computeRankOf(state: RankState)（纯）+ computeRank()（薄包装，供少数站点用）。
   b) ChatStream.tsx（316 行）/ HelpPanel.tsx（208 行）/ ScoreBreakdown.tsx（220 行）
      是该拆成 基础件组装，还是整体保留为复合组件？给判据，不要只给结论。
   c) .rule-accent 全仓只用 1 次（src/app/layout.tsx:20）——保留为工具类、
      升为组件、还是删除？

2. 为 12 个基础件写 API 规格卡（每个 ≤25 行），字段固定：
   ① 名称与文件路径（kebab 文件名 / Pascal 组件名）
   ② TS 签名（props 逐字，含联合类型的每个字面量）
   ③ 状态矩阵：从 default / hover / active / focus-visible / disabled /
      loading / invalid / readonly / empty / error / success 这 11 个里
      勾选它负责的，并写清每个状态的视觉表达（用 token 名，不用 hex）
   ④ 内部可用的 token 名（必须是 S3 表里存在的；写出「不允许使用」的 3 个）
   ⑤ 替换掉的旧写法：file:line + 原文片段（截断到 60 字符）
   ⑥ 关键片段：<30 行，只写最容易写错的那一段（状态映射表或 class 组合函数）
   ⑦ 它是否 'use client'：若是，写出唯一理由
   ⑧ 消灭的 A-nn 编号

   必须包含这 5 个（规格要求已给定，不许改题意）：
   - Button：variant: 'primary' | 'outline' | 'text' | 'stamp'，
      size: 'lg' | 'md' | 'sm' 三档高度，另有 square?: boolean（宽度拉平成图标键）、
      status?: 'danger'、loading?: boolean、disabled?: boolean、asChild?: false（本轮不做 Slot）。
      对照 h-12=lg / h-11=md / h-9=sm，图标键 = 高度档 + square（见 4.3 表）；
      **不许把 square 写成 size 的第 4 个值**，那会让"高度"与"是不是方的"两根轴打架。
      补充去重规则：若清单里同时有独立的 `IconButton`（强制 `aria-label`），则 `Button`
      **不再开 `square`**，两者只能取其一——否则同一个 `h-9 w-9` 会有两条实现路径，
      正是要消灭的那种重复。
     需明确回答：现有 14 处 shadow-primary 与 6 处缺 shadow 的不一致，在
     Button 内部如何一次性解决（提示：S3 §1.5 规定 shadow-primary 仅限
     「墨底按钮 active 态按压」）。
   - Badge + Stamp：两者的边界（软底 vs 1px 朱砂框）、是否能合为一个组件
     两个 variant、.stamp 现有 4 处调用点如何不改视觉地迁过来。
   - PaperCard：props 需覆盖 16 处手写的三种形态（纯边框 / 可 hover / 凹陷），
     说明为什么不复用 .paper-card 工具类（或为什么必须复用）。
   - Field 三件套（label + input + error，同文件三导出）：
     对照 src/components/SettingsClient.tsx:282-291 —— 那里 label 无 htmlFor、
     input 无 id、error 无 aria-describedby。规格里必须强制这三件事，
     并给出 id 的生成策略（useId 会引入 'use client' 吗？先回答这个问题）。
   - SegmentedControl：对照 7 处现有实现（6 种外观），说明它们的差异里哪些是
     「真需求」（如 QuizClient 的 border-l-2 是纵向列表）哪些是「无意的漂移」；
     若纵向与横向都要支持，用 orientation?: 'horizontal' | 'vertical' 而不是两个组件。

3. 目录结构与命名规范（一页，直接写进 docs/design/）：
   - App Router 惯例下的 ui/ 位置与是否需要 index.ts 桶文件（给结论 + 反例）
   - 文件命名 kebab、组件名 Pascal、类型名 Pascal、token 引用规则
     （只许引 S3 表里存在的名字；禁止 text-[…]、禁止 /NN 透明度、禁止 hex）
   - phone/ 的边界声明：如何用一条 lint 心智规则保证它永不被 ui/ 反向依赖
   - 4.3 结尾的 5 条 grep 守卫命令（每条给出「期望输出 = 0」的含义）

约束：
- 依赖第 0 档（不装库，抄进 `src/components/ui/`）；不写组件完整代码（关键片段 <30 行，且只允许出现在规格卡 ⑥）；
- 12 个基础件里，'use client' 最多允许 2 个，其余必须是纯 props 展示组件；
- 禁止在 ui/ 里 import @/lib/* 或 @/store/*；禁止在渲染期读 localStorage；
- 每个基础件必须能回答「它替掉了哪个 file:line」，答不出的不许进清单；
- 引用外部素材时只许引用 4.2 里点名的元素 id（如 047/025/434），
  且只取无障碍骨架与状态清单，禁止引用 lucian 的 --ux-* 变量、渐变、
  backdrop-filter 或任何紫蓝配色（与 C-04 及反面清单第 7 条冲突）。

输出顺序：第 0 节的判断 → 普查表 → 12 张规格卡 → 目录与命名规范 → grep 守卫。
不要写前言，不要复述本提示词。
```

**S4 验收标准**（人看的）：

1. 普查表 31 行齐全，每行都有「消灭的 A-nn」，删除类都有 grep 证据；
2. 12 张规格卡里，`Button` 的三档高度 + `square` 能与 §4.3 的 file:line 一对一对上；
3. 全文搜不到 `#` 开头的 hex、搜不到 `text-[`（除了引用旧写法的证据列）；
4. `'use client'` 出现次数 ≤2；
5. 5 条 grep 守卫命令都能在迁移后真实跑出 0（先在草稿上试跑一次再交付）；
6. 12 张规格卡每张都申报了准入档位，且基础件写的是「第 0 档 · 不依赖任何库」——
   12 件里出现一个第 2 档（antd / Arco / TDesign …）就是本末倒置，直接打回。

---

### S5 逐页重设计 Prompt（模板 ×10 页，每页一轮）

- **目标**：按「信息架构 → ASCII 线框 → 视觉规格 → 交互与状态」四层推进单页。
- **输入**：项目事实卡 + S2 宪法 + S3 token 表 + S4 组件清单 + 该页现状源码或截图。
- **输出格式**：固定四层结构；每层末尾附「与宪法的符合性自查」。
- **关键约束（写入模板）**：只允许引用 token 名与 ui 组件名，出现任意 px 即判违规；每页必须显式写出 **移动端 375px 的信息降级顺序**（哪些折叠、哪些前置）；报告页/案卷页必须保持既有的「判词先于分数」阅读次序（见 `src/app/report/ReportClient.tsx:18-22` 注释）。
- **建议执行顺序**：report（用户价值最高）→ train 对战场 → 首页 → reverse → quiz → cases → personas → settings → about/scenarios。先做核心链路，比赛演示路径优先。

```text
【项目事实卡】
输入：
  风格宪法：{粘贴 S2}
  Token 表：{粘贴 S3 的表，不含代码}
  可用组件清单：{粘贴 S4 第 2 节}
  本页现状：{粘贴该页源码路径清单或截图}，{你主观不满的 2-3 个点}

任务：重新设计 /{页面名} 一个页面，按四层顺序输出，等我逐层确认再进下一层。

L1 信息架构：这一页用户要完成的唯一核心任务是什么 → 按「3 秒扫一眼 / 30 秒看懂 /
   3 分钟沉浸」三级重排信息块，给出新版模块顺序表与每块的存在理由（说不出理由的块删）。
L2 线框：桌面端与 375px 端各一张 ASCII 线框图，标注间距节奏（用 section/gap token 名）
   和对齐基准；与现状线框并排对比，写 3 条「移动视线落点」差异。
L3 视觉规格表：只引用 token 名，列 区域→背景→文字档→边框/分隔→圆角→动效。
   出现任何裸 px/hex 视为错误，重写本层。
L4 交互与状态清单：本页每个可交互元素的 hover/focus/active/disabled、
   空态/加载/错误文案（错误文案必须说清「发生了什么+下一步做什么」，不许「出错了」）；
   流式对话页需包含 中断/重连/滚动锚定 行为定义（仅 train/reverse 需要）。

每层末尾：对照宪法逐条自查 ✅/❌。全程不写实现代码。
```

---

### S6 响应式与专项 Prompt

- **目标**：把散落的 `sm:/md:/lg:` 手感断点变成一份「响应式契约」，并处理三个专项：手机皮肤嵌入、长文阅读、动效预算。
- **输入**：S3 断点定义 + S5 各页 L2 线框。
- **输出格式**：① 断点契约表（断点 × 每页主导航/CTA/卡片列数/表格的形态）；② 三个专项方案，各含规则 + 检查方法。
- **关键约束**：移动优先（base 即手机样式，`md+` 是增强而非补丁）；手机皮肤在真机上的嵌套宽度问题（PhoneFrame 在 375px 屏内的缩放策略）必须给出结论；`.reveal` 动效保持「一次性、无交错」原则，新增动效必须过 `prefers-reduced-motion`。
- **衔接**：契约表贴进 S7 每个实现 Prompt 的约束段。

```text
【项目事实卡】
输入：S3 断点定义：{粘贴}；各页线框摘要：{粘贴 S5 各页 L2 结论}

任务：输出《响应式契约 v1》+ 三份专项方案。

1. 契约表：行=断点(<768 / 768–1024 / ≥1024)，列=顶部导航形态、主 CTA 形态、
   卡片列数、报告页时间线形态、长文行长（max-ch 规格）。现状里所有
   AppHeader 的 sm:/md:/lg: 行为必须被这张表完整覆盖，覆盖不了的差异要指出并裁决。
2. 专项 A｜仿真手机皮肤：PhoneFrame 在 375px 视口内的最大缩放方案
   （等比缩壳/裁切状态栏/横滑），给出规则与 CSS 策略描述（不写完整代码）。
   皮肤内部（phone/ 目录）规则重申：豁免，不参与响应式契约。
3. 专项 B｜长文阅读（cases/report/about）：行长 ≤40 汉字、宋体标题+黑体正文的
   字号配对在移动端的最小值、引用块 paper-sunk 的移动端 padding 规格。
4. 专项 C｜动效预算：全站非交互触发的动画总时长预算（现有仅 .reveal 480ms 一次），
   任何新增需写明目的并通过 reduced-motion 降级定义。

输出后自检：任选 3 个现有组件，按契约表推演 375px 渲染结果，贴出推演过程。
```

---

### S7 实现迁移 Prompt（模板 ×每页/每组件，小步执行）

- **目标**：产出可直接交给 AI 编码助手执行的原子任务，每步可编译、可回滚、可测试。
- **输入**：该页 S5 四层方案 + S3 迁移映射表 + 相关文件。
- **输出格式**：按文件给出 diff 级修改说明；每步附「验证命令」。
- **关键约束（写死在模板里）**：
  - 顺序：先 `globals.css` token 落地 → 建 `src/components/ui/` 基础件 → 按页替换 → 删重复实现 → 全局 grep 清零。
  - 每次任务 ≤2 个文件的实质改动；改完必须跑 `npm test` 与 `npm run build`；
  - 下一步照 AGENTS.md 要求先读 `node_modules/next/dist/docs/` 相关文档再动 App Router 代码；
  - 不得顺手「优化」lib/ 逻辑、API 路由、phone/ 皮肤；
  - 不许新增依赖。

```text
【项目事实卡】
任务：执行迁移工单 M-{n}。

工单内容：{例：M-1 按 S3 代码块重写 src/app/globals.css 的 :root 与 @theme inline，
保留原有注释风格并为每个新增 token 补一句「为什么」；不改其他文件}
或：{例：M-4 将 src/components/AppHeader.tsx 中 3 处手写按钮 class 串替换为
<ui.Button>，行为保持完全一致}

执行规则：
1. 动手前先读 AGENTS.md 指向的 Next.js 16 文档中与本工单相关的部分；
2. 只改本工单列出的文件；发现范围外问题记录到「待办发现」区，不动手；
3. 完成后逐条自检：是否仍有 text-[ 或 /NN 透明度残留（phone/ 目录豁免）？
   对比度是否≥4.5:1（次级文字对照实际背景色计算）？
4. 输出：修改文件清单 + 每文件 diff + 待办发现 + 验证命令执行结果
   （npx tsc --noEmit; npm test; npm run build 三个必须贴出通过证据）。
```

**S7 工单拆分建议**（按依赖排序）：

```
M-1 globals.css token v2 落地（含 @theme 映射）          M-2 全局 grep 建立残留基线
M-3 ui/Button + Badge/Stamp（合并两份 RankBadge）        M-4 AppHeader 迁移
M-5 ui/PaperCard + Field 三件套                          M-6 settings/personas 表单页迁移
M-7 首页 page.tsx 按 S5 方案迁移                         M-8 report 页迁移
M-9 train/reverse 对话页迁移（保留流式逻辑）             M-10 cases/quiz/about 迁移
M-11 phone/ 边界审计（确认零改动）                       M-12 任意值清零 + 死样式删除
```

---

### S8 验收与自检 Prompt

- **目标**：对着 S1 的 A-nn 清单和 S2 宪法做闭环验收，形成「已解决/未解决」报告。
- **输入**：迁移后的关键文件 + S1 清单 + S2 宪法 + 每页新截图。
- **输出格式**：`A-nn 销账表`（状态：已修复/部分/未修复/撤销）+ 宪法逐条判定 + 新引入问题清单（B-nn）。
- **附加**：可让 AI 按 Vercel Web Interface Guidelines 逐条过一遍可访问性与工程项（焦点可见、图标按钮 aria-label、`aria-live`、表格 `<th scope>`、虚拟列表、touch 目标 ≥44px、`prefers-reduced-motion`）。

```text
【项目事实卡】
输入：S1 问题清单：{粘贴}；S2 宪法：{粘贴}；本轮改动涉及文件：{清单}；
渲染截图：{贴 375px 与 1440px 各一张/页}

任务：验收审计。
1. 逐条销账 A-nn：已修复（给出证据 file:line 或截图区域）/部分/未修复/
   撤销（撤销必须写理由）。
2. 宪法逐条判定，任何 ❌ 给出修复工单（写成 M-n 格式）。
3. 新引入问题从 B-01 编号（重点盯：token 替换引入的对比度回归、
   ui 组件替换引入的类名覆盖冲突、被误删的 globals.css 注释）。
4. 可访问性专项：对照清单检查——图标按钮 aria-label、表单 label 关联、
   流式更新的 aria-live="polite"、焦点环在宣纸底上可见、375px 无横向滚动、
   报告页数字是否 tabular 对齐。
5. 依赖档位专项：`git diff package.json` 里每个新包能否在 S4 规格卡找到申报；
   `src/components/ui/` 的 import 里是否混进了注册表库名（第 0 档不许有）；
   若确有第 2 档的库，验 §4.2 的三条接主题证据（无库默认色 / 颜色走 var(--color-*) /
   圆角走 --radius-*）；图表库必须为零，六维图能 grep 到手写 `<svg`。
6. 结论：给出「可发布 / 修复 N 个工单后可发布」判定。
```

---

## 第四部分：开发执行清单（人看的，不是给 AI 的）

1. **冻结基线**：`git switch -c ui-replan`；截图留存 10 个页面现状（375/1440 各一套）——S8 对比要用。
2. 按 S1→S2→S3→S4 顺序跑提示词（每份产出存入 `docs/design/`），此阶段不碰代码。
3. S7 从 M-1 开始小步迁移；每个工单一次 commit，message 带 A-nn/B-nn 编号。
4. 每完成 M-4（导航）与 M-8（报告页）就肉眼回归一次核心链路：首页→训练→报告。
5. 全程红线：`src/components/phone/` 零 diff；`git diff --stat src/components/phone/` 每次合并前必须为空。
6. 比赛相关提醒：重设计不要动 `lib/psychology`、`lib/score` 的评分逻辑和测试——UI 工单里出现这两个目录的改动一律回滚重做。

## 第五部分：后续迭代优化建议

- **三轮收敛法**：每页最多三轮（方案→迁移→视觉微调），第四轮还不满意说明是 S5 输入问题（截图没给够/不满点没写具体），回到输入层而不是继续改代码。
- **残留监控**：在 CI 或本地加一条 grep 守卫，巩固 S3 成果：
  `grep -rnE "text-\[|foreground/[0-9]" src --include=*.tsx | grep -v "src/components/phone"` —— 期望恒为 0。
- **组件截图对比**：ui/ 组件建 Storybook 替代物成本高于收益，改为在 `/about` 挂一个仅 dev 可见的设计系统预览页，每轮重设计肉眼 diff。
- **数据驱动收尾**：上线后看「报告页停留时长」和「二次演练率」两个指标——它们分别验证「复盘看得懂」和「产品值得回来」，比界面美观度更接近这次重设计的成功标准。
