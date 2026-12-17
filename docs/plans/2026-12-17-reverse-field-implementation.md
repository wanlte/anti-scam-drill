# 反转场新增 / 演练场浅色化 / 减法 / #339 排版 / 字体子集化 实施计划

**目标：** 在不改动 21KB 反转演练引擎的前提下，新增浅色长滚动反转场 `/reverse-field`，把首页 hero 以下区块浅色化并重拟文案，删除推荐卡与十信号墙，落地真实 WOFF2 + 中文字体子集化与 #339 文字排版规范，并顺手修掉 about 页唯一的 lint error。

**架构：** 首页 `/` 保留深色 hero + 下方 `.lv` 浅色作用域；新页 `/reverse-field` 为浅色长滚动三段（hero → 话术轮播 → 成绩），滑动条复用 `SlideToAction` 共享组件并 goto `/reverse`（既有引擎不动）。文案与话术卡抽成 `src/data/` 下的纯数据模块，便于单测；成绩通过纯函数 `summarizeLatestReverse()` 读 `loadReverseHistory()`，空态给引导卡。顶部栏共用但通过 `data-header-theme` 属性 scoped 换肤；字体经 `scripts/subset-fonts.mjs` 生成带 hash 的 WOFF2 与 `fonts.generated.css`，globals.css 引入。

**技术栈：** Next.js 16.5 App Router / React 19.3 / TypeScript 5 strict / Tailwind CSS 4.3 / Vitest 5（environment: node）/ ESLint 10（next core-web-vitals + typescript）/ pyftsubset（fonttools + brotli）。

**实施 worktree：** `F:/work/2026大学生trea创造力大赛-worktrees/reversefield`，分支 `feat/reverse-field`，基线 `c53a2f32`。本文所有相对路径均以此 worktree 为根。

**设计依据：** `C:\Users\wanlite\.workbuddy\plans\cosmic-cascade-tesla-O2--_1bD.md`（D1–D12 已锁定，不可更改）。

---

## 0. 全局约定（执行前必读）

### 0.1 分组与依赖（★ 决定执行顺序）

```
G0a 字体脚本+下载源字体 ─┐
                        ├─→ G0b 最终子集化+@font-face 接线 ─→ G5
G1 减法 ─→ G2 浅色+文案+header ─→ G3 反转场 ─┘
G4 about lint 修（任意时刻并行，独立文件）
```

- **G1 → G2 必须串行**：两者都改 `src/app/page.tsx`。G1 先删干净，G2 再包浅色作用域与换文案。
- **G2 → G3 必须串行**：`AppHeader.tsx` 的所有改动（含「反转场」入口）**统一在 G2-T4 一次做完**；G3 **禁止修改 `AppHeader.tsx`**，只消费 G2 已加入口的导航。
- **G0a 可与 G1/G2/G3 并行**（只新建 `scripts/`、`design/fonts-src/`）。
- **★ G0b（真正生成子集字体）必须在 G2/G3 的中文文案全部落盘之后执行**：`scripts/subset-fonts.mjs` 从源码提取汉字，若在文案写入前跑，新文案里的字会成为豆腐块。这是最容易踩的隐含前提。
- **G4 可与任何组并行**（只改 `src/app/about/page.tsx`）。
- **G5 最后**。

### 0.2 每任务通用操作

- worktree 根目录执行所有命令（下文命令默认已 `cd` 到该目录）。
- 提交信息统一格式：`feat(reverse-field): <任务摘要>` / `chore(fonts): ...` / `fix(lint): ...`。
- 每次提交前运行 `npx tsc --noEmit`（基线：0 错误）。

### 0.3 TDD 适用与豁免（明确写出理由）

| 类别 | 是否 TDD | 理由 |
|---|---|---|
| 减法（删文件/删锚点） | **是**：先写 fs 断言测试，看 RED 再删 | 可直接自动验证「删干净、无死链」 |
| 文案常量 | **是**：先写精确字符串断言，RED → 建数据文件 | 文案是数据，可测；防止漏改/错字 |
| 话术卡数据 | **是**：数量/字段/信号引用完整性 | 纯数据，强校验 |
| 成绩读取与空态（纯函数） | **是**：空/胜/负/continuing/读盘失败 | 逻辑核心，必须 RED→GREEN |
| observer hook | **豁免** | vitest 配置为 `environment: 'node'`（无 jsdom），DOM observer 无法在现有测试环境跑；改以浏览器视觉清单 G5-V3 验证。 |
| 纯样式 / JSX 文案替换 / CSS 变量 | **豁免** | 无可断言的程序行为；以 `tsc` + 对比度纯函数测试 + 浏览器清单验证。 |
| 字体下载/子集化 | **部分**：脚本输出用文件存在性 + 体积断言测试 | 网络资源不可单测，产物可测。 |

### 0.4 术语

- `.hd` = 现有浅色 `--ux-*` 变量作用域（`home-interactive.css:6-32`）。
- `.lv` = **本计划新增**的浅色 token 覆盖层（覆盖 `--night-*`/`--moon-*`/`--gold` 等），使现有 `NightCard`/`Disclosure` 无需改动即变浅色。
- `SlideToAction` = **本计划新增**的共享滑动条，`SlideToDefense` 与 `SlideToAttack` 均为其薄包装。

---

## 1. 文案对照表（D4，逐处「原文 → 新文」，实现必须逐字照抄新文）

### 1.1 演练场首页（`src/app/page.tsx`）

| 位置 | 原文 | 新文 |
|---|---|---|
| hero eyebrow（L53） | `反诈演练场 · 防守侧` | `防守侧 · 练那一秒` |
| hero 大标题（L54-58） | `那一秒，<br/>手比脑子快。` | `他越急，<br/>你越慢。` |
| hero 副标题（L59-61） | `你站在被骗者这一侧。骗子施压的那一刻，练的是做对那一个动作。` | `你站在被骗者这侧。他一催，你先停；他一吓，你先核实。` |
| #cases eyebrow（L70） | `案例库 · 信息库` | `案卷 · 看手法` |
| #cases 标题（L71） | `真实通报，认得清手法` | `看通报，认得出套路` |
| #tips eyebrow（L81） | `防诈技巧 · 十格信号` | `十格信号 · 先认再说` |
| #tips 标题（L82） | `把正确动作，提前存进手边` | `认得出，才接得住` |
| #about eyebrow（L101 `NightCard eyebrow`） | `关于` | `关于这场演练` |
| 滑动条 note（`SlideToDefense.tsx:230`） | `滑动或按 Enter 进入 · 你站在被骗者这一侧` | 保持原文（已符合要求） |

> #cases/#tips 的说明段落（L72-74、L83-85）与 Disclosure 三条内容保持不变——D4 只授权重拟「开头词」。

### 1.2 反转场新页（新增，原文列标为「—」）

| 位置 | 原文 | 新文 |
|---|---|---|
| hero eyebrow | — | `反转场 · 攻方视角` |
| hero 大标题 | — | `轮到你当骗子。` |
| hero 副标题 | — | `把骗子的台词拆开看：他怎么开口、为什么你会信、又该在哪一句掐断。` |
| 滑动条 hint | — | `滑动，进入反转演练` |
| 滑动条 done | — | `已就位，去当骗子 →` |
| 滑动条 note | — | `滑动或按 Enter 进入 · 你站在骗子这一侧` |
| 话术 eyebrow | — | `骗子话术 · 八张卡` |
| 话术标题 | — | `看他把话说圆，再看它怎么破` |
| 话术说明 | — | `每张卡是一句很像真的开场白，以及它为什么有效、你该在哪一步掐断。` |
| 成绩 eyebrow | — | `反转战绩 · 最近一局` |
| 成绩标题 | — | `你留下的那一局` |
| 成绩空态标题 | — | `还没有一局反转战绩` |
| 成绩空态说明 | — | `先去当一次骗子，回来看看你留下了什么。` |
| 成绩空态按钮 | — | `去演练一局 →` |

所有文案集中放 `src/data/marketingCopy.ts`，页面组件只引用常量，不内联字符串。

---

## 2. 任务清单

### G0a：字体脚本与源字体准备（可与 G1/G2/G3 并行）

#### Task G0a-1：字体提取/子集化脚本

**涉及文件：**
- 新建：`scripts/subset-fonts.mjs`
- 新建：`design/fonts-src/README.md`（仅记录源字体下载来源与许可，非业务文档）
- 测试：`src/data/fontArtifacts.test.ts`（放 src 下才会被 vitest 的 include 命中）

**Step 1：写失败测试**
新建 `src/data/fontArtifacts.test.ts`：
```js
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

describe('subset-fonts 产物约定', () => {
  it('提取脚本存在', () => {
    expect(existsSync(path.join(ROOT, 'scripts/subset-fonts.mjs'))).toBe(true);
  });
  it('生成的 @font-face 文件存在且声明三款字体', () => {
    const p = path.join(ROOT, 'src/app/fonts.generated.css');
    expect(existsSync(p)).toBe(true);
    const css = readFileSync(p, 'utf8');
    expect(css).toContain("font-family: 'XuanYi Inter'");
    expect(css).toContain("font-family: 'XuanYi Noto Sans SC'");
    expect(css).toContain("font-family: 'XuanYi Smiley Sans'");
    expect(css).toContain('font-display: swap');
    expect(css).toMatch(/woff2/);
  });
});
```
> 注：vitest 的 `include` 只覆盖 `src/**/*.test.ts(x)`，所以测试文件必须在 `src/` 下，不能放 `scripts/`。

**Step 2：运行确认失败**
运行：`npx vitest run src/data/fontArtifacts.test.ts`
预期：FAIL，`expected false to be true`（脚本不存在）+ `ENOENT ... fonts.generated.css`。

