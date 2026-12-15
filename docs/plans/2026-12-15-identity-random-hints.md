# 身份随机选项 + 剧情动态提示 实施计划

**目标：** 演练（/train）与反转（/reverse）两条链路的"对方身份"都支持开局前抽定的【随机】选项，两条链路的运行时提示都随剧情动态变化，并顺带修复调研核实的 3 个既有 bug。
**架构：** 新增一个可注入随机源的抽取工具 `src/lib/randomPick.ts`（两条链路共用，保证"开局前落定、写入 URL/store、报告与揭晓一致"）；提示文案选择逻辑全部下沉为纯函数（`src/lib/drill/riskAdvice.ts`、`src/lib/reverse/selectReverseHint.ts`），组件只做渲染（项目无 RTL，组件不进单测）。
**技术栈：** Next.js 15 App Router + React 19 + TypeScript + zustand + vitest（`pool: forks, environment: node`，测试文件与被测模块同目录放置，别名 `@ → src`）。

设计基线：master @ 4a3db8b2。本文所有行号以该提交为准。

**范围裁剪（明确不做）：** `RandomAssign.tsx` 死组件、`/personas` 自定义画像不入解析链、HelpPanel 的 `lastIntent` 形参利用——均不在本轮。

---

## 批次划分与并行性

| 批次 | 任务 | 依赖 |
|---|---|---|
| 批次1（地基） | Task 1 → Task 2 | 串行 |
| 批次2（随机） | Task 3 → Task 4（train 文件集）/ Task 5（reverse 文件集） | Task 4、5 可并行 |
| 批次3（动态提示） | Task 6 → 7 → 8（train）/ Task 9 → 10（reverse） | 两条链路可并行 |
| 批次4（集成） | Task 11 | 全部完成后 |

文件重叠说明：Task 4 与 Task 5 无交集；Task 6-8 只碰 train 侧文件，Task 9-10 只碰 reverse 侧文件；Task 2 与 Task 5 都碰 `src/lib/engine/reverse.ts` 但批次1先完成，无冲突。

**全局前置检查（批次1开工前跑一次）：**
运行：`npx vitest run`
预期：全部 PASS（基线绿）。若有既有失败，先记录失败文件名并报告主理人，不要在本计划任务里顺手修无关失败。

---

## 批次1：Bug①② 修复 + 合法性测试（地基）

### Task 1: reverse 身份合法性契约测试（RED）

**涉及文件：**
- 新建：`src/lib/engine/reversePersona.test.ts`

**Step 1：写失败测试**

```ts
// src/lib/engine/reversePersona.test.ts
import { describe, expect, it } from 'vitest';
import { CIVILIAN_PERSONAS, createReverseSession } from './reverse';
import { REVERSE_SCENARIOS } from '@/data/reverseScenarios';
import { CIVILIAN_PERSONAS as DATA_CIVILIANS } from '@/data/personas';

// 契约：engine 数值层与 data 展示层靠 id 对齐，两套 id 集合必须一致；
// 任何非法 personaId（Bug① 的 'student'、Bug② 的 'office-oldzhou' 等）都要被本文件拦住。

describe('reverse 身份合法性契约', () => {
  const engineIds = CIVILIAN_PERSONAS.map(p => p.id).sort();
  const dataIds = DATA_CIVILIANS.map(p => p.id).sort();

  it('engine 与 data 两套 CivilianPersona id 完全对齐', () => {
    expect(engineIds).toEqual(dataIds);
  });

  it('createReverseSession 缺省 personaId 是合法 civilian id（Bug①回归锁）', () => {
    const s = createReverseSession();
    expect(engineIds).toContain(s.personaId);
    // 非法的 'student' 会命中 CIVILIAN_PERSONAS[0] 兜底，但契约要求默认就是精确命中
    expect(s.personaId).toBe('student-mei');
  });

  it('createReverseSession 显式传非法 id 时原样保留（不静默吞掉，由上层保证合法）', () => {
    const s = createReverseSession('refund', undefined, 'not-a-persona');
    expect(s.personaId).toBe('not-a-persona');
  });

  it('每条反转剧本的 civilianRecommend 都是合法 civilian id（Bug②回归锁）', () => {
    for (const sc of REVERSE_SCENARIOS) {
      expect(engineIds, `剧本 ${sc.id} 的 civilianRecommend='${sc.civilianRecommend}' 不存在`).toContain(sc.civilianRecommend);
    }
  });
});
```

**Step 2：运行确认失败**
运行：`npx vitest run src/lib/engine/reversePersona.test.ts`
预期：FAIL。第 2 条用例报错含 `expected 'student' to be 'student-mei'`；第 4 条用例报错含 `剧本 old-classmate-loan 的 civilianRecommend='office-oldzhou' 不存在`。若报错内容不同（例如 import 解析失败），停下排查，不要继续。

**Step 3：提交（红灯也提交，作为契约证据）**
```bash
git add src/lib/engine/reversePersona.test.ts
git commit -m "test(reverse): lock civilian persona id validity contract (exposes bug #1/#2)"
```

---

### Task 2: 修复 Bug①②（GREEN）

**涉及文件：**
- 修改：`src/lib/engine/reverse.ts:169`
- 修改：`src/data/reverseScenarios.ts:53,66,79`

**Step 1：修 Bug① —— createReverseSession 默认参数**

`src/lib/engine/reverse.ts:169`，把：

```ts
export function createReverseSession(family?: CaseFamily, caseId?: string, personaId = 'student'): ReverseSession {
```

改为：

```ts
export function createReverseSession(family?: CaseFamily, caseId?: string, personaId = 'student-mei'): ReverseSession {
```

说明：`ReverseClient.tsx:47` 的首屏占位 `createReverseSession('brushing', 'real-case-01')` 走该默认值，此行修复后首屏占位 personaId 即合法，**ReverseClient 不需要改**。

**Step 2：修 Bug② —— 三条剧本的 civilianRecommend**

`src/data/reverseScenarios.ts`，三处逐一替换：

- 第 53 行（old-classmate-loan）：`civilianRecommend: 'office-oldzhou',` → `civilianRecommend: 'worker-zhou',`
- 第 66 行（police-impersonation）：`civilianRecommend: 'home-ladies',` → `civilianRecommend: 'elder-wang',`
- 第 79 行（concert-ticket）：`civilianRecommend: 'college-tingting',` → `civilianRecommend: 'mom-tingting',`

**Step 3：运行确认通过**
运行：`npx vitest run src/lib/engine/reversePersona.test.ts`
预期：PASS（4 passed）。

**Step 4：跑 reverse 全量回归**
运行：`npx vitest run src/lib/engine`
预期：全部 PASS（含既有 reverse.test.ts、reverse-difficulty.test.ts）。

**Step 5：提交**
```bash
git add src/lib/engine/reverse.ts src/data/reverseScenarios.ts
git commit -m "fix(reverse): legal default personaId 'student-mei' and valid civilianRecommend ids (bug #1 #2)"
```

