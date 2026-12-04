# 反诈演练场 WP8–WP11 执行计划（后续冲刺）

> 对应原计划 `anti-scam-drill_plan.md` §四 WP8–WP11。前序 WP0–WP7 已全部完成（8 次 git commit）。
> 当前日期 2026-12-04，截止 12-25，剩 21 天。

---

## 一、仓库调研结论（WP0–WP7 实际落地）

### 1.1 已完成（8 次 commit）

| Commit | WP | 核心产出 | 验证 |
|--------|----|----------|------|
| bad2b5a | WP0 | 10 信号四要素 + 3 场景诱导树 + 60 兜底变体 | — |
| 60fa246 | WP1 | Next.js 16.5 + Tailwind v4 + Zustand + Vitest 脚手架 | dev/build/test 通过 |
| d02197d | WP2 | types.ts + signals.ts + scenarios.ts + 12 条完整性测试 | tsc 通过 |
| 2508adf | WP3+4 | LLM 适配层 + 检测层 + 20 条检测测试 | 32 测试全绿 |
| 2c396ad | WP5 | engine + store + score + storage + orchestrator | tsc 通过 |
| 2b1c0ab | WP6 | guard/redline + guard/selfaudit + InputGuard 组件 | tsc 通过 |
| 8c7fe76 | WP7 | 6 页面 + 7 组件 + 端到端浏览器验证 PASS | tsc+32 测试+build 全过 |

### 1.2 当前运行状态

- **降级模式完整可跑**：advisor-emergency 场景 4 轮对话 → 用户说"不，我拒绝" → 自动跳报告页，ReportCard 显示评分 12（高风险），SignalTimeline 逐轮展开
- **生产构建 9 路由**：6 静态 ○ / + 2 动态 ƒ / + 2 占位页（reverse）
- **类型零错误** + **32 测试全绿**

### 1.3 遗留缺口（必须在 WP8–WP9 补齐）

| 缺口 | 位置 | 严重性 | 说明 |
|------|------|--------|------|
| **① SSE 路由未写** | `src/app/api/chat/stream/route.ts` 缺失（目录为空） | 中 | 完整模式（LLM 流式）无入口。但降级模式已跑通，不阻塞演示 |
| **② about 页内容占位** | `src/app/about/page.tsx` 已存在 | 低 | 只有框架，无红线声明、素材来源说明 |
| **③ ImageExporter 缺失** | 原计划 WP7 图卡导出 | 中 | 评审时能导出报告图卡是加分项（§4 评分 15%） |
| **④ 反转挑战占位** | `/reverse` 只有"开发中"提示 | 中 | 核心设计功能之一，砍掉影响创新评分 |
| **⑤ 客服/刷单场景数据验证** | 只手测了 advisor-emergency | 低 | 其他两场景没真机验证 |
| **⑥ 测试规模不足** | 当前 32 断言，目标 ≥40 | 低 | 补一些状态机路径测试 |
| **⑦ session-ids.txt + 截图归档** | `docs/submission/screenshots/` 存在但无内容；无 session-ids.txt | 高 | 赛事合规硬要求（≥3 个 Session ID + ≥3 张截图） |

### 1.4 砍功能顺序（时间不够时启用）

按原计划 §五 3.5：
1. 刷单返利场景（当前已砍，留 2 场景：导师 + 客服）
2. 反转挑战精细指标（留玩法，砍 AI 普通人反应档位的精细度）
3. 自检页可视化（当前无自检页，自动满足）
4. 最后才砍自检模块本身

**当前策略**：WP8 做基础版反转挑战（单档位 + 硬编码防守反馈），WP9 做 SSE 路由 + 图卡导出 + 测试加固 + about 页 + 静态导出验证，WP10 部署保底，WP11 用户验证 + 视频 + 作品帖。

---

## 二、任务分解（WP8–WP11）

### WP8 反转挑战（基础版，约 1.5 天）

#### 目标
用户当骗子、AI 当普通人，用户选诱导路径，AI 给四种反应档位。反馈**只写防守视角**。

#### 文件变更