**Step 3：写最小实现**
新建 `scripts/subset-fonts.mjs`（完整代码）：
```js
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'design', 'fonts-src');
const OUT_DIR = path.join(ROOT, 'public', 'fonts');
const CHARS_FILE = path.join(SRC_DIR, 'chars.txt');
const GENERATED_CSS = path.join(ROOT, 'src', 'app', 'fonts.generated.css');

// 1) 从源码抽取汉字（含 design 里的展示稿，保证 about 页大字也被覆盖）
const SCAN_ROOTS = [path.join(ROOT, 'src'), path.join(ROOT, 'design')];
const files = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else if (/\.(ts|tsx|md|html)$/.test(entry.name)) files.push(p);
  }
}
for (const r of SCAN_ROOTS) if (existsSync(r)) walk(r);

const set = new Set();
for (const f of files) {
  for (const ch of readFileSync(f, 'utf8')) {
    const cp = ch.codePointAt(0);
    if (cp >= 0x4e00 && cp <= 0x9fff) set.add(ch);
  }
}
// 必补：中文标点、引号、全角空格、数字、拉丁字母、常用符号
const EXTRA = [
  '，。！？、；：',
  '\u201c\u201d\u2018\u2019',
  '（）《》〈〉【】…—·',
  '\u3000',
  '0123456789',
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
  '%+-/.,:;!?()[]{}<>@#$&=~*"\'',
].join('');
for (const ch of EXTRA) set.add(ch);
mkdirSync(SRC_DIR, { recursive: true });
writeFileSync(CHARS_FILE, [...set].join(''), 'utf8');
console.log(`[chars] ${set.size} chars -> design/fonts-src/chars.txt`);

// 2) 逐款字体产出；中文两款做子集，Inter 只做哈希改名与许可保留
const specs = [
  { key: 'inter-latin', source: 'InterVariable.woff2', subset: false, family: 'XuanYi Inter', weight: '100 900', display: 'swap' },
  { key: 'noto-sans-sc-subset', source: 'NotoSansCJK-VF.otf', subset: true, family: 'XuanYi Noto Sans SC', weight: '100 900', display: 'swap' },
  { key: 'smiley-sans-subset', source: 'SmileySans-Oblique.otf', subset: true, family: 'XuanYi Smiley Sans', weight: '400', display: 'optional' },
];

mkdirSync(OUT_DIR, { recursive: true });
const faces = [];
for (const spec of specs) {
  const srcPath = path.join(SRC_DIR, spec.source);
  if (!existsSync(srcPath)) {
    console.warn(`[skip] 缺少源字体 ${spec.source}，跳过；该字体将回退系统栈`);
    continue;
  }
  const raw = readFileSync(srcPath);
  const hash = createHash('sha256').update(raw).update([...set].join(''), 'utf8').digest('hex').slice(0, 8);
  const outName = `${spec.key}.${hash}.woff2`;
  const outPath = path.join(OUT_DIR, outName);
  if (spec.subset) {
    execFileSync('pyftsubset', [
      srcPath,
      `--text-file=${CHARS_FILE}`,
      '--flavor=woff2',
      "--layout-features='*'",
      "--name-IDs='*'",
      "--name-languages='*'",
      `--output-file=${outPath}`,
    ], { stdio: 'inherit' });
  } else {
    writeFileSync(outPath, raw);
  }
  faces.push(`@font-face {
  font-family: '${spec.family}';
  src: url('/fonts/${outName}') format('woff2');
  font-weight: ${spec.weight};
  font-style: normal;
  font-display: ${spec.display};
}`);
  console.log(`[ok] ${outName} ${Math.round(readFileSync(outPath).length / 1024)}KB`);
}

writeFileSync(GENERATED_CSS, faces.join('\n\n') + '\n', 'utf8');
console.log(`[ok] ${GENERATED_CSS}`);
```
新建 `design/fonts-src/README.md`：
```md
# 字体源（临时目录，产物入库到 public/fonts/）

- InterVariable.woff2 — rsms/inter releases，SIL OFL 1.1，许可随包
- NotoSansCJK-VF.otf — notofonts/noto-cjk releases，SIL OFL 1.1
- SmileySans-Oblique.otf — atelier-anchor/smiley-sans releases，SIL OFL 1.1

运行 `npm run fonts:subset`（等价于 `node scripts/subset-fonts.mjs`）生成产物。
MiSans 因子集化授权灰区不入库（设计文档 §6.6）。
```

**Step 4：运行确认通过（本任务只验脚本语法；`fontArtifacts.test.ts` 会保持 RED，直到 G0b-1 生成产物才转绿，这是刻意的分阶段 TDD）**
运行：`node --check scripts/subset-fonts.mjs`
预期：静默通过（exit 0）。
> 不要在此步运行 `npx vitest run src/data/fontArtifacts.test.ts`——此时 `fonts.generated.css` 尚未生成，它必然 FAIL；该测试的唯一转绿点在 G0b-1 Step 3。

**Step 5：提交**
```bash
git add scripts/subset-fonts.mjs design/fonts-src/README.md src/data/fontArtifacts.test.ts
git commit -m "chore(fonts): add pyftsubset build script and artifact test"
```

---

#### Task G0a-2：下载源字体与安装子集化工具

**涉及文件：**
- 新建（不入库，已 gitignore）：`design/fonts-src/InterVariable.woff2`、`design/fonts-src/NotoSansCJK-VF.otf`、`design/fonts-src/SmileySans-Oblique.otf`
- 修改：`package.json`（加 `fonts:subset` script）

**Step 1：准备命令（手动步骤，无测试）**
```bash
python -m pip install fonttools brotli
mkdir -p design/fonts-src

# Inter 可变字体（若 release 包名不同，打开 https://github.com/rsms/inter/releases 取同名 woff2）
curl -fL "https://github.com/rsms/inter/releases/download/v4.0.1/InterVariable.woff2" -o design/fonts-src/InterVariable.woff2

# Noto Sans CJK SC 可变 OTF（若 404，打开 https://github.com/notofonts/noto-cjk/releases 取最新 NotoSansCJKsc 包并解压出 -VF.otf）
curl -fL "https://github.com/notofonts/noto-cjk/releases/download/Sans2.004/NotoSansCJK-VF.otf" -o design/fonts-src/NotoSansCJK-VF.otf

# 得意黑（若文件名不同，打开 https://github.com/atelier-anchor/smiley-sans/releases 取 Oblique 版）
curl -fL "https://github.com/atelier-anchor/smiley-sans/releases/download/v2.0.1/SmileySans-Oblique.otf" -o design/fonts-src/SmileySans-Oblique.otf
```

**Step 2：验证**
运行：`pyftsubset --version && ls -lh design/fonts-src/`
预期：打印 `pyftsubset ... (fonttools x.y.z)`；三个文件均存在且 > 100KB。
> 任一 URL 404：见 §4 风险 R1，直接用浏览器打开 releases 页取最新同名资产，文件名与脚本 `specs[].source` 保持一致即可；缺哪个字体脚本会跳过并告警，不阻塞构建。

**Step 3：修改 package.json scripts**
在 `"scripts"` 中新增一行：
```json
    "fonts:subset": "node scripts/subset-fonts.mjs",
```

**Step 4：验证**
运行：`npm run` （列出 scripts）
预期：输出中包含 `fonts:subset`。

**Step 5：提交**
```bash
git add package.json
git commit -m "chore(fonts): add fonts:subset npm script"
```
> 源字体文件临时放 `design/fonts-src/`，由 `.gitignore` 排除；只入库 `public/fonts/*` 产物与许可文本。

---

### G1：减法（删推荐卡、信号墙、死锚点）

#### Task G1-1：先写「删干净」失败测试

**涉及文件：**
- 新建测试：`src/app/home-cleanup.test.ts`

**Step 1：写失败测试**
```ts
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('..', import.meta.url)); // = <root>/src

function allSourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) allSourceFiles(p, out);
    else if (/\.(ts|tsx)$/.test(name)) out.push(p);
  }
  return out;
}

describe('首页减法：推荐卡与十信号墙已移除', () => {
  it('两个组件文件不存在', () => {
    expect(existsSync(path.join(SRC, 'components/home/SignalWall.tsx'))).toBe(false);
    expect(existsSync(path.join(SRC, 'components/home/HomeRecommendation.tsx'))).toBe(false);
  });

  it('全站源码无 /#wall 或 href="#wall" 死锚点', () => {
    const offenders = allSourceFiles(SRC).filter((f) => {
      const text = readFileSync(f, 'utf8');
      return text.includes('/#wall') || text.includes('href="#wall"');
    });
    expect(offenders).toEqual([]);
  });

  it('首页不再引用被删符号', () => {
    const home = readFileSync(path.join(SRC, 'app/page.tsx'), 'utf8');
    for (const sym of ['SignalWall', 'HomeRecommendation', 'recBySignal', 'dominantSignal', 'WallGroup', 'SCENARIOS', 'SIGNALS']) {
      expect(home).not.toContain(sym);
    }
  });

  it('首页不再有 id="wall" 区块', () => {
    expect(readFileSync(path.join(SRC, 'app/page.tsx'), 'utf8')).not.toContain('id="wall"');
  });
});
```

**Step 2：运行确认失败**
运行：`npx vitest run src/app/home-cleanup.test.ts`
预期：FAIL，共 4 处：
- `expected true to be false`（两组件仍在）
- `offenders` 实际为 `['src/app/cases/CasesGallery.tsx','src/app/quiz/QuizClient.tsx','src/app/safecall/SafecallClient.tsx','src/app/scorecard/ScorecardClient.tsx','src/app/page.tsx']`
- `expected ... to contain 'SignalWall'` 等符号断言失败
- `id="wall"` 断言失败

**Step 3：执行删除（实现）**

3a. 删除两个组件文件：
```bash
git rm src/components/home/HomeRecommendation.tsx src/components/home/SignalWall.tsx
```

3b. 修改 `src/app/page.tsx`：
- 删除 L3–L7 五行 import（`SCENARIOS`、`SIGNALS`、`dominantSignal`、`HomeRecommendation`、`SignalWall`）。
- 删除 L13 `import type { SignalId } ...`。
- 删除 L18–L38 整段 `groups` 与 `recBySignal` 计算。
- 删除 L67 `<HomeRecommendation recBySignal={recBySignal} />` 一行。
- 删除 L89–L98 整个 `<section id="wall">…</section>` 区块。
- 保留：`Link`、`Image`、`Disclosure`、`NightCard`、`SlideToDefense`、`CaseCarousel`、`TipsSearch` 的 import，以及 `home-interactive.css`。
- 注意：`dominantSignal` 在 `src/components/ChatStream.tsx:33,68` 仍被使用，**不要删** `src/lib/scenarioSignals.ts`。

3c. 修复 5 处死锚点：`href="/#wall"` → `href="/train"`，并按语境改文案（不要留下"十信号墙"字样）：