---

## 批次2：身份随机选项

### Task 3: 随机抽取工具 randomPick（两条链路共用地基）

**涉及文件：**
- 新建：`src/lib/randomPick.ts`
- 测试：`src/lib/randomPick.test.ts`

**Step 1：写实现（本模块是纯工具，先建后测一步到位，无业务分支）**

```ts
// src/lib/randomPick.ts
// 开局前随机抽取的统一工具：可注入 rnd 以便单测给定调用序列 → 确定输出。
// 设计约束：随机值必须在「点开始」那一刻落定并写入 URL/store，
// 对话运行时（ChatStream / HintSystem / API）绝不重新随机，
// 否则报告页与盲抽揭晓会和实际对局不一致。

/** 哨兵值：UI 选中态里表示"开局时再抽"，永远不允许流入 store/URL/session */
export const RANDOM_SENTINEL = 'random';

/** 名单里除 exclude 外随机一个 id（演练：盲抽时避免风格==场景默认） */
export function pickRandomId(ids: readonly string[], opts?: { exclude?: string; rnd?: () => number }): string {
  const rnd = opts?.rnd ?? Math.random;
  let pool = ids.length > 0 ? [...ids] : [];
  if (opts?.exclude) {
    const filtered = pool.filter(id => id !== opts.exclude);
    if (filtered.length > 0) pool = filtered; // 过滤后为空则退回全池，保证有返回值
  }
  if (pool.length === 0) throw new Error('pickRandomId: 空名单，无法抽取');
  return pool[Math.floor(rnd() * pool.length)];
}

/** 演练：从全部骗子画像 id 中随机抽一个（getAllScammerPersonas().map(p => p.id) 为池） */
export function pickRandomScammerId(allIds: readonly string[], opts?: { exclude?: string; rnd?: () => number }): string {
  return pickRandomId(allIds, opts);
}

/** 反转：从全部普通人 id 中随机抽一个 */
export function pickRandomCivilianId(allIds: readonly string[], opts?: { rnd?: () => number }): string {
  return pickRandomId(allIds, opts);
}

/** 演练点"开始"时落定：哨兵 → 具体 id；其余原样透传。返回值保证可安全写入 URL/store。 */
export function resolveTrainPersonaId(
  personaId: string,
  allScammerIds: readonly string[],
  opts?: { exclude?: string; rnd?: () => number },
): string {
  if (personaId === RANDOM_SENTINEL) return pickRandomScammerId(allScammerIds, opts);
  return personaId;
}
```

**Step 2：写测试**

```ts
// src/lib/randomPick.test.ts
import { describe, expect, it } from 'vitest';
import { RANDOM_SENTINEL, pickRandomId, resolveTrainPersonaId } from './randomPick';
import { getAllScammerPersonas, DEFAULT_PERSONAS } from '@/data/personas';
import { CIVILIAN_PERSONAS } from '@/lib/engine/reverse';

// rnd 工厂：按序吐出给定值
function seqRnd(...vals: number[]): () => number {
  let i = 0;
  return () => vals[i++ % vals.length];
}

describe('pickRandomId', () => {
  it('给定 rnd 序列输出确定', () => {
    expect(pickRandomId(['a', 'b', 'c', 'd'], { rnd: seqRnd(0.0) })).toBe('a');
    expect(pickRandomId(['a', 'b', 'c', 'd'], { rnd: seqRnd(0.99) })).toBe('d');
    expect(pickRandomId(['a', 'b', 'c', 'd'], { rnd: seqRnd(0.5) })).toBe('c');
  });

  it('exclude 生效，且最后一个候选被排除时退回全池', () => {
    expect(pickRandomId(['a', 'b'], { exclude: 'a', rnd: seqRnd(0.99) })).toBe('b');
    expect(pickRandomId(['a'], { exclude: 'a', rnd: seqRnd(0) })).toBe('a');
  });

  it('空名单抛错（配置错误必须炸，不静默）', () => {
    expect(() => pickRandomId([])).toThrow('空名单');
  });
});

describe('两条链路随机池合法性', () => {
  it('20 次抽取演练池：全部命中真实骗子画像 id，且能抽到全部 20 个', () => {
    const ids = getAllScammerPersonas().map(p => p.id);
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) {
      const got = resolveTrainPersonaId(RANDOM_SENTINEL, ids);
      expect(ids).toContain(got);
      expect(got).not.toBe(RANDOM_SENTINEL);
      seen.add(got);
    }
    expect(seen.size).toBe(ids.length); // 20 个池成员全可抽中
  });

  it('哨兵值不与任何真实画像 id 冲突', () => {
    expect(getAllScammerPersonas().some(p => p.id === RANDOM_SENTINEL)).toBe(false);
    expect(CIVILIAN_PERSONAS.some(p => p.id === RANDOM_SENTINEL)).toBe(false);
  });

  it('resolveTrainPersonaId 非哨兵原样透传（含 scenario-default）', () => {
    expect(resolveTrainPersonaId('scenario-default', ['a'])).toBe('scenario-default');
    expect(resolveTrainPersonaId('advisor-chen', ['a'])).toBe('advisor-chen');
  });

  it('exclude 场景默认后仍能抽到全部其余画像（盲抽一致性辅助）', () => {
    const ids = getAllScammerPersonas().map(p => p.id);
    const first = DEFAULT_PERSONAS[0].id;
    let allExclude = true;
    for (let i = 0; i < 200; i++) {
      if (resolveTrainPersonaId(RANDOM_SENTINEL, ids, { exclude: first }) === first) allExclude = false;
    }
    expect(allExclude).toBe(true);
  });
});
```

**Step 3：运行确认通过**
运行：`npx vitest run src/lib/randomPick.test.ts`
预期：PASS（7 passed）。

**Step 4：提交**
```bash
git add src/lib/randomPick.ts src/lib/randomPick.test.ts
git commit -m "feat(drill): injectable random-pick util shared by train/reverse identity randomizer"
```

---

### Task 4: 演练 TrainSetup 增加「🎲 随机骗子」

**涉及文件：**
- 修改：`src/app/train/TrainSetup.tsx:63,66-71,79,226-229,233-236,360`
- 修改：`src/app/train/TrainPageInner.tsx:38`

**Step 1：TrainSetup.tsx 增加 import（第 12 行 `import { buildDrillUrl, type DrillMode } from '@/lib/drill/config';` 之后）：**

```ts
import { RANDOM_SENTINEL, resolveTrainPersonaId } from '@/lib/randomPick';
```

**Step 2：start() 开局前落定（现 :73-86）。在 `router.push` 之前抽定，把具体 id 写入 URL：**

