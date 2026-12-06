# 🛡️ 反诈演练场 · Anti-Scam Drill

一款用 **真实话术链 + 4-tier 意图引擎** 训练你识别诈骗信号的 AI 应用。用户同时可以切换视角，在「反转挑战」里扮演诈骗者，把自己送进对方的说服链路——从两端理解同一件事。

> 本项目仅用于反诈教育与研究。所有诱导话术和诈骗剧本都是教材，不提供任何诈骗教学、不涉及任何真实资金操作。

---

## ✨ 功能一览

| 页面 | 路由 | 做什么 |
|---|---|---|
| 首页 | `/` | 段位概览、快速入口、最近案卷 |
| 训练 | `/train` | 6 类剧本，与 AI 诈骗者多轮对话 |
| 反转挑战 | `/reverse` | 你当诈骗者，看 AI 普通人会不会上当 |
| 题库 | `/quiz` | 百道识别题，随机抽取 + 解析 |
| 案卷库 | `/cases` | 真实案例归档，按话术链检索 |
| 画像选择 | `/personas` | 两步流程 + sticky 底栏 |
| 设置 | `/settings` | API 配置、模型切换 |
| 关于 | `/about` | 合规声明 |

## 🧠 核心机制

**4-tier 反应引擎**（`src/lib/engine/reverse.ts`）——普通人不会非黑即白地"上当 / 挂断"，而是四档渐进：

| Tier | 行为 | 对诈骗者 |
|---|---|---|
| `normal` | 顺着说下去，没怀疑 | 警惕值 +0.5 |
| `hesitate` | "等一下，这不太对吧" | 警惕值 +1.0 |
| `verify` | "我要打官方电话核实" | 警惕值 +2.0 |
| `hangup` | 直接挂掉 | 警惕值 +4.0，接近失败 |

**信号库**（`src/data/signals.ts`）——6 类信号在训练和反转中双向触发：
- 冒用权威身份 / 制造紧迫感 / 跳渠道私聊 / 要求保密 / 利诱返利 / 索要敏感信息

**SSE LLM 双模式**：
- 有 API key → 豆包 Ark 实时流式对话（`/api/chat/stream`、`/api/reverse/stream`）
- 无 API key → 自动降级为本地句库变体模式，功能完整可离线使用

**反转挑战**（`/reverse`）：配置全部前置，进入后只剩聊天界面。气泡默认只显示对话，点击才展开拆解（tier 色点 + 信号 + 阶段 + 教练）。历史收进右侧抽屉，结局卡显示现实退出点和真实案卷链接。

## 🛠️ 技术栈

- **Next.js 16**（App Router + Turbopack + 动态 API routes）
- **React 19** + **Tailwind CSS v4**（零配置 token，纯 `globals.css`）
- **Zustand 5**（段位 / 偏好状态，localStorage 持久化）
- **Lucide React**（线性图标 + 色点，统一视觉语言）
- **Vitest**（75 个单元测试覆盖引擎 / 信号 / 案卷）

## 🚀 快速开始

```bash
# 1. 安装
npm install

# 2. 配置（可选，不配置自动降级本地句库模式）
cp .env.example .env.local
# 编辑 .env.local，填入 ARK_API_KEY / ARK_BASE_URL / ARK_MODEL
# NEXT_PUBLIC_LLM_ENABLED=true 才会启用完整 LLM 模式

# 3. 开发
npm run dev
# 访问 http://localhost:3000

# 4. 生产
npm run build
npm run start
```

## 🧪 测试

```bash
npm run test        # 跑全部 75 个单元测试
npm run test:watch  # 监听模式
npm run lint        # ESLint
```

## 📦 部署

本项目使用动态 API routes（`/api/chat/stream`、`/api/reverse/stream`），不能用纯静态导出。推荐 **Vercel**：

1. Push 到 GitHub
2. 在 Vercel Import 仓库（Next.js 框架自动识别，零配置）
3. 在 Vercel Dashboard → Settings → Environment Variables 填入：
   - `ARK_API_KEY`
   - `ARK_BASE_URL`
   - `ARK_MODEL`
   - `NEXT_PUBLIC_LLM_ENABLED` = `true`
4. Deploy → 拿到可访问 URL

其他支持 Node.js 的平台（Render、Fly.io、Railway）同样可用，需设置 `npm run build && npm run start`。

## 📁 项目结构

```
src/
├── app/
│   ├── page.tsx          # 首页
│   ├── about/            # 合规声明
│   ├── cases/            # 案卷库
│   ├── personas/         # 画像选择页
│   ├── quiz/             # 题库
│   ├── reverse/          # 反转挑战（含 6 个受控子组件）
│   ├── scenarios/        # 剧本列表
│   ├── settings/         # API 设置
│   ├── train/            # 训练对话
│   └── api/
│       ├── chat/stream    # 训练 LLM SSE
│       └── reverse/stream # 反转 LLM SSE
├── components/            # UI 组件（AppHeader / PersonaPicker / ...）
├── data/                  # 剧本 / 信号 / 画像 / 案卷数据
├── lib/
│   ├── engine/            # 4-tier reaction / reverse session
│   ├── detect/            # 话术规则检测
│   ├── llm/               # SSE 客户端
│   ├── quiz/              # 题库引擎
│   └── reverseStorage.ts  # 反转历史本地存储
└── store/                 # Zustand stores
```

## ⚖️ 合规声明

- 所有剧本、画像、案卷均为原创虚构，不影射任何真实案件或个人
- 所有诱导话术仅在「反转挑战」模式下作为对照组出现，默认训练模式仅使用防守视角
- 教练反馈只识别和打断骗局，不提供任何诈骗教学
- 应用不收集任何用户对话内容，所有本地存储仅含答题进度和训练历史，可随时清除

---

> 参赛作品 · 2026 大学生 TREA 创造力大赛