| 文件:行 | 新 href | 新文案 |
|---|---|---|
| `src/app/cases/CasesGallery.tsx:159-160` | `/train` | `回演练场开练` |
| `src/app/quiz/QuizClient.tsx:49-50` | `/train` | `打这一剂`（保持） |
| `src/app/quiz/QuizClient.tsx:132-133` | `/train` | `直接开练`（保持） |
| `src/app/safecall/SafecallClient.tsx:148-149` | `/train` | `去演练场开练` |
| `src/app/scorecard/ScorecardClient.tsx:749-750` | `/train` | `去演练场开练` |

> 这些入口指向 `/train`（防守演练），**不得指向 `/reverse`**——D12 要求反转演练入口收敛到新反转场的滑动条。

**Step 4：运行确认通过**
```bash
npx vitest run src/app/home-cleanup.test.ts && npx tsc --noEmit
```
预期：测试 4/4 PASS；tsc 0 错误。

**Step 5：提交**
```bash
git add -A src/app/page.tsx src/app/cases/CasesGallery.tsx src/app/quiz/QuizClient.tsx src/app/safecall/SafecallClient.tsx src/app/scorecard/ScorecardClient.tsx
git commit -m "feat(reverse-field): remove recommendation card and signal wall with dead anchors"
```
（`git rm` 的删除已暂存，一并进入本次提交。）

---

### G2：首页浅色化 + 文案重拟 + 顶部栏 scoped 浅色

#### Task G2-1：先写文案失败测试

**涉及文件：**
- 新建测试：`src/data/marketingCopy.test.ts`

**Step 1：写失败测试**
```ts
import { describe, it, expect } from 'vitest';
import { HOME_COPY, REVERSE_FIELD_COPY } from '@/data/marketingCopy';

describe('marketing copy（D4 逐字锁定）', () => {
  it('首页 hero 三句', () => {
    expect(HOME_COPY.heroEyebrow).toBe('防守侧 · 练那一秒');
    expect(HOME_COPY.heroTitle).toBe('他越急，你越慢。');
    expect(HOME_COPY.heroLead).toBe('你站在被骗者这侧。他一催，你先停；他一吓，你先核实。');
  });
  it('首页模块开头词', () => {
    expect(HOME_COPY.casesEyebrow).toBe('案卷 · 看手法');
    expect(HOME_COPY.casesTitle).toBe('看通报，认得出套路');
    expect(HOME_COPY.tipsEyebrow).toBe('十格信号 · 先认再说');
    expect(HOME_COPY.tipsTitle).toBe('认得出，才接得住');
    expect(HOME_COPY.aboutEyebrow).toBe('关于这场演练');
  });
  it('反转场全部文案', () => {
    expect(REVERSE_FIELD_COPY.heroEyebrow).toBe('反转场 · 攻方视角');
    expect(REVERSE_FIELD_COPY.heroTitle).toBe('轮到你当骗子。');
    expect(REVERSE_FIELD_COPY.heroLead).toBe('把骗子的台词拆开看：他怎么开口、为什么你会信、又该在哪一句掐断。');
    expect(REVERSE_FIELD_COPY.slideHint).toBe('滑动，进入反转演练');
    expect(REVERSE_FIELD_COPY.slideDone).toBe('已就位，去当骗子 →');
    expect(REVERSE_FIELD_COPY.slideNote).toBe('滑动或按 Enter 进入 · 你站在骗子这一侧');
    expect(REVERSE_FIELD_COPY.tacticsEyebrow).toBe('骗子话术 · 八张卡');
    expect(REVERSE_FIELD_COPY.tacticsTitle).toBe('看他把话说圆，再看它怎么破');
    expect(REVERSE_FIELD_COPY.tacticsLead).toBe('每张卡是一句很像真的开场白，以及它为什么有效、你该在哪一步掐断。');
    expect(REVERSE_FIELD_COPY.scoreEyebrow).toBe('反转战绩 · 最近一局');
    expect(REVERSE_FIELD_COPY.scoreTitle).toBe('你留下的那一局');
    expect(REVERSE_FIELD_COPY.emptyTitle).toBe('还没有一局反转战绩');
    expect(REVERSE_FIELD_COPY.emptyLead).toBe('先去当一次骗子，回来看看你留下了什么。');
    expect(REVERSE_FIELD_COPY.emptyCta).toBe('去演练一局 →');
  });
  it('中文文案不加负字距（由 CSS 保证，这里守数据里不含英文骨架）', () => {
    expect(HOME_COPY.heroTitle).not.toMatch(/[A-Za-z]/);
    expect(REVERSE_FIELD_COPY.heroTitle).not.toMatch(/[A-Za-z]/);
  });
});
```

**Step 2：运行确认失败**
运行：`npx vitest run src/data/marketingCopy.test.ts`
预期：FAIL，`Cannot find module '@/data/marketingCopy'`。

**Step 3：写最小实现**
新建 `src/data/marketingCopy.ts`：
```ts
// D4 锁定的全部页面文案。页面组件只引用这里，不在 JSX 内联字符串。
export const HOME_COPY = {
  heroEyebrow: '防守侧 · 练那一秒',
  heroTitle: '他越急，你越慢。',
  heroLead: '你站在被骗者这侧。他一催，你先停；他一吓，你先核实。',
  casesEyebrow: '案卷 · 看手法',
  casesTitle: '看通报，认得出套路',
  tipsEyebrow: '十格信号 · 先认再说',
  tipsTitle: '认得出，才接得住',
  aboutEyebrow: '关于这场演练',
} as const;

export const REVERSE_FIELD_COPY = {
  heroEyebrow: '反转场 · 攻方视角',
  heroTitle: '轮到你当骗子。',
  heroLead: '把骗子的台词拆开看：他怎么开口、为什么你会信、又该在哪一句掐断。',
  slideHint: '滑动，进入反转演练',
  slideDone: '已就位，去当骗子 →',
  slideNote: '滑动或按 Enter 进入 · 你站在骗子这一侧',
  tacticsEyebrow: '骗子话术 · 八张卡',
  tacticsTitle: '看他把话说圆，再看它怎么破',
  tacticsLead: '每张卡是一句很像真的开场白，以及它为什么有效、你该在哪一步掐断。',
  scoreEyebrow: '反转战绩 · 最近一局',
  scoreTitle: '你留下的那一局',
  emptyTitle: '还没有一局反转战绩',
  emptyLead: '先去当一次骗子，回来看看你留下了什么。',
  emptyCta: '去演练一局 →',
} as const;
```

**Step 4：运行确认通过**
```bash
npx vitest run src/data/marketingCopy.test.ts
```
预期：PASS 4/4。

**Step 5：提交**
```bash
git add src/data/marketingCopy.ts src/data/marketingCopy.test.ts
git commit -m "feat(reverse-field): add locked marketing copy data with test"
```

---

#### Task G2-2：把文案接入首页 + 给 hero 加 id

**涉及文件：**
- 修改：`src/app/page.tsx:1-14`（import）、`:42`（section）、`:53-61`（hero）、`:70-71`、`:81-82`、`:101`

**Step 1：（TDD 豁免）** 纯 JSX 文案替换，由 Task G2-1 的数据测试 + tsc 验证。

**Step 2：改动内容**
- 在 import 区（L14 附近）新增：
```ts
import { HOME_COPY } from '@/data/marketingCopy';
```
- L42 `<section className="relative overflow-hidden border-b border-[var(--night-line)]">` → 增加 `id="home-hero"`：
```tsx
<section id="home-hero" className="relative overflow-hidden border-b border-[var(--night-line)]">
```
- L53 `{/* eyebrow */}` 行替换为：
```tsx
<p className="type-eyebrow">{HOME_COPY.heroEyebrow}</p>
```
- L54-58 大标题替换为（数据驱动；`max-w-[16ch]` 让 9 字标题自然折成「他越急，」/「你越慢。」两行，无需在常量里塞换行，测试断言与常量值保持一致）：
```tsx
<h1 className="type-display mt-4 max-w-[16ch] text-[var(--moon)]">{HOME_COPY.heroTitle}</h1>
```
- L59-61 副标题替换为：
```tsx
<p className="type-lead mt-5 max-w-[40ch]">{HOME_COPY.heroLead}</p>
```
- L70 → `<p className="type-eyebrow">{HOME_COPY.casesEyebrow}</p>`
- L71 → `<h2 className="type-h2 mt-2 text-[var(--moon)]">{HOME_COPY.casesTitle}</h2>`
- L81 → `<p className="type-eyebrow">{HOME_COPY.tipsEyebrow}</p>`
- L82 → `<h2 className="type-h2 mt-2 text-[var(--moon)]">{HOME_COPY.tipsTitle}</h2>`
- L101 → `<NightCard eyebrow={HOME_COPY.aboutEyebrow}>`

**Step 3：验证**
```bash
npx tsc --noEmit && npx vitest run src/data/marketingCopy.test.ts
```
预期：tsc 0 错误；测试 PASS。

**Step 4：提交**
```bash
git add src/app/page.tsx
git commit -m "feat(reverse-field): wire homepage copy from data module and tag hero"
```

---

#### Task G2-3：写浅色 token 覆盖层 `.lv` 与对比度测试

**涉及文件：**
- 修改：`src/app/globals.css`（在 `:root` 之后、`@theme inline` 之前插入）
- 新建测试：`src/lib/typography/contrast.test.ts`

**Step 1：写失败的对比度测试**
```ts
import { describe, it, expect } from 'vitest';

function lum(hex: string): number {
  const h = hex.replace('#', '');
  const rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
export function contrast(a: string, b: string): number {
  const l1 = lum(a), l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

describe('#339 浅色次要文字对比度 ≥4.5:1', () => {
  it('正文墨色对页面底', () => expect(contrast('#16151B', '#F4F2EE')).toBeGreaterThanOrEqual(4.5));
  it('次级文字对白卡', () => expect(contrast('#57535F', '#FFFFFF')).toBeGreaterThanOrEqual(4.5));
  it('元信息文字对页面底', () => expect(contrast('#6B6773', '#F4F2EE')).toBeGreaterThanOrEqual(4.5));
  it('浅色链接金对页面底', () => expect(contrast('#8A6314', '#F4F2EE')).toBeGreaterThanOrEqual(4.5));
  it('浅色危险色对页面底', () => expect(contrast('#C4263F', '#F4F2EE')).toBeGreaterThanOrEqual(4.5));
});
```

**Step 2：运行确认失败**
运行：`npx vitest run src/lib/typography/contrast.test.ts`
预期：FAIL（文件不存在 → `No test files found`）。