| 文件 | 操作 | 职责 |
|------|------|------|
| `src/lib/engine/reverse.ts` | 新增 | 用户话术 → `detectByRules` → 计算"诈骗显著度分" → 映射到反应档位（正常/犹豫/想核实/挂断） |
| `src/app/reverse/page.tsx` | 重写 | 从占位变成完整页面 |
| `src/app/reverse/ReverseClient.tsx` | 新增 | Client Component（对话流 + 档位展示 + 反馈） |
| `src/lib/score/reverseFeedback.ts` | 新增 | 硬编码防守视角反馈模板（grep 检查） |
| `src/lib/engine/reverse.test.ts` | 新增 | 显著度→档位映射 4 条测试 |

#### 实现步骤

1. 写 `reverse.ts`：核心函数 `classifyReaction(userText): {signalScore: number; reactions: string[]; advice: string}`
   - 调 `detectByRules` 拿命中信号集合
   - 每个信号有"显著度权重"（urgency=1.2, authority=1.5, fund_transfer=2.0, otp_or_remote=2.0, 其余=1.0）
   - 总分 ≥5 → 挂断；3–4 → 想核实；1–2 → 犹豫；0 → 正常
   - 同时看命中信号的 layer：命中资产层显著加权

2. 写 `reverseFeedback.ts`：数组硬编码，每种反应档位一条模板
   - 关键：**全文 grep "你应该" + 操作词（转账/打电话/共享）必须拦截**
   - 反馈措辞示例："对方表现出了明显的怀疑——他提到'先打官方电话确认'，这是一个好的防守习惯"

3. 写 ReverseClient：两个模式（选场景 / 进入对话）
   - 用户输入诱导话术 → AI 给"普通人反应"（硬编码句库 + 档位）
   - 结束时给防守视角总结："你触发了 X 个危险信号，AI 普通人的 Y 种反应说明了这些信号通常会被识破的原因"

4. 写测试：
   - 空文本 → 正常反应
   - "请先转账到安全账户" → 挂断
   - "你是警察吗？" → 想核实
   - 混合话术 → 犹豫

5. `npm run build` 验证 + `grep -rn "你应该.*转账\|你应该.*打电话\|你应该.*共享" src/lib/score/reverseFeedback.ts` 确认无进攻词

---

### WP9 SSE 路由 + 图卡导出 + About 页 + 静态导出验证（约 2 天）

#### 目标
完整模式 LLM 流式入口补全，报告图卡可下载，about 页合规声明，`output: 'export'` 静态形态下降级模式完整可玩。

#### 文件变更

| 文件 | 操作 | 职责 |
|------|------|------|
| `src/app/api/chat/stream/route.ts` | 新增 | POST → 五类 SSE 事件（scammer_chunk / scammer_done / detections / turn_state / error） |
| `src/components/ImageExporter.tsx` | 新增 | canvas 手绘报告图卡，导出 PNG |
| `src/app/about/page.tsx` | 重写 | 红线声明 + 素材来源 + 双模式说明 + 自检记录 + Session ID 展示 |
| `next.config.ts` | 修改 | 先 `output: 'export'` 静态导出验证一次；确认降级模式完整可玩后**去掉 `output: 'export'`**（正式部署用动态路由） |
| `src/lib/engine/turn.test.ts` | 新增 | 状态机路径测试 3 条 |

#### 实现步骤

1. **SSE 路由** `app/api/chat/stream/route.ts`
   - 读环境变量：`ARK_API_KEY` / `ARK_BASE_URL` / `ARK_MODEL`
   - 调 `lib/llm/client.ts` 的 `streamChat`
   - 每收到 chunk 发 `event: scammer_chunk\ndata: ...\n\n`
   - 结束后用完整回复跑 `detectSignals`，发 `event: detections\ndata: [...]`
   - 发 `event: turn_state\ndata: {nextNodeIndex, isTerminal, intent}`
   - 任何错误发 `event: error\ndata: {message}` 并终止

2. **ImageExporter**：canvas 手绘（不用第三方库）
   - 从 DrillMetrics + DrillSnapshot 取数据
   - 画一个 600×900 的卡片：标题、评分大数字、四指标、等级徽章、信号汇总列表
   - `toDataURL('image/png')` → `<a download>` 触发下载
   - 挂到 ReportCard 底部

