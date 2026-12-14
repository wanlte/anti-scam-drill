# UI 重设计计划 v2：演练选择页 + 反转挑战页

> 已对齐用户决策：
> - 反转页四大痛点全解决（分层 / 气泡过载 / 历史占位 / 视觉不统一）
> - 视觉风格：**聊天 App 沉浸感**（类微信 / iMessage：全屏对话，配置全部前置到开始前）
> - 演练选择页：**两步流程 + 底部固定栏**

## 一、设计基线（硬约束）

1. **只改 JSX/布局层**：state、handler、引擎（reverse.ts / turn.ts）、数据结构、路由、localStorage key 零改动
2. **不新增依赖**：功能图标统一用 `lucide-react` 线性图标；tier/胜负等状态用色点+文字，去掉 emoji 功能标识（画像头像 emoji 是数据，保留）
3. **沿用现有 token**：rounded-card 12px / control 8px / tag 6px、shadow-soft/float、primary/warning/danger/muted；不新增渐变、发光、超大圆角
4. 聊天沉浸感原则：Play 态屏幕上**常驻元素只有 3 样**——对话顶栏、消息流、底部输入区；其余全部收纳
5. 局部 Edit / 受控组件拆分，每步可独立 build 验证

---

## 二、反转挑战页：聊天 App 化改造（重点）

### 组件拆分（逻辑留在 ReverseClient，子组件全部受控）

| 文件 | 职责 |
|---|---|
| `src/app/reverse/components/ReverseSetup.tsx` | 开始前配置（全部配置在此完成，开始后不可见） |
| `src/app/reverse/components/ChatTopBar.tsx` | 对话态顶栏：联系人式信息 + 图标按钮 |
| `src/app/reverse/components/ChatStatusStrip.tsx` | 顶栏下方极细状态条（警惕值细线 + 轮数） |
| `src/app/reverse/components/TurnBubble.tsx` | 瘦身气泡：默认只有对话，点击展开拆解 |
| `src/app/reverse/components/ReverseHistoryDrawer.tsx` | 历史记录右侧抽屉 |
| `src/app/reverse/components/ReverseOutcomeCard.tsx` | 结局卡（教育内容不折叠） |
| `ReverseClient.tsx`（瘦身） | state + handler 容器，props 下发 |

### Setup 态（配置前置，一屏完成）

```
页头：反转挑战 · 你当诈骗者（标题 + 一行规则，详细规则收进「玩法说明」details）
├── 卡片 1 · 选择诱导剧本
│   ├── 5 个紧凑剧本卡（2 列：emoji+标题+难度点，描述限 1 行）
│   ├── 选中展开：目标 / 让对方做什么；开场白进 details
│   └── 案卷模式（随机/匹配）降为卡片底部两个小 radio
├── 卡片 2 · 选择 AI 普通人（4 个横排紧凑项：头像+名+一句弱点）
└── 底部通栏 CTA：开始挑战
```

### Play 态（全屏聊天，常驻仅 3 元素）

```
┌─────────────────────────────────────┐
│ ChatTopBar（h-14，白底+底部1px分隔线）│
│  ‹重置  👤普通人头像 名字        🕘历史 │
│         12px 灰字状态：警惕中/犹豫中  │
├─────────────────────────────────────┤
│ ChatStatusStrip（h-6 极细一条）       │
│  警惕值 2px 细线进度(色随阈值变)  3/12 │
│  （5 阶段圆点收进历史抽屉，不在主界面）│
├─────────────────────────────────────┤
│                                     │
│          消息流（占满，flex-1 滚动）   │
│  左：普通人气泡（白底+border，圆角）   │
│  右：你的诱导（danger/10 浅红底）      │
│  气泡内：仅对话正文 + tier 小色点      │
│  点击气泡 → 展开拆解：                 │
│    aiSummary/coachNote/signals/stages │
│                                     │
├─────────────────────────────────────┤
│ 输入区（sticky bottom，白底+顶部分隔）│
│ 首轮才显示 4 个示例 chip（之后隐藏）   │
│ [textarea]                    [发送]  │
└─────────────────────────────────────┘
```

关键细节：
- **tier 表达**：气泡左侧 6px 色点（normal 灰 / hesitate 黄 / verify 蓝 / hangup 红）+ 气泡下 11px 灰字标签，替代现在的 emoji+色块
- **阶段进度**：主界面不再放 5 个 chips，统一收进 ChatTopBar 历史抽屉里展示；状态条只保留警惕值细线 + 轮数
- **气泡点击展开**：TurnBubble 内部 `useState` 控制展开，默认收起；展开区用分隔线 + 12px 文字，包含 aiSummary、coachNote、signals、stages 四类信息
- **结局卡**：游戏结束时替换消息流底部位置（不挡输入区），退出点+真实案卷链接默认展开（教育核心），「再来一局」按钮回 Setup
- **历史抽屉**：点顶栏 History 图标，右侧 fixed 抽屉 + 半透明遮罩，复用现有 history 数据与 details 结构；关闭后回到原对话位置
- **案卷横幅**：Play 态不再单独显示，案卷名并入顶栏标题（小字），详情进结局卡/抽屉

### 逻辑零改动清单（明确保护）
`submit` / `submitStatic` / `startChallenge` / `reset` / `selectScenario` / SSE 解析 / `stepReverseSession` 调用 / `saveReverseHistory` 全部保留在 ReverseClient，只把 JSX 拆给子组件，通过 props + 回调连接。

---

## 三、演练选择页（PersonaPicker.tsx）：两步流程 + sticky 底栏

```
标题区（保留，副文案压缩为一行）
├── Step 1 · 对话轮数
│   └── 5 个 segmented 等宽选项横排（主文字+11px 提示，选中 primary/5）
├── Step 2 · 选择诈骗者画像
│   ├── tab 改 segmented control（muted 容器 p-0.5，滑动高亮）
│   └── 2 列画像卡：头像+姓名+年龄·语气一行 / backstory line-clamp-2 / 口头禅限 1 个
├── 自定义表单：保留折叠，样式对齐
└── Sticky 底栏（bottom-0，白底+顶部分隔线+shadow-soft）
    左：选择摘要「标准 5 轮 · 陈老师」/ 未选时灰色提示
    右：主 CTA「开始演练 →」（未选禁用）+ 次链接「随机盲抽」
```

改动点：删除顶部独立随机按钮（迁入底栏）；`start()` 路由逻辑与 URL 参数不变。

---

## 四、验证计划

1. `npx tsc --noEmit` 零错误
2. `npm run test`：70 测试全绿（引擎零改动）
3. `npm run build`：15 路由成功
4. 浏览器走查（localhost:3000 dev 已运行）：
   - `/personas`：两步结构、底栏摘要联动、随机/选中两条路径参数正确
   - `/reverse`：Setup 配置 → 开始 → 全屏聊天 → 气泡点击展开/收起 → 历史抽屉开合 → 结局卡 → 再来一局回 Setup
5. 改动范围：PersonaPicker.tsx（改）、ReverseClient.tsx（JSX 瘦身）、reverse/components/ 下 6 个新文件；**不碰 lib/、store/、data/、api/、globals.css**

## 五、不做的事

- 不改引擎、评分、存储、SSE 协议
- 不新增依赖、路由、全局样式 token
- 不动 /train、/quiz、/cases、/settings 等其他页面