**Step 3：写实现（CSS）**
在 `src/app/globals.css` 的 `:root { … }` 结束后、`@theme inline` 之前插入：
```css
/* #339 浅色作用域：覆盖玄弈暗夜 token，使 NightCard/Disclosure 等既有组件自动转浅色。
   只作用于 .lv 容器与 scoped 浅色 header，不污染其他路由。 */
.lv,
header[data-header-theme='light'] {
  --night-0: #F4F2EE;          /* 页面底 */
  --night-1: #FFFFFF;          /* 卡片底 */
  --night-2: #F5F3EF;          /* 抬升层 */
  --night-line: rgba(22, 21, 27, .14);
  --moon: #16151B;             /* 主文字：字重 600–800 + 高明度 */
  --moon-dim: #57535F;         /* 次文字：对比度 ≥4.5:1 */
  --moon-faint: #6B6773;       /* 元信息：对比度 ≥4.85:1 */
  --gold: #8A6314;             /* 浅底上的链接色（CTA 在浅色区用 --ux-accent） */
  --gold-soft: #FBF3DE;
  --danger: #C4263F;
  --danger-soft: #FDECEF;
  --safe: #0E7A5F;
  --safe-soft: #E7F6F0;
}
.lv {
  color-scheme: light;
  background: var(--night-0);
  /* 中文标题不加负字距：覆盖 globals.css h1/h2/h3 与 .type-* 的 -0.01em 起 */
  letter-spacing: normal;
}
.lv :is(h1, h2, h3),
.lv :where(.type-display, .type-h1, .type-h2) {
  letter-spacing: normal;
}
/* 仅拉丁文标题允许负字距；中文节点不要挂这个类 */
.lv .lv-latin {
  letter-spacing: -0.015em;
}
/* #339：数字用等宽数字；层级用字重+明度双通道；长文本单行省略；图标文字基线对齐 */
.lv .lv-num { font-variant-numeric: tabular-nums; font-feature-settings: 'tnum' 1; }
.lv .lv-ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lv .lv-row { display: flex; align-items: baseline; gap: 8px; }
```

**Step 4：运行确认通过**
```bash
npx vitest run src/lib/typography/contrast.test.ts
```
预期：PASS 5/5（逐项对比度约 14.6 / 7.4 / 4.85 / 4.80 / 5.2）。

**Step 5：提交**
```bash
git add src/app/globals.css src/lib/typography/contrast.test.ts
git commit -m "feat(reverse-field): add scoped light token layer with contrast assertions"
```

---

#### Task G2-4：把首页 hero 以下包成 `.lv .hd` 浅色带 + AppHeader 入口与 scoped 换肤 + observer hook

**涉及文件：**
- 修改：`src/app/page.tsx:66`（内容容器）、`:41`（根节点 className 去掉 `hd`）
- 新建：`src/lib/hooks/useHeroVisibility.ts`
- 修改：`src/components/AppHeader.tsx:5,12-24,26-32`
- 修改：`src/app/layout.tsx`（无需改动——header 已在其中，CSS 通过属性选择器生效）

**Step 1：（TDD 豁免）** observer hook 因 vitest 为 node 环境无法测 DOM，改由 G5-V3 浏览器清单验收；AppHeader 为 JSX 换肤。

**Step 2a：首页浅色带**
`src/app/page.tsx`：
- L41 `<div className="pb-8 hd">` → `<div className="pb-8">`（把 `.hd` 下移到浅色带，hero 不再继承浅色变量）。
- L66 `<div className="mx-auto max-w-5xl px-5">` → `<div className="hd lv"><div className="mx-auto max-w-5xl px-5">`，并在 `</section>`（原 L153 之后、根 div 闭合前）补一个 `</div>`。即：
```tsx
      <div className="hd lv">
        <div className="mx-auto max-w-5xl px-5">
          {/* 原 #cases / #tips / #about 三节原样保留，只由 G2-2 换过文案 */}
        </div>
      </div>
```
> 这样 hero（L42-64）仍在 `.hd` 外，保持深色；`#cases/#tips/#about` 在 `.lv` 内，`NightCard`/`Disclosure` 的 `--moon`/`--night-*` 变量被自动覆盖为浅色值，无需改组件。

**Step 2b：observer hook**
新建 `src/lib/hooks/useHeroVisibility.ts`：
```ts
'use client';

import { useEffect, useState } from 'react';

/** 观察首页 hero 是否仍在视口；滚出 hero 后返回 false，供 AppHeader 切浅色。
 *  DOM observer 在 node 环境的 vitest 中不可测，验收走浏览器视觉清单。 */
export function useHeroVisibility(heroId: string): boolean {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const hero = document.getElementById(heroId);
    if (!hero || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: '-72px 0px 0px 0px', threshold: 0 },
    );
    io.observe(hero);
    return () => io.disconnect();
  }, [heroId]);

  return visible;
}
```
> `setVisible` 发生在 observer 回调里（非 effect 同步调用），不会触发 `react-hooks/set-state-in-effect` 规则。

**Step 2c：AppHeader 改动**
`src/components/AppHeader.tsx`：
- L5 import 增加 `Swords`，并引入 hook：
```ts
import { Home, Keyboard, Milestone, Settings, ShieldAlert, Swords } from 'lucide-react';
import { useHeroVisibility } from '@/lib/hooks/useHeroVisibility';
```
- L12-17 NAV，在「演练场」后插入「反转场」：
```ts
const NAV = [
  { href: '/about', label: '介绍' },
  { href: '/', label: '演练场' },
  { href: '/reverse-field', label: '反转场' },
  { href: '/quiz', label: '测试卷' },
  { href: '/scorecard', label: '复盘' },
];
```
- L19-24 MOBILE_TABS，同步插入（放在「演练场」后，仍 5 项，`min-[360px]` 以下图标隐藏 + `truncate` 可容纳）：
```ts
const MOBILE_TABS = [
  { href: '/', label: '演练场', icon: Home },
  { href: '/reverse-field', label: '反转场', icon: Swords },
  { href: '/quiz', label: '测试卷', icon: Keyboard },
  { href: '/scorecard', label: '复盘', icon: Milestone },
  { href: '/safecall', label: '求助', icon: ShieldAlert, danger: true },
];
```
- L26-32 组件开头增加：
```ts
export function AppHeader() {
  const pathname = usePathname();
  const heroVisible = useHeroVisibility('home-hero');
  const lightHeader =
    pathname === '/reverse-field' || (pathname === '/' && !heroVisible);
```
（原 L27 `const pathname = usePathname();` 删除，避免重复声明。）
- L32 `<header className="sticky ...">` → 增加属性：
```tsx
<header
  data-header-theme={lightHeader ? 'light' : 'dark'}
  className="sticky top-0 z-20 border-b border-border bg-background/95"
>
```
> CSS 已由 G2-3 的 `.lv, header[data-header-theme='light']` 覆盖 `--night-0` 等 token，`bg-background/95` 会自动变浅；其他路由 `data-header-theme="dark"` 不受影响，无需改任何 class。

**Step 3：验证**
```bash
npx tsc --noEmit && npx eslint src/components/AppHeader.tsx src/lib/hooks/useHeroVisibility.ts src/app/page.tsx
```
预期：tsc 0 错误；eslint 对这三个文件 0 error 0 warning。

**Step 4：提交**
```bash
git add src/app/page.tsx src/components/AppHeader.tsx src/lib/hooks/useHeroVisibility.ts
git commit -m "feat(reverse-field): lighten homepage below hero and add scoped header theme"
```

---

#### Task G2-5：把 SlideToDefense 重构为共享 SlideToAction（DRY，供 G3 复用）

**涉及文件：**
- 新建：`src/components/home/SlideToAction.tsx`
- 修改：`src/components/home/SlideToDefense.tsx`（整文件替换为薄包装）

**Step 1：（TDD 豁免）** 纯重构，行为需保持完全一致；以 `tsc` + G5-V2 浏览器验证滑动进入 `/train` 仍正常。

**Step 2：完整实现**

新建 `src/components/home/SlideToAction.tsx`，内容 = 现有 `SlideToDefense.tsx:1-234` 的逐行复制，仅做以下 5 处改动（其余一字不改）：
1. 文件顶部增加导出接口：
```ts
export interface SlideToActionProps {
  target: string;
  hintLabel: string;
  doneLabel: string;
  ariaLabel: string;
  liveLabel: string;
  note: string;
}
```
2. 注释 L10-11 改为：
```ts
/** 滑动解锁条：从左滑到右 → 进入指定路由。
 *  照搬 Lucian #462 的视觉与交互：暖白轨道 + 紫色渐变滑块 + 物理弹簧 + 键盘 + reduced-motion。 */
```
3. 函数签名改为：
```ts
export function SlideToAction({
  target, hintLabel, doneLabel, ariaLabel, liveLabel, note,
}: SlideToActionProps) {
```
4. `finish()` 中两处文案与路由改为参数：
```ts
thumbRef.current?.setAttribute('aria-valuetext', '已完成，正在跳转');
if (liveRef.current) liveRef.current.textContent = `正在进入${liveLabel}`;
...
tNav.current = setTimeout(() => router.push(target), 760);
```
（`useCallback` 依赖数组由 `[paint, router]` 改为 `[paint, router, target, liveLabel]`。）
5. JSX 文案替换：
```tsx
<span className="hd-slide-label hd-slide-label--hint" aria-hidden>{hintLabel}</span>
<span className="hd-slide-label hd-slide-label--ok" aria-hidden>{doneLabel}</span>
...
aria-label={ariaLabel}
...
<p className="hd-slide-note">{note}</p>
```

将 `src/components/home/SlideToDefense.tsx` 整文件替换为：
```tsx
'use client';

import { SlideToAction } from './SlideToAction';

/** 首页防守侧滑动条：滑到底进入 /train。 */
export function SlideToDefense() {
  return (
    <SlideToAction
      target="/train"
      hintLabel="滑动，进入防守演练"
      doneLabel="已就位，开练 →"
      ariaLabel="滑动进入防守演练"
      liveLabel="防守演练"
      note="滑动或按 Enter 进入 · 你站在被骗者这一侧"
    />
  );
}
```

**Step 3：验证**
```bash
npx tsc --noEmit && npx vitest run
```
预期：tsc 0 错误；vitest 全绿（基线 48 文件 / 440 测试，加上本计划已新增测试后数量增加）。