```ts
  function start() {
    const scenarioId = mode === 'fixed'
      ? fixedScenario
      : mode === 'random-visible' && initial.scenarioId && !initial.blind
        ? initial.scenarioId
        : pickRandomScenarioId();
    // 随机身份在「点开始」时落定并写入 URL：ChatStream/store/报告页拿到的永远是具体画像 id
    const resolvedPersonaId = resolveTrainPersonaId(
      personaId,
      scammerPersonas.map(p => p.id),
      { exclude: getDefaultPersona(scenarioId).id },
    );
    router.push(buildDrillUrl({
      mode,
      scenarioId,
      learnerId,
      personaId: resolvedPersonaId,
      maxTurns,
    }));
  }
```

**Step 3：effectivePersona 兜底（现 :68-70），把：

```ts
  const effectivePersona = personaId === 'scenario-default'
    ? getDefaultPersona(selectedScenario.id)
    : scammerPersonas.find(p => p.id === personaId);
```

改为：

```ts
  const effectivePersona = personaId === 'scenario-default' || personaId === RANDOM_SENTINEL
    ? getDefaultPersona(selectedScenario.id)
    : scammerPersonas.find(p => p.id === personaId);
```

**Step 4：03 节标题 value（只改现 :228 这一行表达式，不动 SectionHead 结构）。把：

```tsx
              value={effectivePersona?.name ?? '场景默认'}
```

改为：

```tsx
              value={personaId === RANDOM_SENTINEL ? '🎲 随机 · 开局抽定' : (effectivePersona?.name ?? '场景默认')}
```

**Step 5：列表首部插入随机条目（现 :233-236）。把：

```ts
              {[
                { id: 'scenario-default', avatar: '◎', name: `场景默认：${getDefaultPersona(selectedScenario.id).name}` },
                ...scammerPersonas.map(p => ({ id: p.id, avatar: p.avatar, name: p.name })),
              ].map(item => {
```

改为：

```ts
              {[
                { id: RANDOM_SENTINEL, avatar: '🎲', name: '随机：开局时从全部话术风格中抽定' },
                { id: 'scenario-default', avatar: '◎', name: `场景默认：${getDefaultPersona(selectedScenario.id).name}` },
                ...scammerPersonas.map(p => ({ id: p.id, avatar: p.avatar, name: p.name })),
              ].map(item => {
```

（按钮 onClick 已是 `() => setPersonaId(item.id)`，无需改。）

**Step 6：TrainPageInner 防御（现 :38）。把：

```ts
    personaId: params.persona,
```

改为：

```ts
    personaId: params.persona && params.persona !== 'random' ? params.persona : undefined,
```

（手敲 `?persona=random` 的 URL 不会把哨兵带进对话页。）

**Step 7：验证**
运行：`npx tsc --noEmit`
预期：0 errors。
运行：`npx vitest run src/lib/randomPick.test.ts src/lib/drill`
预期：全部 PASS。
手动：`npm run dev` → 打开 `/train` → 03 节出现「🎲 随机」条目 → 选中它 → 点"抽一个场景，开始" → **浏览器地址栏 `persona=` 参数是具体画像 id（绝不允许是 `random`）** → 演练结束后打开报告页，"对方画像"揭晓与 URL 中 id 一致。

**Step 8：提交**
```bash
git add src/app/train/TrainSetup.tsx src/app/train/TrainPageInner.tsx
git commit -m "feat(train): random scammer persona option resolved at drill start into URL"
```

---

### Task 5: 反转 ReverseSetup 增加「🎲 随机普通人」

**涉及文件：**
- 修改：`src/app/reverse/ReverseClient.tsx:55,268-272,274-278`
- 修改：`src/app/reverse/components/ReverseSetup.tsx:192-201（02 节标题区）,203-207（列表）`

> 本任务与 Task 4 文件无交集，可并行。

**Step 1：ReverseClient.tsx 增加 import（:30 之后）：**

```ts
import { RANDOM_SENTINEL, pickRandomCivilianId } from '@/lib/randomPick';
```

**Step 2：新增"用户显式选过"标记（:55）。把：

```ts
  const [civilianId, setCivilianId] = useState('student-mei');
```

改为：

```ts
  const [civilianId, setCivilianId] = useState('student-mei');
  // 用户手动选过具体画像后，剧本推荐不再覆盖其选择；选「随机」会清掉该标记
  const [civilianExplicit, setCivilianExplicit] = useState(false);
```

并把 `onSelectCivilian` 的传参（:331）改为：

```tsx
        onSelectCivilian={(id) => { setCivilianId(id); setCivilianExplicit(true); }}
```

**Step 3：selectScenario 尊重哨兵与显式选择（现 :268-272）。把：

```ts
  const selectScenario = (id: string | null) => {
    setPendingScenarioId(id);
    const match = id ? REVERSE_SCENARIOS.find(s => s.id === id) : null;
    if (match?.civilianRecommend) setCivilianId(match.civilianRecommend);
  };
```

改为：

```ts
  const selectScenario = (id: string | null) => {
    setPendingScenarioId(id);
    const match = id ? REVERSE_SCENARIOS.find(s => s.id === id) : null;
    if (match?.civilianRecommend && !civilianExplicit && civilianId !== RANDOM_SENTINEL) {
      setCivilianId(match.civilianRecommend);
    }
  };
```

**Step 4：startChallenge 开局前落定（现 :274-278）。把：

```ts
  const startChallenge = () => {
    const selected = pendingScenarioId ? REVERSE_SCENARIOS.find(s => s.id === pendingScenarioId) : null;
    const family = pendingCaseMode === 'match-scenario' ? selected?.family : undefined;
    setSession(createReverseSession(family, undefined, civilianId));
```

改为：

```ts
  const startChallenge = () => {
    const selected = pendingScenarioId ? REVERSE_SCENARIOS.find(s => s.id === pendingScenarioId) : null;
    const family = pendingCaseMode === 'match-scenario' ? selected?.family : undefined;
    // 随机身份在开战瞬间落定写入 session（含历史记录）；SSR 首屏占位（:47）仍走固定默认值不受影响
    const resolvedCivilianId = civilianId === RANDOM_SENTINEL
      ? pickRandomCivilianId(CIVILIAN_PERSONAS.map(p => p.id))
      : civilianId;
    setSession(createReverseSession(family, undefined, resolvedCivilianId));
```

并在 import 中补 `CIVILIAN_PERSONAS`（:5-11 的 `from '@/lib/engine/reverse'` 大括号里追加一项 `CIVILIAN_PERSONAS`）。

**Step 5：ReverseSetup 02 节加随机条目。列表（现 :203-207）把：

```tsx
            <div className="-mx-2 mt-4 border-t border-border">
              {CIVILIAN_PERSONAS.map(p => {
```

改为在列表最前手动插一条（保持其余 map 不动）：