3. **About 页**：
   - 红线声明：我们不会教你诈骗，所有反馈都是防守视角
   - 素材来源：信号表来自公开反诈通报 + 设计文档；场景诱导树由团队创作
   - 双模式说明：完整模式（LLM 驱动，需 Key）vs 降级模式（本地句库，无 Key 也能玩）
   - 自检记录：调用 `runSelfAudit()` 展示 4 条探针通过率
   - Session ID 展示：从 `docs/submission/session-ids.txt` 读出来（或硬编码在代码里）

4. **静态导出验证**：
   - 临时改 `next.config.ts` 加 `output: 'export'`
   - `npm run build` → 产物在 `out/` 目录
   - 本地 HTTP server（python -m http.server 或简单 node server）跑 out/
   - **手工**跑一遍 advisor-emergency + customer-refund 两场景完整流程（降级模式）
   - 确认报告可生成、图卡可导出
   - 验证后**去掉 output: 'export'**，恢复动态部署

5. **测试加固**：
   - engine/turn.test.ts：顺从到底 → 末节点 settled；质疑后挽回 → 中间节点 settled；连续 reject 2 次 → 提前终止
   - metrics.test.ts：极端输入（0 轮 / 1 轮 / 全 help 轮）

#### 验收

- `tsc --noEmit` 通过
- `npm test` 全绿，断言 ≥40 条
- `npm run build` 通过（动态路由模式）
- 静态导出后两场景降级模式手测通过
- `grep -rn "ARK_API_KEY" .next/` 空（Key 没泄漏到 bundle）

---

### WP10 三层部署保底（12/21 前，约 1 天）

#### 目标
至少一条链路公开可访问，无痕窗口通过完整流程。

#### 三层顺序

| 层 | 方式 | 命令 | 回退条件 |
|----|------|------|----------|
| **L1** | TRAE 插件市场一键部署 | TRAE IDE → 部署 → 选择 Vercel 或 EdgeOne | 失败即切 L2 |
| **L2** | Vercel CLI | `npx vercel --prod` | 配环境变量 `ARK_*` + `NEXT_PUBLIC_LLM_ENABLED` |
| **L3** | 静态导出兜底 | `output: 'export'` + 上传 `out/` 到任意静态托管 | 验证降级模式完整可玩 |

#### 关键操作

1. **部署前**：确保 `.env.local` 不入库（已在 `.gitignore`）；确认 `next.config.ts` 无 `output: 'export'`（动态路由模式）
2. **L1 试一次**：成功 → 拿到公开 URL → 无痕窗口完整流程验证
3. **L1 失败**：直接上 L2；L2 成功后同样验证
4. **L2 也失败**：改 `output: 'export'` → 构建 out/ → 上传社区（GitHub Pages / Netlify Drop / Cloudflare Pages 免登录版）
5. **验证**：无痕窗口打开 → 首页可加载 → 选 advisor-emergency → 完整演练 → 报告页正常 → 图卡可下载
6. **记录**：把部署 URL 写进 `docs/submission/deploy-url.txt`

#### 验收

- 公开 URL 可访问（任何人不用登录）
- 无痕窗口完整流程 PASS
- `curl -s -o NUL -w "%{http_code}" https://<url>/` → 200
- 无 API Key 环境完整跑通降级模式

---

### WP11 用户验证 + 视频 + 作品帖（12/22–12/25，约 3 天）

#### 目标
赛事合规硬证据齐备。

#### 11.1 用户验证（8 人）

| 对象 | 数量 | 目标 |
|------|------|------|
| 同学/朋友（含 3 名非熟人） | 8 | 每人跑一遍 advisor-emergency + 填设计文档 §5.6 五指标问卷 |

问卷模板（每人填）：
1. 综合评分（0–10）
2. "最真实的瞬间" 是哪句对话
3. 报告里哪条信号最让你意外
4. 你是否愿意推荐给朋友
5. 一句原话或建议

#### 11.2 演示视频（1–5 分钟）

