# 「卷宗」设计系统 · 改造规范

全站 UI 重设计的统一施工标准。首页与 `globals.css` 已完成，作为参考实现。

## 一、设计取向

这个产品不是 SaaS 后台，是一份摊开的诈骗案卷。

**已废弃的旧语言**（改造时必须清除）：
- 信任蓝 `#2456d6` → 已改为墨黑 `#1a1611`
- 圆角 6/8/12px → 已收紧为 2/4/6px
- 卡片柔和投影 `hover:shadow-float` + `hover:-translate-y-0.5` → 卷宗不会飘起来
- 渐变光球、彩色图标底 → 无

**新的语言**：
- 纸是暖的（宣纸 `#faf7f2`），字是墨的（`#1a1611`），线是折痕（`#e5ddd0`）
- 唯一高饱和是**朱砂** `#a8322a`，只给"必须看一眼"的地方
- 标题宋体、正文黑体（`h1/h2/h3` 已在 CSS 里自动套宋体）
- 分层靠 1px 边框与明度差，不靠投影

## 二、可直接使用的 token（已全部编译生效）

### 颜色
| 用途 | 类名 | 说明 |
|---|---|---|
| 页面底 | `bg-background` | 宣纸 |
| 卡片 | `bg-card border border-border` | 白纸 |
| 凹陷区（引用/原文/代码） | `bg-muted` 或 `paper-sunk` | 压进纸里 |
| 正文 | `text-foreground` | 墨 |
| 次要文字 | `text-muted-foreground` | 暖灰 |
| 极淡标注 | `text-neutral-500` / `text-neutral-300` | 元信息、序号 |
| 主按钮 | `bg-primary text-primary-foreground` | 黑底白字 |
| 强调/朱砂 | `text-accent` `border-accent` `bg-accent-soft` | 关键结论、损失、印章 |
| 警示 | `text-warning` `bg-warning-soft` | 赭石，非亮黄 |
| 损失/致命 | `text-danger` `bg-danger-soft` | 朱红 |
| 识破/挽回 | `text-safe` `bg-safe-soft` | 青瓷绿 |

### 排版工具类（`globals.css` 已定义）
- `.type-display` — 展示级标题（宋体 + clamp）
- `.type-title` — 区块标题
- `.type-eyebrow` — 栏目名：极小、`tracking-[0.18em]`、灰
- `.type-lead` — 导语：大一号、行高 1.85
- `.rule-accent` — 朱砂短横线
- `.stamp` — 朱砂方框印章（`已识破`/`已验证` 这类结论）
- `.paper-card` — 白纸卡片，hover 只加深边框
- `.paper-sunk` — 凹陷区
- `.tabular` — 等宽数字（分数/金额/轮次必用）
- `.reveal` — 单次淡入（**不要加 `animation-fill-mode: both`**，会导致后台标签页白屏）

### 圆角与间距
- `rounded-tag`(2px) → 标签、小徽章
- `rounded-control`(4px) → 按钮、输入框
- `rounded-card`(6px) → 卡片、区块
- 间距只用 4 的倍数；区块纵向 `py-16 md:py-20`

## 三、必须遵守的排版规则

1. **容器左边缘统一对齐 `mx-auto max-w-6xl px-4`**，与导航栏左边缘对齐。不要再用 `max-w-2xl/4xl/5xl` 作为最外层。
   - **但正文不要拉满 1152px。** 中文单行超过约 38–42 字，眼睛回扫就会丢行。
     在 `max-w-6xl` 外壳内部，长文本列再套一层 `max-w-[46rem]`（约 736px，
     15px 字号下约 32 汉字/行）。外壳负责对齐，内层负责可读性。
   - 表格、卡片网格这类非连续文本**不套** `max-w-[46rem]`，它们需要宽度。
2. **区块开头用 `.type-eyebrow` + `.type-title` 两行结构**，不要单行大标题。
3. **元信息（来源、轮次、编号）用 `font-mono text-[10.5px]` 或 `text-[11px]`**，像档案标签。
4. **数字用 `.tabular`**。
5. **不要给每个条目都套卡片**。同权重的条目用分隔线网格（容器 `border` + 格子 `border-r border-b`），见首页"十种信号"。
6. **不要用 `hover:-translate-y`、`hover:shadow-float`**。hover 只改 `border-color` 或 `bg`。
7. **中文正文行高 1.75 起**，`leading-relaxed` 不够时用 `leading-[1.8]` / `leading-[1.85]`。
8. **中文标点用「」，不用英文引号**包中文短语。
9. **不要用半透明色做分层**（`bg-accent-soft/70`、`bg-card/95` 这类）。这套语言的
   分层靠实色明度差；半透明压在宣纸底上会在不同屏幕上偏色。需要更弱的底就换一个更浅的
   实色 token，不要叠透明度。唯一的例外是遮罩层（`bg-black/45`）。

## 四、每个页面必须做到的"意图一致"

改造不是换配色，是让每页的信息层级说同一件事：

- **首屏有问题陈述**：一句话说清"这一页解决什么"，不要只放标题
- **数据/结论要有来源标注**
- **空状态、加载态、错误态都要改**（不能只改有数据的路径）
- **交互元素触控区 ≥ 44px 高**（按钮 `h-11` 或 `h-12`）
- **不要在两处用不同写法描述同一件事**

## 五、完成标准

改造后必须：
```bash
npx tsc --noEmit          # 0 错误
npx vitest run            # 全绿（当前 339 个测试）
npx eslint <改的文件>      # 无新增报错
```
并在读一遍自己写的 diff，确认没有残留 `primary/10`、`shadow-float`、`-translate-y-0.5`、
`rounded-lg`、`text-blue-*`、`bg-white`（除手机界面内部）。