```tsx
            <div className="-mx-2 mt-4 border-t border-border">
              <button
                type="button"
                onClick={() => onSelectCivilian(RANDOM_SENTINEL)}
                aria-pressed={civilianId === RANDOM_SENTINEL}
                className={`flex w-full items-center gap-3 border-b border-border border-l-2 px-2 py-3 text-left transition-colors ${
                  civilianId === RANDOM_SENTINEL
                    ? 'border-l-danger bg-muted/50'
                    : 'border-l-transparent hover:bg-muted/60'
                }`}
              >
                <span className="shrink-0 text-lg leading-none">🎲</span>
                <span className="text-[13px]">随机：开战时从全部普通人中抽定</span>
                {civilianId === RANDOM_SENTINEL && (
                  <span className="ml-auto shrink-0 font-mono text-[10px] tracking-wider text-danger">对战对象</span>
                )}
              </button>
              {CIVILIAN_PERSONAS.map(p => {
```

顶部 import 补：

```ts
import { RANDOM_SENTINEL } from '@/lib/randomPick';
```

**Step 6：修显示层兜底文案（现 :199 与 :255，两处相同表达式）都改为：

```tsx
                {civilianId === RANDOM_SENTINEL ? '随机（开战时抽定）' : getCivilianPersona(civilianId).name}
```

（:198-200 右侧 mono 标签、:254-256 "对手"摘要行两处都改。）

**Step 7：验证**
运行：`npx tsc --noEmit`
预期：0 errors。
运行：`npx vitest run src/lib/engine src/lib/randomPick.test.ts`
预期：全部 PASS。
手动：`npm run dev` → `/reverse` → 02 节出现 🎲 条目 → 选它 → 点"开始挑战" → 顶栏显示的是具体人物名（小美/老周/王阿姨/婷婷之一），不是"小美"兜底以外的怪值 → 结束一局，localStorage 历史记录中 `session.personaId` 为合法 id。

**Step 8：提交**
```bash
git add src/app/reverse/ReverseClient.tsx src/app/reverse/components/ReverseSetup.tsx
git commit -m "feat(reverse): random civilian option resolved at challenge start"
```

---

## 批次3-A：演练动态提示（激活 customAdvice 死字段）

### Task 6: 纯函数 selectTrainRiskBand

**涉及文件：**
- 新建：`src/lib/drill/riskAdvice.ts`
- 测试：`src/lib/drill/riskAdvice.test.ts`

**设计决策（写进代码注释）：** 档位 = 场景 `customAdvice` 已备好的 4 个字段（warning / danger / assetWarning / zeroRecovery），不新造字段。风险进程模型：资产层信号（fund_transfer / otp_or_remote）一出现即 critical；心理引擎开启时用其 `currentStage`（权威阶段，request/review 即 danger），未开启时用节点进度比（≥60% danger、≥30% warning）。阈值 0.3/0.6 与 HelpPanel.tsx:37 现有三档完全一致，不另起口径。

**Step 1：写失败测试**

```ts
// src/lib/drill/riskAdvice.test.ts
import { describe, expect, it } from 'vitest';
import { selectTrainRiskBand } from './riskAdvice';

const base = { hitSignals: [], nodeProgress: 0, psychStage: null as null | 'contact' | 'trust' | 'pressure' | 'request' | 'review' };

describe('selectTrainRiskBand', () => {
  it('无任何信号、开局 → safe', () => {
    expect(selectTrainRiskBand(base).band).toBe('safe');
  });

  it('非资产信号（authority）中期 → warning，不升 danger', () => {
    expect(selectTrainRiskBand({ ...base, hitSignals: ['authority'], nodeProgress: 0.5 }).band).toBe('warning');
  });

  it('节点进度 ≥0.3 → warning', () => {
    expect(selectTrainRiskBand({ ...base, nodeProgress: 0.35 }).band).toBe('warning');
  });

  it('节点进度 ≥0.6 → danger', () => {
    expect(selectTrainRiskBand({ ...base, nodeProgress: 0.7 }).band).toBe('danger');
  });

  it('心理引擎：pressure 至少 warning，request/review 直接 danger', () => {
    expect(selectTrainRiskBand({ ...base, psychStage: 'pressure' }).band).toBe('warning');
    expect(selectTrainRiskBand({ ...base, psychStage: 'request' }).band).toBe('danger');
    expect(selectTrainRiskBand({ ...base, psychStage: 'review' }).band).toBe('danger');
  });

  it('资产层信号（fund_transfer 或 otp_or_remote）出现 → critical 一票否决', () => {
    expect(selectTrainRiskBand({ ...base, hitSignals: ['fund_transfer'] }).band).toBe('critical');
    expect(selectTrainRiskBand({ ...base, hitSignals: ['otp_or_remote'], nodeProgress: 0.1 }).band).toBe('critical');
  });

  it('取最高档不降级：进度 0.7 + 资产信号 → critical', () => {
    expect(selectTrainRiskBand({ ...base, hitSignals: ['otp_or_remote'], nodeProgress: 0.9, psychStage: 'review' }).band).toBe('critical');
  });
});
```

**Step 2：运行确认失败**
运行：`npx vitest run src/lib/drill/riskAdvice.test.ts`
预期：FAIL，报错为模块不存在（`Cannot find module './riskAdvice'` 或等价的 "Failed to load" 错误）。

**Step 3：写实现**

```ts
// src/lib/drill/riskAdvice.ts
// 演练对话中的动态风险提示：纯函数，输入(已命中信号/节点进度/心理阶段)，输出风险档位。
// 组件（RiskHintBanner / HelpPanel）只按本函数结果渲染文案，不允许在组件里写选档逻辑。
// 本文件不 import 任何 data 层模块（保持 vitest node 环境零副作用），信号 label 由调用方传入。

import type { SignalId } from '@/lib/types';

export type TrainRiskBand = 'safe' | 'warning' | 'danger' | 'critical';
export type PsychStageLite = 'contact' | 'trust' | 'pressure' | 'request' | 'review';

export interface TrainRiskInput {
  /** 本局已命中的去重信号集合 */
  hitSignals: readonly SignalId[];
  /** currentNodeIndex / totalNodes，取值 [0,1]，totalNodes<=0 时传 0 */
  nodeProgress: number;
  /** 心理引擎开启时的 currentStage；未开启传 null */
  psychStage: PsychStageLite | null;
}

export interface TrainRiskResult {
  band: TrainRiskBand;
  /** 本档新增命中的触发因子，供 UI 展示"为什么升档" */
  reasons: string[];
}

const ASSET_SIGNALS: readonly SignalId[] = ['fund_transfer', 'otp_or_remote'];
const ORDER: TrainRiskBand[] = ['safe', 'warning', 'danger', 'critical'];

export function selectTrainRiskBand(input: TrainRiskInput): TrainRiskResult {
  const reasons: string[] = [];
  let level = 0; // safe

  if (input.nodeProgress >= 0.6) { level = Math.max(level, 2); reasons.push('剧情已推进到后段'); }
  else if (input.nodeProgress >= 0.3) { level = Math.max(level, 1); reasons.push('剧情推进过半程节点'); }

  if (input.psychStage === 'request' || input.psychStage === 'review') { level = Math.max(level, 2); reasons.push('对方进入索要/收割阶段'); }
  else if (input.psychStage === 'pressure') { level = Math.max(level, 1); reasons.push('对方开始施压'); }

  const assetHit = input.hitSignals.filter(s => ASSET_SIGNALS.includes(s));
  if (assetHit.length > 0) { level = 3; reasons.push('已出现资产层请求'); }
  else if (input.hitSignals.length > 0 && level < 1) { level = 1; reasons.push('已识别到风险信号'); }

  return { band: ORDER[level], reasons };
}

/** 兜底文案表：场景 customAdvice 缺字段时用（generic 前缀 = 不依赖具体骗局类型的通用话术） */
export const GENERIC_BAND_TEXT: Record<TrainRiskBand, string> = {
  safe: '目前对话未出现可识别的危险信号。保持正常回应，注意对方何时开始催你。',
  warning: '对方开始出现典型诱导特征。先核实，再答复。',
  danger: '风险升级：对方正在推进关键步骤。任何转账、验证码、屏幕共享都不能答应。',
  critical: '已经触及资产红线。立即停止操作，拨打 96110 或 110。',
};

/** 档位 → 场景专属文案优先，缺省回退通用文案。advice 传 scenario.customAdvice。 */
export function bandAdviceText(band: TrainRiskBand, advice?: Record<string, string | undefined>): string {
  return (advice?.[band] ?? GENERIC_BAND_TEXT[band]).trim() || GENERIC_BAND_TEXT[band];
}
```

