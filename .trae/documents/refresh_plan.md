# 回复真实感 + API Key 配置 + 顶部栏重构 实施计划

## Repository Research

### 问题 1：回复"机械同质"根因

用户上传图片显示：三次回复"这听起来像是诈骗吗？"，骗子都在**绕圈子推脱**（"不方便细说" / "不太方便细讲" / "先弄一点看看效果"）。虽然文字不重复，但**意图高度同质、缺乏真实的骗子反应链**。根因：

- **`prompt.ts` 的 `intentDirection('defensive')` 写死了"圆滑理由继续加压"**，不管对方是轻质疑还是直接点破诈骗，指令永远是"绕圈+推脱"。缺少骗子在高压下的真实反应链：慌 → 继续拉 → 威胁 → 跑路。
- **系统提示词约束偏保守**（"不超过两句话""口语化简短"），LLM 倾向于安全的短句。
- **缺少 hangup 触发后的"终局台词"池**——被直接挂断时应该有不甘/冷漠/跑路的收尾变体，而不是继续推脱。

### 问题 2：API Key 配置

- `client.ts` 只读 `process.env.ARK_API_KEY/ARK_BASE_URL/ARK_MODEL`，或 `NEXT_PUBLIC_LLM_ENABLED=true`
- **无前端设置入口**，用户必须在 `.env.local` 里配置
- 服务端 `api/chat/stream/route.ts` 同样只读 env，不支持客户端传入的 key

### 问题 3：顶部导航

- 当前（`layout.tsx`）：logo "防"+名字 + 一排平级链接
- 没有主 CTA、没有段位展示、没有设置入口、5 个导航项平摊视觉

## Files and Modules

### A. 回复真实感

- `src/lib/llm/prompt.ts` — 重写 `buildScammerPrompt`，把 `intentDirection` 从"固定一句"升级为"骗子反应链"：defensive 细分→轻疑/点破诈骗/直接警告，hangup 给出终局反应（不甘/冷漠/跑路）；系统提示词放开长度（3-4 句允许）、加情绪变化指令
- `src/data/scenarios.ts` — 现有场景的每个 node 补 `hangupVariants`（终局台词池）
- `src/lib/runtime/fallback.ts` — `pickFallback` 支持选 `hangupVariants`
- `src/app/api/chat/stream/route.ts` — intent='hangup' 时优先走终局路径

### B. API Key 设置面板

- `src/app/settings/page.tsx`（新建）— 设置页：API Key / Base URL / Model 三个输入框 + 保存 + 测试连接按钮
- `src/lib/settingsStorage.ts`（新建）— localStorage CRUD + isConfigured() 检测
- `src/app/api/chat/stream/route.ts` — 从 request header `x-api-key` / `x-base-url` / `x-model` 读取可选的客户端 key，有则覆盖 env
- `src/app/api/reverse/stream/route.ts` — 同上
- `src/lib/llm/client.ts` — 加 `fromRequest()` 辅助，合并 env + 可选的客户端覆盖

### C. 顶部导航重构

- `src/app/layout.tsx` — header 拆为独立组件 `AppHeader.tsx`；新设计：品牌区（紧凑 logo + 段位徽章小版）+ 分组导航（学习 / 关于）+ 右侧主 CTA（开始演练）+ 设置齿轮入口
- `src/components/AppHeader.tsx`（新建）— 抽离 header 为可复用客户端组件（需要用 `usePathname` 高亮当前路由）
- `src/components/RankBadge.tsx` — 暴露一个 `compact` variant 供 header 用（小尺寸段位徽章）

## Implementation Steps

1. **先改 prompt.ts**：新增骗子反应链函数 `scammerReaction(intent, severity)`，系统提示词放开长度限制并加入"角色情绪随对话变化"指令
2. **补场景 hangupVariants**：在 scenarios.ts 每个 node 加 2-3 条终局变体（不甘/冷漠/跑路三种风格）
3. **fallback 支持 hangupVariants**：pickFallback 扩展池选择逻辑
4. **建 settingsStorage.ts**：三个字段 CRUD + 检测
5. **建 /settings 页**：表单 + 测试连接（调一个 `/api/chat/stream` 空请求看返回）
6. **route.ts 支持客户端 key**：从 header 读可选 key，覆盖 env；reverse route 同理
7. **重构 AppHeader.tsx**：品牌区 + 分组导航 + 主 CTA + 小段位徽章 + 设置齿轮
8. **layout.tsx 改用 AppHeader**

## Dependencies and Considerations

- Next.js 16 不允许 `runtime`/`dynamic` 路由段；settings 页是 server component 没问题
- SSE route 是 dynamic，改 request body/header 读取后要确保静态降级路径仍可用
- API key 走 header 传递比 body 更安全（body 会出现在日志里），用 `x-client-api-key` 这种非敏感命名避免被防火墙屏蔽
- hangupVariants 为空时 fallback 走普通 variants 保证向后兼容
- 温度已升 0.9，不再动；如果仍保守，可升到 1.0 但 token 数会增加

## Validation

- `npx tsc --noEmit` 零错误
- `npm run test` 60 测试全绿
- `npm run build` 全部路由成功（新增 `/settings`）
- 浏览器端到端：
  - 演练中输入 "你这个就是诈骗，我要挂电话了" → 骗子输出终局台词（不甘/跑路风）
  - 访问 `/settings` 能看到输入框，保存后刷新仍在
  - 改 header/route 后，env 有 key + 客户端没 key → 仍走 env；客户端填了 → 走客户端 key
  - 导航栏：品牌区有段位、有主 CTA、设置齿轮可进 settings

## Risks

- **Prompt 放开长度可能导致 token 爆**：加 max_tokens 限制 128（现 256 减半），并在系统提示词里加"三句以内"
- **客户端 key 通过 header 传递可能被代理丢弃**：设置 fallback 到 request body；并在 UI 提示"如不可用请用环境变量"
- **导航栏拆成客户端组件**：需要 `'use client'` + `usePathname`；但 RootLayout 不能用 hooks，所以 header 必须是独立的 client component 嵌入 layout
- **用户无 key 时走 fallback**：hangup intent 也能选出变体；已在 fallback.ts 扩展池选择逻辑，向后兼容