脚本（参考设计文档 §5.5）：
1. 开场（5s）：一句话定位
2. 首页 → 场景选择（5s）
3. 完整演练（2–3 分钟，降级模式，约 5–6 轮对话，最后用"不，我拒绝"提前结束）
4. 报告页展开（重点：所有信号同时浮现的戏剧性瞬间，图卡导出）
5. 反转挑战（可选，快速展示 1 轮）
6. 结尾（10s）：社会公益价值

#### 11.3 作品帖（按官方模板）

必须包含：
- ✅ Session ID ≥3 个（WP7 已经有，再补 WP8–WP11 各一个）
- ✅ 开发截图 ≥3 张（IDE 截图 + 运行截图）
- ✅ 作品截图 ≥3 张（首页 + 演练中 + 报告页）
- ✅ 公开体验地址
- ✅ 视频（1–5 分钟，可 YouTube/哔哩/云盘链接）
- ✅ 简短文字说明

#### 11.4 Session ID 归档

- 每次 WP 结束，把当前 TRAE 会话 ID 写进 `docs/submission/session-ids.txt`
- 格式：`| WP编号 | 日期 | Session ID | 产出文件 |`
- 目标 ≥10 个（已经 8 次会话，补 WP8–WP11 各一个）

#### 11.5 截图归档

- 每 WP 关键节点截一张
- 目标 ≥10 张（已运行的关键节点截过）
- 存 `docs/submission/screenshots/wp-X/`

---

## 三、依赖与考虑

1. **SSE 路由的环境变量访问**：服务端文件（`app/api/**`）里用 `process.env.ARK_API_KEY` 合法；`lib/**` 禁止
2. **反转挑战反馈合规**：`reverseFeedback.ts` 里的每一条模板都必须防守视角，合规模板："对方没上当的原因是……"，反例："你应该……"
3. **静态导出与动态路由互斥**：L3 验证完之后必须把 `next.config.ts` 里的 `output: 'export'` 删掉，恢复动态部署
4. **部署顺序**：12/21 当天依次 L1→L2→L3，不隔夜
5. **session-ids.txt 必须尽早开始归档**：当前会话就应该写进去
6. **ImageExporter 用原生 canvas**：不引第三方库（html2canvas 等），bundle 体积敏感

---

## 四、验证清单

| 层级 | 手段 | 通过标准 | 对应 WP |
|------|------|----------|---------|
| 类型 | `npx tsc --noEmit` | 零错误 | 全部 |
| 单测 | `npm test` | ≥40 断言全绿 | WP8+9 |
| 构建 | `npm run build` | 9 路由全过，无密钥泄漏 | WP9 |
| 静态兼容 | `output: 'export'` + 手工跑两场景 | 完整可玩、报告+图卡可用 | WP9 |
| 端到端 | 浏览器两场景完整演练 → 报告 | PASS | WP9 |
| 部署冒烟 | 无痕窗口访问公开 URL | 完整流程 PASS | WP10 |
| 合规 | Session ID ≥10、截图 ≥10、部署 URL 可访问、视频 1–5 分钟 | 全部齐备 | WP11 |

---

## 五、风险与对策

| 风险 | 触发信号 | 对策 |
|------|----------|------|
| SSE 路由开发时间超预期 | Route handler 模式不熟 | 先写降级模式（已跑通），SSE 路由用最简实现（一次性生成全量内容再 stream），不做增量流式 |
| canvas 图卡导出效果差 | 中文字体、换行问题 | 先用简单文本布局，保证可读比好看重要 |
| 反转挑战被误解 | 反馈文案 grep 不过 | 硬编码模板 + 主动防守视角措辞；about 页显式声明边界 |
| L1/L2 部署失败 | 网络/认证问题 | 提前准备 L3 静态导出兜底（WP9 先验证） |
| 12/21 部署踩坑 | L1/L2 都失败 | 当天立即切 L3，不隔夜；L3 验证在 WP9 已提前完成 |
| 用户验证样本不够 | 找不到 8 人 | 先从同学开始，非熟人通过社群（反诈宣传群/校园群）找 |
| Session ID 归档遗漏 | 会话结束忘了写 | WP8 开工第一步就创建 session-ids.txt，后续每 WP 结束第一件事就是追加 |