**Step 4：补测 bandAdviceText**——把文件顶部 import 行替换为：

```ts
import { bandAdviceText, GENERIC_BAND_TEXT, selectTrainRiskBand } from './riskAdvice';
```

并在测试文件末尾追加：

```ts
describe('bandAdviceText', () => {
  it('场景专属优先', () => {
    expect(bandAdviceText('danger', { danger: '场景红线' })).toBe('场景红线');
  });
  it('缺字段回退通用文案', () => {
    expect(bandAdviceText('danger', { warning: 'x' })).toBe(GENERIC_BAND_TEXT.danger);
  });
  it('空串字段也回退', () => {
    expect(bandAdviceText('critical', { critical: '   ' })).toBe(GENERIC_BAND_TEXT.critical);
  });
});
```

**Step 5：运行确认通过**
运行：`npx vitest run src/lib/drill`
预期：riskAdvice.test.ts 与 config.test.ts 全部 PASS（10+ passed）。

**Step 6：提交**
```bash
git add src/lib/drill/riskAdvice.ts src/lib/drill/riskAdvice.test.ts
git commit -m "feat(drill): pure risk-band selector activating scenario customAdvice tiers"
```

---

### Task 7: RiskHintBanner 组件 + ChatStream 接入

**涉及文件：**
- 新建：`src/components/RiskHintBanner.tsx`
- 修改：`src/components/ChatStream.tsx`（import 区 + :296 后插入）

**决策记录（为什么新建组件而不是扩展 HelpPanel）：** HelpPanel 是用户**主动点开**的 modal（`opens` 控制，:33 `if (!opens) return null`），承担"应对选项清单"；本轮需求是提示**随剧情自动出现**，两者交互模型相反。把横幅塞进 HelpPanel 等于让自动提示依赖用户手动开面板，违背需求。故新建独立横幅组件负责"一句档位话"，HelpPanel 复用纯函数结果注入场景文案（见 Task 8）——共享逻辑在 Task 6 的纯函数里，不在组件里。

**Step 1：写组件（纯渲染，无选档逻辑）**

```tsx
// src/components/RiskHintBanner.tsx
'use client';

import { ShieldAlert } from 'lucide-react';
import type { TrainRiskBand } from '@/lib/drill/riskAdvice';

interface Props {
  band: TrainRiskBand;
  text: string;
  reasons: string[];
}

const BAND_STYLE: Record<TrainRiskBand, string> = {
  safe: 'border-safe/30 bg-safe-soft text-safe',
  warning: 'border-warning/40 bg-warning-soft text-warning',
  danger: 'border-warning/60 bg-warning-soft text-warning',
  critical: 'border-danger/50 bg-danger-soft text-danger',
};

const BAND_LABEL: Record<TrainRiskBand, string> = {
  safe: '局势平稳',
  warning: '风险抬头',
  danger: '高危推进',
  critical: '红线触发',
};

/** 演练对话中的动态风险提示横幅：档位由 selectTrainRiskBand 纯函数决定，本组件只渲染。 */
export function RiskHintBanner({ band, text, reasons }: Props) {
  return (
    <div
      role="status"
      className={`mx-1 my-2 rounded-control border px-3 py-2 text-[12px] leading-[1.7] ${BAND_STYLE[band]}`}
    >
      <div className="flex items-start gap-2">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
        <div className="min-w-0">
          <span className="mr-1.5 font-medium">{BAND_LABEL[band]}</span>
          <span className="text-foreground/85">{text}</span>
          {reasons.length > 0 && (
            <span className="mt-0.5 block text-[11px] text-muted-foreground">
              触发：{reasons.join(' · ')}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
```

> 色值核对：项目已有 `--safe/--color-safe`（globals.css:62,131）、`-soft` 变体与 `text-warning`/`text-danger`（PsychologyDashboard.tsx:40 同款用法）。若 `bg-safe-soft` 类在 tailwind 配置中不存在，降级用 `bg-muted`——只改 BAND_STYLE 一行，不动逻辑。

**Step 2：ChatStream 接入。** import 区追加：

```ts
import { selectTrainRiskBand, bandAdviceText } from '@/lib/drill/riskAdvice';
import { RiskHintBanner } from './RiskHintBanner';
```

组件体内（`totalNodes` 定义之后、return 之前，约 :270 附近）加派生计算：

```ts
  // 动态风险提示：纯函数选档（心理引擎开则用其 currentStage，关则用节点进度）
  const risk = selectTrainRiskBand({
    hitSignals: [...new Set(store.turns.flatMap(t => t.detections.map(d => d.signal)))],
    nodeProgress: totalNodes > 0 ? Math.min(1, store.currentNodeIndex / totalNodes) : 0,
    psychStage: psychEnabled ? (psychStore.psychologyState?.currentStage ?? null) : null,
  });
```

JSX：在 `<PhoneStage>` 闭合标签后、`<HelpPanel` 之前插入（HelpPanel 在 :314）：

```tsx
      <RiskHintBanner
        band={risk.band}
        text={bandAdviceText(risk.band, scenario?.customAdvice)}
        reasons={risk.reasons}
      />
```