**Step 4：提交**
```bash
git add src/components/home/SlideToAction.tsx src/components/home/SlideToDefense.tsx
git commit -m "refactor(reverse-field): extract shared SlideToAction from SlideToDefense"
```

---

### G3：反转场展示页 `/reverse-field`

> 前置：G2 已完成，`AppHeader` 已有「反转场」入口。本组**禁止修改 `AppHeader.tsx`**。

#### Task G3-1：话术卡数据 + 测试

**涉及文件：**
- 新建：`src/data/tacticCards.ts`
- 新建测试：`src/data/tacticCards.test.ts`

**Step 1：写失败测试**
```ts
import { describe, it, expect } from 'vitest';
import { TACTIC_CARDS } from '@/data/tacticCards';
import { SIGNALS } from '@/data/signals';

describe('话术卡数据（D7：6–8 张，骗子视角三段式）', () => {
  it('数量为 6–8 张', () => {
    expect(TACTIC_CARDS.length).toBeGreaterThanOrEqual(6);
    expect(TACTIC_CARDS.length).toBeLessThanOrEqual(8);
  });
  it('id 唯一', () => {
    expect(new Set(TACTIC_CARDS.map((c) => c.id)).size).toBe(TACTIC_CARDS.length);
  });
  it('每张卡三段齐全且非空', () => {
    for (const c of TACTIC_CARDS) {
      expect(c.hook.length).toBeGreaterThan(6);
      expect(c.why.length).toBeGreaterThan(6);
      expect(c.fix.length).toBeGreaterThan(6);
    }
  });
  it('signalId 均指向真实 SIGNALS', () => {
    const ids = new Set(SIGNALS.map((s) => s.id));
    for (const c of TACTIC_CARDS) expect(ids.has(c.signalId)).toBe(true);
  });
  it('骗子话术不重复', () => {
    expect(new Set(TACTIC_CARDS.map((c) => c.hook)).size).toBe(TACTIC_CARDS.length);
  });
});
```

**Step 2：运行确认失败**
运行：`npx vitest run src/data/tacticCards.test.ts`
预期：FAIL，`Cannot find module '@/data/tacticCards'`。

**Step 3：写完整数据实现**
新建 `src/data/tacticCards.ts`：
```ts
import type { SignalId } from '@/lib/types';

// D7：骗子视角话术卡。每张 =「骗子话术 + 为什么有效 + 怎么破」。
// 数据骨架来自 SIGNALS(label/plainMeaning/correctAction) 与 REVERSE_SCENARIOS(opening/tactics/goal)，
// 文案由我们按「像真的 + 一句话能讲清」重写，不是逐字抄引擎台词。
export interface TacticCard {
  id: string;
  hook: string;      // 骗子话术（开场白）
  why: string;       // 为什么有效
  fix: string;       // 怎么破
  signalId: SignalId;
}

export const TACTIC_CARDS: readonly TacticCard[] = [
  {
    id: 'refund-cs',
    hook: '您上周那笔订单多扣了钱，我们退给您，先核对下卡号。',
    why: '「退钱」两个字让人松警惕，一想着有便宜可占，就顾不上核实对方是谁。',
    fix: '挂掉，打开官方 App 自己查订单。真退款不需要你报卡号。',
    signalId: 'refund_bait',
  },
  {
    id: 'part-time',
    hook: '动动手指日入几百，先做一单小的，返利马上到。',
    why: '先给一点真甜头，把「信你」卖出去，后面大额才好开口。',
    fix: '小额返利是饵，不是证明。刷单本身就违法，别接第一单。',
    signalId: 'reward_promise',
  },
  {
    id: 'old-classmate',
    hook: '好久不见！我临时周转一下，这两天就还，别跟别人说。',
    why: '旧情加上「别告诉别人」，把对方找人核实的通道直接关掉。',
    fix: '换一个渠道、换一句话去问本人。真朋友不会怕你多问一句。',
    signalId: 'secrecy',
  },
  {
    id: 'police',
    hook: '你涉嫌洗钱，现在配合调查，全程录音，不许告诉任何人。',
    why: '权威、恐惧、保密三件套齐了，人就不敢怀疑，也不敢找人商量。',
    fix: '挂断，自己打 110 或去派出所问。警察不会电话办案要钱。',
    signalId: 'authority',
  },
  {
    id: 'ticket',
    hook: '多两张内场票，原价转你，先到先得。',
    why: '「原价」加「先到先得」制造稀缺，催你绕开平台私下付款。',
    fix: '只在官方平台交易。私下转账买不到票，只能买到风险。',
    signalId: 'channel_switch',
  },
  {
    id: 'otp',
    hook: '验证码发我一下，我这边系统核验完就给您办。',
    why: '把「验证码」包装成走流程，其实要的是你的账户控制权。',
    fix: '验证码谁问都不给。挂了，自己去官方渠道查进度。',
    signalId: 'otp_or_remote',
  },
  {
    id: 'safe-account',
    hook: '先把钱转到这个安全账户，验完原路退回。',
    why: '「安全账户」听着像保护，其实是钱一出去就回不来的黑洞。',
    fix: '没有所谓安全账户。任何转账要求，先找信得过的人当面核实。',
    signalId: 'fund_transfer',
  },
  {
    id: 'emotional',
    hook: '我懂你，这世上只有我是真心为你好。',
    why: '长期铺垫情绪价值，让对方把「信这个人」当成「信事实」。',
    fix: '感情越浓、越要钱，越是信号。找身边人一起看这段对话。',
    signalId: 'emotional',
  },
] as const;
```

**Step 4：运行确认通过**
```bash
npx vitest run src/data/tacticCards.test.ts
```
预期：PASS 5/5。

**Step 5：提交**
```bash
git add src/data/tacticCards.ts src/data/tacticCards.test.ts
git commit -m "feat(reverse-field): add 8 scammer-perspective tactic cards with integrity test"
```

---

#### Task G3-2：成绩汇总纯函数 + 测试（含 localStorage 读失败）

**涉及文件：**
- 新建：`src/lib/reverse/summarizeLatest.ts`
- 新建测试：`src/lib/reverse/summarizeLatest.test.ts`

**Step 1：写失败测试**
```ts
import { describe, it, expect } from 'vitest';
import { summarizeLatestReverse } from '@/lib/reverse/summarizeLatest';
import { loadReverseHistory, type ReverseHistoryRecord } from '@/lib/reverseStorage';

function rec(patch: Partial<ReverseHistoryRecord> = {}): ReverseHistoryRecord {
  return {
    id: `r${Math.random()}`,
    settledAt: 1700000000000,
    turns: [{ userText: '', aiResponse: '', tier: 'normal', score: 1, signals: ['urgency', 'authority'] }],
    session: {
      dangerScore: 1, normalStreak: 3, hangupCount: 0, verifyCount: 0,
      turns: 5, outcome: 'won', outcomeReason: '话术链已推进到资产层。',
    },
    ...patch,
  };
}

describe('summarizeLatestReverse（D3/D11：最近一局 + 空态，不造假）', () => {
  it('无记录 → 空态', () => {
    const s = summarizeLatestReverse([]);
    expect(s.outcome).toBe('empty');
    expect(s.turns).toBe(0);
    expect(s.settledAt).toBeNull();
  });
  it('continuing 记录视为空态', () => {
    const r = rec();
    r.session.outcome = 'continuing';
    expect(summarizeLatestReverse([r]).outcome).toBe('empty');
  });
  it('won → 结论来自 outcomeReason，统计命中信号数', () => {
    const s = summarizeLatestReverse([rec()]);
    expect(s.outcome).toBe('won');
    expect(s.detail).toBe('话术链已推进到资产层。');
    expect(s.turns).toBe(5);
    expect(s.signals).toBe(2);
  });
  it('lost → 结论不写「诱导完成」', () => {
    const r = rec();
    r.session.outcome = 'lost';
    const s = summarizeLatestReverse([r]);
    expect(s.outcome).toBe('lost');
    expect(s.headline).not.toContain('诱导完成');
  });
  it('累计总局数与胜率来自全部已结算记录', () => {
    const r1 = rec(), r2 = rec();
    r2.session.outcome = 'lost';
    const s = summarizeLatestReverse([r1, r2]);
    expect(s.totalGames).toBe(2);
    expect(s.winRate).toBe(50);
  });
  it('localStorage 读失败 → loadReverseHistory 返回空数组（不崩）', () => {
    const g = globalThis as Record<string, unknown>;
    const prev = g.window;
    g.window = { localStorage: { getItem: () => { throw new Error('denied'); } } };
    try {
      expect(loadReverseHistory()).toEqual([]);
      expect(summarizeLatestReverse(loadReverseHistory()).outcome).toBe('empty');
    } finally {
      g.window = prev;
    }
  });
});
```
**Step 2：运行确认失败**
运行：`npx vitest run src/lib/reverse/summarizeLatest.test.ts`
预期：FAIL，`Cannot find module '@/lib/reverse/summarizeLatest'`。

**Step 3：写最小实现**
新建 `src/lib/reverse/summarizeLatest.ts`：
```ts
import type { ReverseHistoryRecord } from '@/lib/reverseStorage';

export interface ReverseSummary {
  outcome: 'won' | 'lost' | 'empty';
  headline: string;
  detail: string;
  turns: number;
  signals: number;
  totalGames: number;
  winRate: number;
  settledAt: number | null;
}

const EMPTY: ReverseSummary = {
  outcome: 'empty',
  headline: '还没有一局反转战绩',
  detail: '先去当一次骗子，回来看看你留下了什么。',
  turns: 0,
  signals: 0,
  totalGames: 0,
  winRate: 0,
  settledAt: null,
};

/** 从反转历史（records[0] 为最近一局，见 saveReverseHistory 的 prepend）提取末屏结论。 */
export function summarizeLatestReverse(records: ReverseHistoryRecord[]): ReverseSummary {
  const settled = records.filter((r) => r.session.outcome !== 'continuing');
  const latest = settled[0];
  if (!latest) return { ...EMPTY };

  const won = latest.session.outcome === 'won';
  const wins = settled.filter((r) => r.session.outcome === 'won').length;
  return {
    outcome: won ? 'won' : 'lost',
    headline: won ? '你把话术链走到了资产层。' : '他在半路停下来，核实了你。',
    detail: latest.session.outcomeReason ?? (won ? '普通人未做独立核实。' : '话术链被打断。'),
    turns: latest.session.turns ?? latest.turns.length,
    signals: new Set(latest.turns.flatMap((t) => t.signals ?? [])).size,
    totalGames: settled.length,
    winRate: settled.length > 0 ? Math.round((wins / settled.length) * 100) : 0,
    settledAt: latest.settledAt,
  };
}
```