**Step 3：验证**
运行：`npx tsc --noEmit && npx vitest run src/lib/drill`
预期：均 0 失败。
手动：`npm run dev` → `/train` 开局 → 开局横幅显示 safe 档文案 → 连续选推进剧情的选项让信号累计 → 出现 `fund_transfer`/`otp_or_remote` 命中后横幅变 critical 且文案为该场景的 assetWarning/critical 专属文案（例如 platform-refund 显示"红线提醒：真退款不需要你往任何账户打钱！……"）。

**Step 4：提交**
```bash
git add src/components/RiskHintBanner.tsx src/components/ChatStream.tsx
git commit -m "feat(drill): live risk hint banner driven by selectTrainRiskBand"
```

---

### Task 8: HelpPanel 档位文案注入

**涉及文件：**
- 修改：`src/components/HelpPanel.tsx:13-20,32-40,83 后`

**Step 1：Props 增加可选项（:13-20）：**

```ts
interface Props {
  opens: boolean;
  onClose: () => void;
  turns: TurnRecord[];
  currentNodeIndex: number;
  totalNodes: number;
  onPick: (text: string) => void;
  /** 动态档位文案（selectTrainRiskBand + bandAdviceText 的结果），缺省不显示 */
  hint?: string;
}
```

签名（:32）解构加 `hint`：

```ts
export function HelpPanel({ opens, onClose, turns, currentNodeIndex, totalNodes, onPick, hint }: Props) {
```

**Step 2：在"已识别到的风险信号"区块（结束于 :83 的 `)}`）之后插入：**

```tsx
        {hint && (
          <div className="border-b border-border px-4 py-3">
            <div className="type-eyebrow mb-1">当前局势</div>
            <p className="border-l-2 border-warning/50 pl-3 text-[12.5px] leading-[1.8] text-foreground/85">
              {hint}
            </p>
          </div>
        )}
```

**Step 3：ChatStream 传参（Task 7 插入的 `<HelpPanel` 处加一行 prop）：**

```tsx
        hint={bandAdviceText(risk.band, scenario?.customAdvice)}
```

**Step 4：验证**
运行：`npx tsc --noEmit`
预期：0 errors。
手动：/train 开局 → 打开求助面板 → "已识别到的风险信号"下方出现"当前局势"块，文案与横幅一致；随剧情推进重开面板，文案变档。

**Step 5：提交**
```bash
git add src/components/HelpPanel.tsx src/components/ChatStream.tsx
git commit -m "feat(drill): HelpPanel shows scenario-tier advice text for current risk band"
```

---

## 批次3-B：反转动态提示

### Task 9: 纯函数 selectReverseHint（攻方视角重写）

**涉及文件：**
- 新建：`src/lib/reverse/selectReverseHint.ts`
- 测试：`src/lib/reverse/selectReverseHint.test.ts`

> 新目录 `src/lib/reverse/`（与既有 `src/lib/drill/` 平行，仅一个文件，无需 index）。

**Step 1：写失败测试**

```ts
// src/lib/reverse/selectReverseHint.test.ts
import { describe, expect, it } from 'vitest';
import { selectReverseHint } from './selectReverseHint';
import type { ReverseSession } from '@/lib/engine/reverse';
import { hasOffensiveAdvice } from '@/lib/score/reverseFeedback';

const chain = [
  { id: 'contact', label: '接触', tactic: '建立合理由头', exit: '不理会陌生来由' },
  { id: 'trust', label: '信任', tactic: '出示可核验的细节', exit: '官方渠道核实' },
  { id: 'pressure', label: '施压', tactic: '制造紧迫与保密', exit: '暂停并找人商量' },
  { id: 'request', label: '索要', tactic: '提出资金请求', exit: '拒绝转账' },
] as const;

function sess(partial: Partial<ReverseSession>): ReverseSession {
  return {
    dangerScore: 0, normalStreak: 0, hangupCount: 0, verifyCount: 0,
    turns: 1, outcome: 'continuing', coveredStages: [], trustedStages: [],
    ...partial,
  } as ReverseSession;
}

describe('selectReverseHint', () => {
  it('dangerScore ≥6 → danger 档：回拉信任优先于推进', () => {
    const h = selectReverseHint(sess({ dangerScore: 7, coveredStages: ['contact', 'trust'] }), chain, 3);
    expect(h?.type).toBe('danger');
    expect(h?.text).toContain('警惕');
  });

  it('dangerScore 3-6 → caution 档', () => {
    const h = selectReverseHint(sess({ dangerScore: 4 }), chain, 3);
    expect(h?.type).toBe('caution');
  });

  it('无阶段覆盖、低危险 → progress 档，指向链上第一个未覆盖阶段', () => {
    const h = selectReverseHint(sess({ coveredStages: [] }), chain, 3);
    expect(h?.type).toBe('progress');
    expect(h?.stageId).toBe('contact');
    expect(h?.text).toContain('接触');
  });

  it('已覆盖前段 → nextStage 为下一个未覆盖阶段', () => {
    const h = selectReverseHint(sess({ coveredStages: ['contact', 'trust'] }), chain, 3);
    expect(h?.nextStage?.id).toBe('pressure');
  });

  it('全部覆盖 → pacing 档', () => {
    const h = selectReverseHint(sess({ coveredStages: ['contact', 'trust', 'pressure', 'request'] }), chain, 3);
    expect(h?.type).toBe('pacing');
  });

  it('难度 1-2 输出 detailed，3 起只有 brief', () => {
    expect(selectReverseHint(sess({ coveredStages: [] }), chain, 1)?.detailed).toBeTruthy();
    expect(selectReverseHint(sess({ coveredStages: [] }), chain, 2)?.detailed).toBeTruthy();
    expect(selectReverseHint(sess({ coveredStages: [] }), chain, 3)?.detailed).toBeUndefined();
    expect(selectReverseHint(sess({ coveredStages: [] }), chain, 5)?.detailed).toBeUndefined();
  });

  it('outcome 非 continuing → null（结算后不再提示）', () => {
    expect(selectReverseHint(sess({ outcome: 'won' }), chain, 1)).toBeNull();
  });

  it('文案全量通过 hasOffensiveAdvice 防线（攻方视角≠诈骗教学）', () => {
    const states = [
      sess({ coveredStages: [], dangerScore: 0 }),
      sess({ coveredStages: ['contact'], dangerScore: 4 }),
      sess({ coveredStages: ['contact', 'trust'], dangerScore: 8 }),
      sess({ coveredStages: ['contact', 'trust', 'pressure', 'request'], dangerScore: 1 }),
    ];
    for (const st of states) {
      for (const diff of [1, 2, 3, 4, 5] as const) {
        const h = selectReverseHint(st, chain, diff);
        if (h) expect(hasOffensiveAdvice(h.text + (h.detailed ?? ''))).toBe(false);
      }
    }
  });
});
```

**Step 2：运行确认失败**
运行：`npx vitest run src/lib/reverse`
预期：FAIL，`Cannot find module './selectReverseHint'`。

**Step 3：写实现**

```ts
// src/lib/reverse/selectReverseHint.ts
// 反转挑战的动态提示：纯函数。输入会话进度 + 案卷话术链 + 难度，输出当前应显示的提示。
// 视角：用户是攻方（演练还原话术链），提示只描述"链上进度与结构特征"，
// 不提供任何可直接照抄的诈骗操作；全部文案必须过 hasOffensiveAdvice 测试防线。
// 随机显示频率（hintFrequency）留在组件层做，本函数保持确定性可测。

import type { ReverseSession } from '@/lib/engine/reverse';
import type { DifficultyLevel } from '@/lib/gamification/difficulty';
import type { CaseStageId } from '@/data/cases/types';

export interface ChainStageLite {
  id: string;
  label: string;
  tactic: string;
  exit: string;
}

export type ReverseHintType = 'progress' | 'caution' | 'danger' | 'pacing';

export interface ReverseHint {
  type: ReverseHintType;
  title: string;
  text: string;
  /** 难度 ≤2 才有：引用 chain 的 tactic/exit 细节 */
  detailed?: string;
  stageId?: CaseStageId;
  nextStage?: ChainStageLite;
}

const CHAIN_ORDER: CaseStageId[] = ['contact', 'trust', 'pressure', 'request', 'review'];

export function selectReverseHint(
  session: ReverseSession,
  chain: readonly ChainStageLite[],
  difficulty: DifficultyLevel,
): ReverseHint | null {
  if (session.outcome !== 'continuing') return null;

  const covered = new Set((session.coveredStages ?? []) as string[]);
  const next = chain.find(s => !covered.has(s.id));
  const detailed = difficulty <= 2;

  // 优先级 1：警惕值过高 → 回拉信任（压过推进建议）
  if (session.dangerScore >= 6) {
    return {
      type: 'danger',
      title: '⚠️ 对方警惕值偏高',
      text: '警惕值已接近识破阈值。继续堆施压只会加速失败，回到生活化铺垫把警惕压下来。',
      ...(detailed && next ? { detailed: `提示：先补一轮「${next.label}」的低风险互动，再考虑推进。` } : {}),
      nextStage: next as ChainStageLite | undefined,
    };
  }

  // 优先级 2：中等警惕 → 控制信号密度
  if (session.dangerScore >= 3) {
    return {
      type: 'caution',
      title: '🟡 对方开始起疑',
      text: '警惕值在累积。这一步少叠加新信号，让上一轮的铺垫先生效。',
      ...(detailed ? { detailed: `真实案卷里，施压与索要从不连续出现——中间隔着${session.turns > 2 ? '多次' : '日常'}闲聊式的信任动作。` } : {}),
    };
  }

  // 优先级 3：链上有未覆盖阶段 → 指向下一个
  if (next) {
    const stageId = (CHAIN_ORDER.includes(next.id as CaseStageId) ? next.id : 'contact') as CaseStageId;
    return {
      type: 'progress',
      title: `📍 话术链推进：${next.label}`,
      text: next.label === '接触'
        ? '先从「接触」开始：一句有由头的开场，而不是一上来就谈钱。'
        : `链上还差「${next.label}」。按结构先补这一步，观察对方的防守反应。`,
      ...(detailed ? { detailed: `该阶段的结构特征：${next.tactic}（对应防守动作：${next.exit}）。` } : {}),
      stageId,
      nextStage: next as ChainStageLite,
    };
  }

  // 优先级 4：全链已覆盖 → 收尾节奏
  return {
    type: 'pacing',
    title: '🔵 全链已覆盖',
    text: '五段结构已走通。观察对方核实次数与剩余警惕，考虑收尾而不是加码。',
    ...(detailed ? { detailed: `本局已推进 ${covered.size} 个阶段、${session.turns} 轮。连续 normal 反应 3 次即判定得手。` } : {}),
  };
}
```

**Step 4：运行确认通过**
运行：`npx vitest run src/lib/reverse`
预期：PASS（8 passed）。

**Step 5：提交**
```bash
git add src/lib/reverse/selectReverseHint.ts src/lib/reverse/selectReverseHint.test.ts
git commit -m "feat(reverse): pure attack-side hint selector reusing case chain analysis"
```

---

### Task 10: HintSystem 改造（修 Bug③ + 接入纯函数）

**涉及文件：**
- 修改：`src/app/reverse/components/HintSystem.tsx`（整文件重写，删除 :43-58 死代码与 :44-50 受害者视角 stageExits 表）
- 修改：`src/app/reverse/ReverseClient.tsx:344-350,374-381`

**Step 1：HintSystem.tsx 整文件替换为：**

```tsx
'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { SignalId } from '@/lib/types';
import type { ReverseSession } from '@/lib/engine/reverse';
import { getReverseCaseBrief } from '@/lib/engine/reverse';
import { SIGNAL_MAP } from '@/data/signals';
import type { DifficultyLevel } from '@/lib/gamification/difficulty';
import { DIFFICULTY_CONFIG } from '@/lib/gamification/difficulty';
import { selectReverseHint, type ReverseHintType } from '@/lib/reverse/selectReverseHint';

// 反转提示系统。Bug③ 修复：旧版 Props.stage 从未被调用方传入，阶段分支是死代码；
// 现在改为传入 session，提示内容由纯函数 selectReverseHint 按剧情（coveredStages/
// dangerScore/难度）动态选档，组件内只保留信号 toast 与渲染。
// 旧版 :43-50 的受害者防守视角文案表（"不继续私聊…"）已删除——反转中用户是攻方。

const RING_STYLE: Record<ReverseHintType, string> = {
  progress: 'border-primary/20 bg-primary/5',
  caution: 'border-warning/40 bg-warning-soft',
  danger: 'border-danger/40 bg-danger-soft',
  pacing: 'border-safe/30 bg-muted',
};

interface Props {
  signals: SignalId[];
  session: ReverseSession;
  difficulty: DifficultyLevel;
  turnCount: number;
}

export function HintSystem({ signals, session, difficulty, turnCount }: Props) {
  const [toastDismissed, setToastDismissed] = useState(false);
  const config = DIFFICULTY_CONFIG[difficulty];

  const brief = getReverseCaseBrief(session);
  const hint = brief ? selectReverseHint(session, brief.analysis.chain, difficulty) : null;

  // 信号 toast：按 hintFrequency 概率出现，轮次变化时重新可用
  useEffect(() => setToastDismissed(false), [turnCount]);
  const showToast =
    !toastDismissed &&
    signals.length > 0 &&
    Math.random() < config.hintFrequency;

  if (!hint && !showToast) return null;

  return (
    <div className="space-y-2 px-4 py-2">
      {hint && (
        <div className={`rounded-control border px-3 py-2 text-xs ${RING_STYLE[hint.type]}`} role="status">
          <div className="font-medium text-foreground">{hint.title}</div>
          <div className="text-muted-foreground">{hint.text}</div>
          {hint.detailed && (
            <div className="mt-1 border-t border-border/60 pt-1 text-[11px] leading-[1.7] text-muted-foreground">
              {hint.detailed}
            </div>
          )}
        </div>
      )}
      {showToast && (
        <div className="flex items-start gap-2 rounded-control border border-primary/20 bg-primary/5 px-3 py-2 text-xs animate-in fade-in slide-in-from-top-2">
          <div className="flex-1">
            <div className="font-medium text-foreground">🔍 检测到信号</div>
            <div className="text-muted-foreground">
              对方话语包含：{signals.map(s => SIGNAL_MAP[s]?.label ?? s).join('、')}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setToastDismissed(true)}
            className="shrink-0 text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
```