**Step 4：运行确认通过**
```bash
npx vitest run src/lib/reverse/summarizeLatest.test.ts
```
预期：PASS 6/6。

**Step 5：提交**
```bash
git add src/lib/reverse/summarizeLatest.ts src/lib/reverse/summarizeLatest.test.ts
git commit -m "feat(reverse-field): add pure latest-reverse summary with empty state and storage failure test"
```

---

#### Task G3-3：新建 `SlideToAttack` 薄包装

**涉及文件：**
- 新建：`src/components/reverse-field/SlideToAttack.tsx`

**Step 1：（TDD 豁免）** JSX 包装，依赖 G2-5 已验证的 `SlideToAction`。

**Step 2：实现**
```tsx
'use client';

import { SlideToAction } from '@/components/home/SlideToAction';
import { REVERSE_FIELD_COPY } from '@/data/marketingCopy';

/** 反转场滑动条：滑到底进入 /reverse（既有反转演练引擎，D1/D8）。 */
export function SlideToAttack() {
  return (
    <SlideToAction
      target="/reverse"
      hintLabel={REVERSE_FIELD_COPY.slideHint}
      doneLabel={REVERSE_FIELD_COPY.slideDone}
      ariaLabel="滑动进入反转演练"
      liveLabel="反转演练"
      note={REVERSE_FIELD_COPY.slideNote}
    />
  );
}
```

**Step 3：验证**
```bash
npx tsc --noEmit
```
预期：0 错误。

**Step 4：提交**
```bash
git add src/components/reverse-field/SlideToAttack.tsx
git commit -m "feat(reverse-field): add SlideToAttack wrapper targeting /reverse"
```

---

#### Task G3-4：ReverseHero（黑衣人左侧 + 右侧留白滑动条）

**涉及文件：**
- 新建：`src/components/reverse-field/ReverseHero.tsx`

**Step 1：（TDD 豁免）** 纯展示 JSX。

**Step 2：实现**
```tsx
import Image from 'next/image';
import { REVERSE_FIELD_COPY as C } from '@/data/marketingCopy';
import { SlideToAttack } from './SlideToAttack';

/** 反转场 hero：左侧黑衣单人素材，右侧留白放滑动条（D6）。 */
export function ReverseHero() {
  return (
    <section
      aria-labelledby="reverse-hero-title"
      className="rf-hero relative overflow-hidden border-b border-[var(--night-line)]"
    >
      <div className="mx-auto grid max-w-5xl items-center gap-8 px-5 py-14 md:grid-cols-[1.05fr_0.95fr] md:py-20">
        <div className="relative aspect-[4/5] w-full max-w-[420px] overflow-hidden rounded-[var(--radius)]">
          <Image
            src="/duel/hero-black.webp"
            alt="黑衣攻击者剪影"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 420px"
            className="object-cover object-top"
          />
        </div>
        <div className="relative z-10">
          <p className="type-eyebrow">{C.heroEyebrow}</p>
          <h1 id="reverse-hero-title" className="type-display mt-4 text-[var(--moon)]">
            {C.heroTitle}
          </h1>
          <p className="type-lead mt-5 max-w-[34ch] text-[var(--moon-dim)]">{C.heroLead}</p>
          <SlideToAttack />
        </div>
      </div>
    </section>
  );
}
```

**Step 3：验证**
```bash
npx tsc --noEmit
```
预期：0 错误。

**Step 4：提交**
```bash
git add src/components/reverse-field/ReverseHero.tsx
git commit -m "feat(reverse-field): add ReverseHero with hero-black art and attack slider"
```

---

#### Task G3-5：TacticCarousel（#339 横向拖拽轮播 + 进度条）

**涉及文件：**
- 新建：`src/components/reverse-field/TacticCarousel.tsx`

**Step 1：（TDD 豁免）** 交互组件；vitest 为 node 环境无法测 DOM，验收走 G5-V4 浏览器清单。

**Step 2：实现** — 完整代码：
```tsx
'use client';

import { useCallback, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { TacticCard } from '@/data/tacticCards';
import { SIGNAL_MAP } from '@/data/signals';
import { REVERSE_FIELD_COPY as C } from '@/data/marketingCopy';

/** 反诈话术卡轮播（Lucian #339）：拖拽/上一张/下一张 + 进度条。
 *  文字层级用「字重 + 明度」双通道，字号差 2–4px，数字 tabular-nums。 */
export function TacticCarousel({ cards }: { cards: readonly TacticCard[] }) {
  const [index, setIndex] = useState(0);
  const dragX = useRef<number | null>(null);
  const total = cards.length;

  const go = useCallback(
    (next: number) => setIndex(Math.max(0, Math.min(total - 1, next))),
    [total],
  );

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragX.current = e.clientX;
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragX.current;
    dragX.current = null;
    if (start === null) return;
    const dx = e.clientX - start;
    if (dx <= -40) go(index + 1);
    else if (dx >= 40) go(index - 1);
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
  };

  const card = cards[index];
  const signalLabel = SIGNAL_MAP[card.signalId]?.label ?? card.signalId;
  const pct = total > 1 ? (index / (total - 1)) * 100 : 100;

  return (
    <section aria-labelledby="rf-tactics-title" className="rf-tactics scroll-mt-20 pt-16">
      <p className="type-eyebrow">{C.tacticsEyebrow}</p>
      <h2 id="rf-tactics-title" className="type-h2 mt-2 text-[var(--moon)]">{C.tacticsTitle}</h2>
      <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-[var(--moon-dim)]">{C.tacticsLead}</p>

      <div
        className="rf-card mt-6"
        role="group"
        aria-roledescription="卡片轮播"
        aria-label="骗子话术卡"
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { dragX.current = null; }}
        onKeyDown={onKeyDown}
      >
        {/* 计数：等宽数字 + 明度次级，11px；卡片名 15px/750；说明 13px/600——字号差 2px */}
        <div className="lv-row">
          <span className="rf-num text-[11px] font-semibold text-[var(--moon-faint)]">
            {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
          <span className="rf-ellipsis text-[11px] font-medium text-[var(--moon-faint)]">
            命中信号：{signalLabel}
          </span>
        </div>

        <p className="rf-eyebrow mt-4 text-[11px] font-semibold text-[var(--danger)]">骗子话术</p>
        <p className="mt-1 text-[15px] font-bold leading-[1.5] text-[var(--moon)]">{card.hook}</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <p className="rf-eyebrow text-[13px] font-bold text-[var(--moon-dim)]">为什么有效</p>
            <p className="mt-1 text-[13px] font-normal leading-[1.6] text-[var(--moon-dim)]">{card.why}</p>
          </div>
          <div>
            <p className="rf-eyebrow text-[13px] font-bold text-[var(--safe)]">怎么破</p>
            <p className="mt-1 text-[13px] font-normal leading-[1.6] text-[var(--moon-dim)]">{card.fix}</p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => go(index - 1)}
              disabled={index === 0}
              aria-label="上一张"
              className="rf-nav inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius)] border border-[var(--night-line)] text-[var(--moon-dim)] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              disabled={index === total - 1}
              aria-label="下一张"
              className="rf-nav inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius)] border border-[var(--night-line)] text-[var(--moon-dim)] disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <div
            className="rf-progress h-1 w-40 max-w-[45%] overflow-hidden rounded-full bg-[var(--night-2)]"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={total}
            aria-valuenow={index + 1}
            aria-label="话术卡进度"
          >
            <div className="h-full bg-[var(--ux-accent)] transition-[width] duration-200" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        第 {index + 1} 张，共 {total} 张：{card.hook}
      </p>
    </section>
  );
}
```
**Step 3：验证**
```bash
npx tsc --noEmit && npx eslint src/components/reverse-field/TacticCarousel.tsx
```
预期：tsc 0 错误；eslint 0 error 0 warning。

**Step 4：提交**
```bash
git add src/components/reverse-field/TacticCarousel.tsx
git commit -m "feat(reverse-field): add #339 draggable tactic carousel with progress"
```

---

#### Task G3-6：ScoreShowcase（末屏成绩 + 空态）

**涉及文件：**
- 新建：`src/components/reverse-field/ScoreShowcase.tsx`

**Step 1：（TDD 豁免）** 数据逻辑已由 G3-2 纯函数测试覆盖，本组件只做渲染，用 `useMountState` 已有模式（`src/lib/hooks/useMountState.ts:16` 已内嵌 `eslint-disable` 注释）避免 lint error。

**Step 2：实现**
```tsx
'use client';

import Link from 'next/link';
import { useMountState } from '@/lib/hooks/useMountState';
import { loadReverseHistory } from '@/lib/reverseStorage';
import { summarizeLatestReverse } from '@/lib/reverse/summarizeLatest';
import { REVERSE_FIELD_COPY as C } from '@/data/marketingCopy';

/** 末屏成绩：读最近一局反转演练，复用 ReverseOutcomeCard 的数据维度；空态只引导，不造假。 */
export function ScoreShowcase() {
  const [summary] = useMountState(() => summarizeLatestReverse(loadReverseHistory()), {
    outcome: 'empty',
    headline: C.emptyTitle,
    detail: C.emptyLead,
    turns: 0,
    signals: 0,
    totalGames: 0,
    winRate: 0,
    settledAt: null,
  });

  return (
    <section aria-labelledby="rf-score-title" className="rf-score scroll-mt-20 pt-16 pb-20">
      <p className="type-eyebrow">{C.scoreEyebrow}</p>
      <h2 id="rf-score-title" className="type-h2 mt-2 text-[var(--moon)]">{C.scoreTitle}</h2>

      {summary.outcome === 'empty' ? (
        <div className="rf-card mt-6">
          <p className="text-[15px] font-bold text-[var(--moon)]">{C.emptyTitle}</p>
          <p className="mt-2 text-[13px] leading-[1.6] text-[var(--moon-dim)]">{C.emptyLead}</p>
          <Link
            href="/reverse"
            className="mt-5 inline-flex h-11 items-center rounded-[var(--radius)] bg-[var(--ux-accent)] px-5 text-[13px] font-semibold text-[var(--ux-accent-ink)]"
          >
            {C.emptyCta}
          </Link>
        </div>
      ) : (
        <div className="rf-card mt-6">
          <div className="lv-row">
            <span className="stamp">{summary.outcome === 'won' ? '诱导完成' : '被识破'}</span>
            <span className="rf-num text-[11px] font-medium text-[var(--moon-faint)]">
              {summary.settledAt ? new Date(summary.settledAt).toLocaleDateString('zh-CN') : ''}
            </span>
          </div>
          <p className="mt-4 text-[15px] font-bold leading-[1.5] text-[var(--moon)]">{summary.headline}</p>
          <p className="mt-2 text-[13px] leading-[1.6] text-[var(--moon-dim)]">{summary.detail}</p>

          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['本局轮数', summary.turns],
              ['命中信号', summary.signals],
              ['总局数', summary.totalGames],
              ['胜率', `${summary.winRate}%`],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-[var(--radius)] border border-[var(--night-line)] p-3">
                <dt className="rf-ellipsis text-[11px] font-medium text-[var(--moon-faint)]">{label}</dt>
                <dd className="rf-num mt-1 text-[15px] font-bold text-[var(--moon)]">{value}</dd>
              </div>
            ))}
          </dl>
          <Link
            href="/reverse"
            className="mt-6 inline-flex h-11 items-center rounded-[var(--radius)] bg-[var(--ux-accent)] px-5 text-[13px] font-semibold text-[var(--ux-accent-ink)]"
          >
            再练一局 →
          </Link>
        </div>
      )}
    </section>
  );
}
```