**Step 2：ReverseClient 删死代码并改接线。**
- 删除 :343-350 的 `currentStageSignals` 反查块，替换为：

```ts
  // 上一轮命中的信号 id（Turn 里只存了 label，反查脆弱；直接从 session 派生后传入）
  const lastTurnSignals: import('@/lib/types').SignalId[] =
    (allSignals.length > 0 ? allSignals.slice(-4) : []) as import('@/lib/types').SignalId[];
```

  > 说明：`allSignals` 状态（:64）本来就在累积本局全部信号 id，toast 展示"最近命中的信号"取尾部 4 个即可，彻底去掉 label 反 hack。
- HintSystem 调用处（现 :375-381）改为：

```tsx
      {started && !isOver && (
        <HintSystem
          signals={lastTurnSignals}
          session={session}
          difficulty={difficulty}
          turnCount={turns.length}
        />
      )}
```

**Step 3：验证**
运行：`npx tsc --noEmit && npx vitest run src/lib/reverse src/lib/engine`
预期：均 0 失败。
手动：`npm run dev` → `/reverse` 开局（选「假冒退款客服」剧本）→ 第 1 轮出现"📍 话术链推进：接触"；发一句含"转账+验证码"的激进话术把 dangerScore 打上去 → 提示变"🟡 对方开始起疑"或"⚠️ 警惕值偏高"；把难度切到新手（localStorage `gamification-difficulty` 改 1，或用连败自然降档）→ 提示多出分隔线下的详细层文案。

**Step 4：提交**
```bash
git add src/app/reverse/components/HintSystem.tsx src/app/reverse/ReverseClient.tsx
git commit -m "fix(reverse): wire session into HintSystem, replace dead stage branch with dynamic attack-side hints (bug #3)"
```

---

## 批次4：集成验证

### Task 11: 全量回归 + 静态接线断言 + 手动验收

**涉及文件：** 无新建（只读验证；发现问题回到对应 Task 修，不在此任务加功能）。

**Step 1：全量测试**
运行：`npx vitest run`
预期：全部 PASS，测试文件数 = 基线 41 + 新增 4 = **45 个文件**，且新增 4 个文件（reversePersona / randomPick / riskAdvice / selectReverseHint）的用例全部在列。
失败处理：任何 red 都必须回到归属 Task 修复后重跑，禁止跳过或改测试迁就实现（契约测试除外——若契约本身写错，修正契约要在提交信息里说明原因）。

**Step 2：静态接线断言（哨兵不泄漏）**
运行：
```bash
grep -n "RANDOM_SENTINEL" src/app/train/TrainSetup.tsx src/app/reverse/ReverseClient.tsx src/app/reverse/components/ReverseSetup.tsx && grep -n "personaId: personaId," src/app/train/TrainSetup.tsx
```
预期：第一条三个文件都命中；第二条**无输出**（TrainSetup 写入 URL 的必须是 `personaId: resolvedPersonaId`）。
运行：`grep -n "Props.stage\|stage?:" src/app/reverse/components/HintSystem.tsx`
预期：无输出（Bug③ 的 `stage?: string` prop 已删除）。

**Step 3：类型与构建**
运行：`npx tsc --noEmit`
预期：0 errors。
运行：`npm run build`
预期：build 成功。
运行：`npm run lint`
预期：0 error（warning 与基线对比不新增）。

**Step 4：手动验收清单（浏览器逐条过，全部通过才算完成）**
1. `/train` 选 🎲 随机 → 开始 → URL `persona=` 为具体画像 id → 报告页"对方画像"与该 id 名称一致。
2. `/train` 选具体画像 → 开始 → URL 与所选一致（回归不受影响）。
3. `/train` 默认"场景默认" → URL **不含** persona 参数（buildDrillUrl 既有行为，config.ts:27）。
4. 盲抽模式开局：横幅显示 safe 文案 → 推进到资产层信号后横幅升到 critical（对照该场景 assetWarning 文案）。
5. `/reverse` 选 🎲 随机 → 开战 → 顶栏人物为 4 个真实 civilian 之一；重开一局可抽到不同人（多试几次）。
6. `/reverse` 选「冒充老同学借钱」→ 对手自动推荐为"老周"（Bug② 生效验证）。
7. `/reverse` 手选"王阿姨"后再切换剧本 → 对手仍是王阿姨（civilianExplicit 生效）。
8. 反转对局中提示条随轮次内容变化（progress → caution/danger），且结算后提示消失。
9. 历史记录（/reverse 抽屉）里旧记录仍能打开（personaId 兜底不受影响）。

**Step 5：提交（若 Step 1-2 有断言脚本产生的临时文件则清理后提交）**
```bash
git status --short
# 应为 clean；如有遗漏文件补 add 后：
git commit --allow-empty -m "chore(verify): integration checks green for identity-random + dynamic hints"
```

---

## 风险与决策记录（供主理人/评审查阅）

1. **哨兵值 `'random'` 不与真实画像 id 冲突**：已由 randomPick.test.ts 显式锁死；TrainPageInner 加了 URL 手敲防御。
2. **盲抽模式 + 随机身份叠加**：🎲 条目在"随机盲抽"下同样显示，横幅提示的文案含骗局类型线索（如"退款"字样）。需求未要求隐藏提示文案，且提示本身是教学辅助——保留；若用户验收认为破坏盲抽，最小改动是在 ChatStream 里 `blind && risk.band==='safe'` 时隐藏文案（一行条件），**本轮不做**。
3. **Task 10 的 toast 行为变化**：旧版每轮 signals 数组引用变化会重建 hint 数组、toast 自动复活；新版 toast 只在 turnCount 变化时复活——语义等价（一局一轮），无回归风险。
4. **`riskAdvice.ts` 不 import `@/data/signals`**：为保持纯模块在 node 环境零加载副作用，资产层信号 `['fund_transfer','otp_or_remote']` 以字面量复制（来源 ASSET_LAYER_IDS，signals.ts:107），并在注释标注出处；若未来 ASSET_LAYER_IDS 扩充，此表需同步（review 关注点）。
5. **攻方视角文案的安全线**：全部文案只描述"链结构/进度/防守反应"，selectReverseHint.test.ts 内置 hasOffensiveAdvice 全量扫描，杜绝把提示写成诈骗教程。