**Step 3：验证**
```bash
npx tsc --noEmit && npx eslint src/components/reverse-field/ScoreShowcase.tsx
```
预期：tsc 0 错误；eslint 0 error 0 warning（`useMountState` 内的 disable 注释已覆盖 set-state-in-effect）。

**Step 4：提交**
```bash
git add src/components/reverse-field/ScoreShowcase.tsx
git commit -m "feat(reverse-field): add ScoreShowcase with empty state from reverse history"
```

---

#### Task G3-7：反转场页面路由 + 样式文件

**涉及文件：**
- 新建：`src/app/reverse-field/page.tsx`
- 新建：`src/app/reverse-field/reverse-field.css`

**Step 1：（TDD 豁免）** 纯组装与样式，验证走 tsc + G5 浏览器清单。

**Step 2a：页面**
新建 `src/app/reverse-field/page.tsx`：
```tsx
import type { Metadata } from 'next';
import { TACTIC_CARDS } from '@/data/tacticCards';
import { ReverseHero } from '@/components/reverse-field/ReverseHero';
import { TacticCarousel } from '@/components/reverse-field/TacticCarousel';
import { ScoreShowcase } from '@/components/reverse-field/ScoreShowcase';
import '@/app/home-interactive.css';
import './reverse-field.css';

export const metadata: Metadata = {
  title: '反转场 · 轮到你当骗子',
  description: '站在骗子那一边，看懂一套话术怎么从开口走到资产层，才知道该在哪一步喊停。',
};

/** 反转场：单路由长滚动三段（hero → 话术 → 成绩），浅色，滑动进入 /reverse（D1/D2/D5）。 */
export default function ReverseFieldPage() {
  return (
    <div className="hd lv pb-8">
      <div className="mx-auto max-w-5xl px-5">
        <ReverseHero />
        <TacticCarousel cards={TACTIC_CARDS} />
        <ScoreShowcase />
      </div>
    </div>
  );
}
```

**Step 2b：样式**
新建 `src/app/reverse-field/reverse-field.css`：
```css
/* 反转场专属样式。浅色 token 由 .lv（globals.css）提供，--ux-* 由 home-interactive.css 的 .hd 提供。
   本文件只负责布局与 #339 的排版细节，不重复定义颜色。 */

.rf-hero { background: var(--night-0); }
.rf-hero .type-eyebrow { color: var(--moon-faint); }

.rf-tactics,
.rf-score { scroll-margin-top: 72px; }

.rf-card {
  padding: 20px;
  border-radius: var(--radius);
  background: var(--night-1);
  box-shadow: inset 0 0 0 1px var(--night-line), 0 16px 32px -22px var(--ux-shadow);
  color: var(--moon);
}
.rf-card:focus-visible { outline: 2px solid var(--ux-accent); outline-offset: 3px; }

.rf-num {
  font-variant-numeric: tabular-nums;
  font-feature-settings: 'tnum' 1;
}
.rf-ellipsis {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rf-row { display: flex; align-items: baseline; gap: 8px; }
.rf-eyebrow { letter-spacing: 0.04em; }
.rf-nav { touch-action: manipulation; }
.rf-nav:focus-visible { outline: 2px solid var(--ux-accent); outline-offset: 2px; }
.rf-progress > div { will-change: width; }

/* 深色 hero 的滑动条在浅色右侧留白里：重置 note 的暗色字为浅色可读值 */
.rf-hero .hd-slide-note { color: var(--moon-faint); }

@media (prefers-reduced-motion: reduce) {
  .rf-progress > div { transition: none; }
}
```

**Step 3：验证**
```bash
npx tsc --noEmit && npx vitest run src/data/tacticCards.test.ts src/lib/reverse/summarizeLatest.test.ts src/data/marketingCopy.test.ts
```
预期：tsc 0 错误；三组测试全绿。

**Step 4：提交**
```bash
git add src/app/reverse-field/
git commit -m "feat(reverse-field): add /reverse-field page route and scoped styles"
```

---

### G4：修 about/page.tsx 唯一 lint error（可并行，独立文件）

#### Task G4-1：用 `useSyncExternalStore` 替换 effect 内 setState

**涉及文件：**
- 修改：`src/app/about/page.tsx:3`、`:13`、`:18-19`（保留 `BODY_HTML` 与 `SCRIPT_SRC` 两个大常量原样）

**Step 1：（TDD 豁免）** lint 修复，验证即 `eslint` 输出。

**Step 2：实现**
- L3 替换：
```ts
import { useEffect, useSyncExternalStore } from 'react';
```
- 在文件顶部（`import './duel.css';` 之后、`BODY_HTML` 常量之前）插入稳定引用：
```ts
// 稳定的函数引用，避免 useSyncExternalStore 每次渲染重新订阅。
const subscribeNoop = () => () => {};
const snapshotClient = () => true;
const snapshotServer = () => false;
```
- L18-19 两行：
```ts
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
```
替换为：
```ts
  // React 19：SSR 用 server 快照(false)渲染空容器，客户端挂载后用 client 快照(true)注入 HTML，
  // 既避开 hydration mismatch，也不在 effect 里同步 setState。
  const mounted = useSyncExternalStore(subscribeNoop, snapshotClient, snapshotServer);
```
- 其余（`useEffect(() => { if (!mounted) return; new Function(SCRIPT_SRC)(); }, [mounted]);` 与 `return <div className="duel-page" dangerouslySetInnerHTML={{ __html: mounted ? BODY_HTML : '' }} />;`）**保持原样**。

**Step 3：验证**
```bash
npx eslint src/app/about/page.tsx && npx tsc --noEmit
```
预期：eslint 对该文件 0 error 0 warning；tsc 0 错误。

**Step 4：提交**
```bash
git add src/app/about/page.tsx
git commit -m "fix(lint): replace mounted setState-in-effect with useSyncExternalStore"
```

---

### G0b：最终字体子集化与 @font-face 接线（★ 必须在 G2/G3 文案落盘后）

#### Task G0b-1：生成 WOFF2 产物与 generated CSS

**涉及文件：**
- 生成：`public/fonts/*.woff2`、`src/app/fonts.generated.css`
- 复制许可文本到 `public/fonts/`（每款字体对应 OFL 文件）

**Step 1：（TDD 依赖 G0a-1 已写测试）**

**Step 2：运行**
```bash
npm run fonts:subset
cp design/fonts-src/OFL-Inter.txt public/fonts/OFL-Inter.txt 2>/dev/null || true
cp design/fonts-src/OFL-NotoSansSC.txt public/fonts/OFL-NotoSansSC.txt 2>/dev/null || true
cp design/fonts-src/OFL-SmileySans.txt public/fonts/OFL-SmileySans.txt 2>/dev/null || true
```

**Step 3：验证**
```bash
ls -lh public/fonts/ src/app/fonts.generated.css && npx vitest run src/data/fontArtifacts.test.ts
```
预期：
- 至少 2 个 `.woff2` 产物（Inter 必需；中文两款视源字体是否下载成功）。
- 中文子集体积在 60–200KB 区间（完整 4–5MB 的降幅）。
- `fonts.generated.css` 含 `@font-face` 与 `font-display: swap/optional`。
- 测试 2/2 PASS。

> 若某字体源缺失：脚本打印 `[skip]`，对应 `@font-face` 不生成，测试会因少声明失败——此时按 §4 R1 处理，或临时给测试加条件跳过（不推荐）。

**Step 4：提交**
```bash
git add public/fonts/ src/app/fonts.generated.css
git commit -m "chore(fonts): generate subset woff2 artifacts and font-face declarations"
```

---

#### Task G0b-2：在 globals.css 引入字体 + CSS 变量接线

**涉及文件：**
- 修改：`src/app/globals.css:1`（import）、`:42-50`（字体变量）、`:101`（body font-family）、`:143,170,178,186`（标题字体族）

**Step 1：（TDD 豁免）** CSS 接线，验证走 `tsc` + G5-V5 `document.fonts.check()`。

**Step 2：实现**
- `src/app/globals.css` L1 之后新增：
```css
@import './fonts.generated.css';
```
- L42-50 字体变量块替换为（保留原 `--font-code`）：
```css
  --font-latin: 'XuanYi Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  --font-cn-body: 'XuanYi Noto Sans SC', -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei UI", "Microsoft YaHei", system-ui, sans-serif;
  --font-cn-display: 'XuanYi Smiley Sans', 'Songti SC', 'SimSun', Georgia, serif;
  --font-cn-serif: "Songti SC", "SimSun", "Source Han Serif SC", "Noto Serif SC", STSong, Georgia, serif;
  --font-cn-sans: var(--font-cn-body);
  --font-code: "SF Mono", "JetBrains Mono", "Cascadia Code", ui-monospace, Consolas, "Noto Sans Mono", monospace;
```
- L101 body 保持 `font-family: var(--font-cn-sans);`（现在指向新字体栈， Latin 字符会先命中 Inter）。
- **为中文正文优先拉丁字体**：在 body 规则里改为：
```css
  font-family: var(--font-latin), var(--font-cn-body);
```
- L143（`@layer base h1,h2,h3`）、L170（`.type-display`）、L178（`.type-h1`）、L186（`.type-h2`）的 `font-family: var(--font-cn-serif);` 改为：
```css
    font-family: var(--font-cn-display);
```
> 得意黑仅用于标题（设计文档 §6.1）；正文用 Noto Sans SC 子集。
- `h1,h2,h3` 的 `letter-spacing: -0.01em` 与 `.type-display` 的 `-0.025em` 在 `.lv` 作用域内已被 G2-3 覆盖为 `normal`（中文不加负字距）；其他路由保持原样。
- `src/app/layout.tsx`：**本计划不改此文件**。`font-display: swap`（正文）/ `optional`（标题）已满足「首屏不空白」，无需 preload；跳过 preload 可避免硬编码带哈希的产物名（`public/fonts/*.woff2` 每次重生成哈希都会变）。因此 G0b-2 只改 `globals.css` 一个文件。

**Step 3：验证**
```bash
npx tsc --noEmit && npx vitest run src/data/fontArtifacts.test.ts
```
预期：tsc 0 错误；测试 PASS。

**Step 4：提交**
```bash
git add src/app/globals.css
git commit -m "chore(fonts): wire generated font-face and CSS variables into global styles"
```

---

### G5：收尾验证（全部门禁）

#### Task G5-1：四条命令全绿

**涉及文件：** 无（只读验证）

**Step 1：运行**
```bash
npx tsc --noEmit
npx eslint src
npx vitest run
npm run build
```

**Step 2：预期**
| 命令 | 基线 | 目标 |
|---|---|---|
| `npx tsc --noEmit` | 0 错误 | 0 错误 |
| `npx eslint src` | 1 error / 25 warnings | **0 error** / ≤25 warnings（about error 已修；不新增 warning） |
| `npx vitest run` | 48 文件 / 440 测试 | 原 48 文件 440 测试全绿 + 本计划新增 6 个测试文件（home-cleanup、marketingCopy、contrast、tacticCards、summarizeLatest、fontArtifacts）全绿 |
| `npm run build` | 通过 | 通过；构建日志出现 `/reverse-field` 路由 |

**Step 3：提交** 无（若验证中发现修复，单独小提交）。

---

#### Task G5-2：浏览器视觉与交互验收清单（人工，逐条打勾）

在 worktree 运行 `npm run dev`，用浏览器逐项确认（★ 对应 §3 验收矩阵）：

| # | 操作 | 预期 |
|---|---|---|
| V1 | 访问 `/` 首屏 | hero 深色不变；eyebrow=`防守侧 · 练那一秒`；大标题=`他越急，你越慢。`；副标题为新文案 |
| V2 | 在 `/` 把防守滑动条拖到底 | 760ms 后跳 `/train`，行为与改动前一致 |
| V3 | 在 `/` 从 hero 向下滚 | 顶部栏由深变浅（浅色文字 ≥4.5:1），无暗栏压浅页割裂；向上滚回 hero 恢复深色 |
| V4 | 访问 `/` `#cases` / `#tips` / `#about` 区 | 浅色底 + 深色字；案例横滑、技巧搜索、Disclosure 展开均正常；无「十信号墙」「推荐卡」 |
| V5 | 顶部栏导航 | 桌面/移动端均见「介绍 / 演练场 / 反转场 / 测试卷 / 复盘」+「求助」；移动端 5 tab 不溢出 |
| V6 | 访问 `/reverse-field` | 整页浅色；顶部栏浅色；左侧黑衣单人图 `hero-black.webp`；右侧留白滑动条 |
| V7 | 把反转场滑动条拖到底 | 跳 `/reverse`（不是 `/train`）；进入既有反转演练引擎 |
| V8 | 反转场话术卡 | 8 张；拖拽/上一张/下一张/键盘左右键可切换；进度条随之变化；计数用等宽数字；每张含「骗子话术/为什么有效/怎么破」三段 |
| V9 | 反转场末屏（无历史） | 空态卡「还没有一局反转战绩」+「去演练一局 → /reverse」；无造假数据 |
| V10 | 先去 `/reverse` 打一局再回 `/reverse-field` | 末屏显示最近一局的 `outcome` 结论、`outcomeReason`、轮数/信号数/总局数/胜率 |
| V11 | DevTools Console 运行 `document.fonts.check("16px 'XuanYi Noto Sans SC'")` 与 `document.fonts.check("16px 'XuanYi Inter'")` | 均返回 `true`；正文中文渲染为 Noto 子集而非系统字体；页面无豆腐块 |
| V12 | 强制关闭网络/删掉字体文件模拟加载失败 | 页面仍可读，回退系统字体栈，首屏不空白 |
| V13 | 搜索页面源码与 DevTools Elements | 无 `/#wall` 死链；`#wall`、`SignalWall`、`HomeRecommendation` 均不存在 |
| V14 | `/quiz`、`/scorecard`、`/safecall`、`/cases` 的旧「挑一剂」按钮 | 均跳 `/train`，不再 404 到 `#wall` |
| V15 | 对比度抽查（Windows 高对比/浅色显示器） | 次要文字（eyebrow、元信息、计数）清晰可读，无浅灰压浅底 |

---

## 3. 验收标准矩阵（用户原话 → 可验证项）

| 用户原话需求 | 验收项 | 验证方式 |
|---|---|---|
| 删掉信号墙和推荐卡 | `#wall`/`SignalWall`/`HomeRecommendation` 全站无引用、无死锚点 | G1-1 测试 4/4 + V13/V14 |
| 新词（hero 三句 + 各模块开头词 + 反转场全部文案） | 逐字等于 §1 对照表 | G2-1 测试 + V1/V6 |
| 浅色（hero 以下 + 反转场，hero 保持深色） | `.lv` 作用域生效、hero 仍深 | G2-3 对比度测试 + V1/V4/V6 |
| 顶部栏并列（反转场入口 + scoped 浅色） | NAV 5 项、按路由/滚动换肤 | V3/V5 |
| 黑衣人（hero-black 左侧） | `hero-black.webp` 渲染于左 | V6 |
| 滑动进入（goto `/reverse`） | 滑动条完成 → `/reverse` | V7 |
| #339 话术（8 卡 + 排版规范） | 三段式卡片、拖拽/进度条、字重+明度双通道、字号差 2–4px、英文负字距中文不加、tabular-nums、单行省略、图标文字基线对齐 | G3-1 测试 + G2-3 CSS + V8 |
| 末屏成绩（最近一局 + 空态） | `summarizeLatestReverse` 6/6 测试；空态不造假 | G3-2 测试 + V9/V10 |
| 字体子集化（WOFF2 + 中文子集 + #339） | 产物存在/体积达标/`document.fonts.check()` | G0b-1 测试 + V11/V12 |
| 修 about lint error | eslint 0 error | G4-1 + G5-1 |

---

## 4. 风险与回退

| ID | 风险 | 检查方法 | 回退/处置 |
|---|---|---|---|
| R1 | 字体下载 404 / pyftsubset 不可用 | `curl -fL` 退出码、`pyftsubset --version` | 打开对应 GitHub releases 页取最新同名资产；若仍失败，脚本 `[skip]` 该字体并告警，`font-display: swap/optional` + 系统栈兜底，不阻塞 build/其他任务。中文子集化只用 Noto Sans SC（OFL 无歧义）；MiSans 不入库（§6.6）。 |
| R2 | localStorage 读失败/隐私模式 | G3-2 测试第 6 项模拟抛错 | `loadReverseHistory()` 已 try/catch 返回 `[]`；ScoreShowcase 走空态卡，页面不崩。 |
| R3 | `#wall` 死链遗留/锚点失效 | G1-1 测试遍历全站源码 + V13/V14 | 5 处锚点统一改 `/train`；测试失败即定位 `offenders` 数组补改。 |
| R4 | 浅色对比度不达标 | G2-3 对比度纯函数测试（≥4.5:1）+ V15 | 调 `.lv` 的 `--moon-faint`/`--moon-dim` 更深，重跑测试；浅底上 `--gold` 用 `#8A6314`。 |
| R5 | 中文文案新字不在字体子集（豆腐块） | 严格执行 G0b 在 G2/G3 之后；V11 | 改了中文文案后**必须重跑 `npm run fonts:subset`**并重新提交新哈希产物。 |
| R6 | 深色底正文低于 400 / 中文误加负字距 | CSS 检查：`.lv` 内字重 ≥600、`.lv :is(h1,h2,h3){letter-spacing:normal}` | 若发现中文标题被压缩，确认 `.lv` 覆盖规则未被 Tailwind 顺序覆盖（必要时加 `!important`）。 |
| R7 | observer 在 Safari 老版本不支持 | G5-V3 | hook 里 `typeof IntersectionObserver === 'undefined'` 时直接 return，header 保持深色（回退态可接受，不崩）。 |
| R8 | AppHeader 被两组重复修改冲突 | 约束：G3 禁止改 AppHeader | 若已冲突，以 G2 版本为准，G3 只消费入口。 |
| R9 | `useMountState` 内 eslint-disable 注释被 lint 规则拒绝 | G3-6 的 `npx eslint` | 该文件已有先例（`useMountState.ts:16`），照搬即可；若规则升级，改用 `useSyncExternalStore` 模式（同 G4-1）。 |

---

## 5. 执行交接（给实施者的两条路径）

- **路径 A（同会话子代理驱动）**：由 team-lead 把 G0a→G1→G2→G3→G0b→G5 作为串行任务派给子代理，G4 并行。适合需要逐步 review、随时纠偏；每个 Task 完成后有测试门禁。
- **路径 B（独立会话分批执行）**：按group 分 3 批——① G0a+G1+G4；② G2+G3；③ G0b+G5。每批结束跑一次 `tsc`/`vitest` 快照。适合网络/字体下载慢、需人工介入下载源字体的场景。
- **推荐**：路径 A。理由：G0b 对 G2/G3 文案有硬依赖，串行能杜绝「字体子集早于文案生成」的豆腐块风险（R5）；且每任务 2–5 分钟、带测试门禁，子代理逐项提交便于回滚。

> 说明：本计划为「没有本项目上下文的人」而写。所有行号基于基线 `c53a2f32`，实施时若因前序任务插入行导致行号漂移，以「函数名/JSX 区块文案/import 符号」为定位锚点，不要用旧行号盲改。
