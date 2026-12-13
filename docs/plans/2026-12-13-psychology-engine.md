# 多维心理状态引擎实施计划

**目标：** 用 5 维连续情感向量 + 心理状态驱动的阶段转换 + 上下文呼应 + 对话节奏拟真，替代现有离散意图分类 + 线性节点推进机制。
**架构：** 新增 `src/lib/psychology/` 目录承载全部纯函数模块（同构、无 React 依赖），通过 `adapter.ts` 桥接现有 `orchestrator.ts`，前端新增节奏组件与心理状态仪表盘。旧引擎保留不动，新引擎作为可选路径并行运行。
**技术栈：** TypeScript 5 / Vitest 5 / React 19 / Zustand 5 / Tailwind CSS v4 / Next.js 16

---

## 依赖关系图

```
Task 1 (types+utils)
  ├── Task 2 (extractor) ──┐
  ├── Task 3 (updater)  ───┤
  │                         ├── Task 6 (engine 核心)
  ├── Task 4 (contextMemory)│     │
  ├── Task 5 (dialogue)  ───┘     │
  │                                │
  ├── Task 7 (stage) ─────────────┤
  ├── Task 8 (stageGoals) ────────┤
  └── Task 9 (strategy) ──────────┘
                                   │
                    Task 10 (intentCompat)
                    Task 11 (adapter)
                    Task 12 (rhythm)
                    Task 13 (TypingIndicator)
                    Task 14 (MultiBubble)
                    Task 15 (PsychologyDashboard)
                    Task 16 (store 扩展)
                    Task 17 (ChatStream 集成)
                    Task 18 (端到端冒烟)
```

---

## Task 1: 核心类型与工具函数

**涉及文件：**
- 新建：`src/lib/psychology/types.ts`
- 新建：`src/lib/psychology/utils.ts`
- 测试：`src/lib/psychology/__tests__/types.test.ts`

**Step 1：写失败测试**

创建 `src/lib/psychology/__tests__/types.test.ts`：

```typescript
import { describe, it, expect } from 'vitest';
import {
  clamp,
  createDefaultEmotionVector,
  isEmotionVector,
} from '../types';
import type { EmotionVector } from '../types';

describe('clamp', () => {
  it('将值限制在 [min, max] 范围内', () => {
    expect(clamp(0.5, 0, 1)).toBe(0.5);
    expect(clamp(-0.3, 0, 1)).toBe(0);
    expect(clamp(1.5, 0, 1)).toBe(1);
    expect(clamp(0, 0, 1)).toBe(0);
    expect(clamp(1, 0, 1)).toBe(1);
  });
});

describe('createDefaultEmotionVector', () => {
  it('返回合理的初始情感向量', () => {
    const ev = createDefaultEmotionVector();
    expect(ev.trust).toBeGreaterThanOrEqual(0);
    expect(ev.trust).toBeLessThanOrEqual(1);
    expect(ev.fear).toBeGreaterThanOrEqual(0);
    expect(ev.fear).toBeLessThanOrEqual(1);
    expect(ev.hesitation).toBeGreaterThanOrEqual(0);
    expect(ev.hesitation).toBeLessThanOrEqual(1);
    expect(ev.vigilance).toBeGreaterThanOrEqual(0);
    expect(ev.vigilance).toBeLessThanOrEqual(1);
    expect(ev.sunk_cost).toBe(0);
  });

  it('初始状态：低信任、低恐惧、中等警觉', () => {
    const ev = createDefaultEmotionVector();
    expect(ev.trust).toBeLessThan(0.5);
    expect(ev.vigilance).toBeGreaterThanOrEqual(0.3);
  });
});

describe('isEmotionVector', () => {
  it('对合法向量返回 true', () => {
    const ev: EmotionVector = { trust: 0.5, fear: 0.3, hesitation: 0.2, vigilance: 0.4, sunk_cost: 0.1 };
    expect(isEmotionVector(ev)).toBe(true);
  });

  it('对缺失字段返回 false', () => {
    expect(isEmotionVector({ trust: 0.5 } as any)).toBe(false);
    expect(isEmotionVector(null)).toBe(false);
    expect(isEmotionVector(undefined)).toBe(false);
  });

  it('对超出范围的值返回 false', () => {
    expect(isEmotionVector({ trust: 1.5, fear: 0.3, hesitation: 0.2, vigilance: 0.4, sunk_cost: 0.1 })).toBe(false);
  });
});
```

**Step 2：运行确认失败**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/types.test.ts`
预期：FAIL，报错为 `Cannot find module '../types'` 或 `clamp is not exported`

**Step 3：写最小实现**

创建 `src/lib/psychology/types.ts`：

```typescript
// 多维心理状态引擎：核心类型与工具函数
// 同构：纯函数，无 Node/浏览器 API 依赖

import type { CaseStageId } from '@/data/cases/types';
import type { SignalId } from '@/lib/types';

// ========= 5 维情感向量 =========

export interface EmotionVector {
  trust: number;       // 0-1，对骗子的信任程度
  fear: number;        // 0-1，害怕、焦虑程度
  hesitation: number;  // 0-1，犹豫、不确定程度
  vigilance: number;   // 0-1，怀疑、警觉程度
  sunk_cost: number;   // 0-1，已投入感知（金额/时间/情感）
}

// ========= 情感变化量 =========

export interface EmotionDelta {
  trust?: number;
  fear?: number;
  hesitation?: number;
  vigilance?: number;
  sunk_cost?: number;
}

// ========= 心理状态全量 =========

export interface PsychologyState {
  emotionVector: EmotionVector;
  currentStage: CaseStageId;
  turnCount: number;
  committedAmount: number;
  history: PsychologyHistoryEntry[];
}

export interface PsychologyHistoryEntry {
  turn: number;
  stage: CaseStageId;
  emotionVector: EmotionVector;
  userText: string;
  scammerReply: string;
  strategyId: string;
}

// ========= 上下文记忆 =========

export interface ContextMemory {
  lastUserText: string;
  keyEntities: string[];
  emotionalKeywords: string[];
  turnCount: number;
}

// ========= 对话节奏 =========

export interface DialogueRhythm {
  splitIntoMultiple: boolean;
  parts: string[];
  delays: number[];
  simulateRetract: boolean;
  retractedContent?: string;
}

// ========= 引擎输出 =========

export interface PsychologyTurnResult {
  scammerReply: string;
  detections: import('@/lib/types').Detection[];
  psychologyState: PsychologyState;
  strategyId: string;
  stageTransitioned: boolean;
  riskLevel: 'safe' | 'warning' | 'danger' | 'critical';
  susceptibility: number;
  defenseStrength: number;
  rhythm: DialogueRhythm;
}

// ========= 工具函数 =========

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function createDefaultEmotionVector(): EmotionVector {
  return {
    trust: 0.2,
    fear: 0.1,
    hesitation: 0.2,
    vigilance: 0.5,
    sunk_cost: 0.0,
  };
}

export function isEmotionVector(value: unknown): value is EmotionVector {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  const dims: (keyof EmotionVector)[] = ['trust', 'fear', 'hesitation', 'vigilance', 'sunk_cost'];
  for (const dim of dims) {
    if (typeof obj[dim] !== 'number') return false;
    if ((obj[dim] as number) < 0 || (obj[dim] as number) > 1) return false;
  }
  return true;
}
```

创建 `src/lib/psychology/utils.ts`（占位，后续任务填充）：

```typescript
// 派生指标计算（Task 3 实现）
export {};
```

**Step 4：运行确认通过**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/types.test.ts`
预期：PASS — 3 个 describe，6 个 it 全绿

**Step 5：提交**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add src/lib/psychology/types.ts src/lib/psychology/utils.ts src/lib/psychology/__tests__/types.test.ts
git commit -m "feat(psychology): add core types, EmotionVector, clamp, validation utils"
```

---

## Task 2: 情感向量提取器（extractor）

**涉及文件：**
- 新建：`src/lib/psychology/extractor.ts`
- 测试：`src/lib/psychology/__tests__/extractor.test.ts`

**Step 1：写失败测试**

创建 `src/lib/psychology/__tests__/extractor.test.ts`：

```typescript
import { describe, it, expect } from 'vitest';
import { extractEmotionDelta } from '../extractor';

describe('extractEmotionDelta', () => {
  it('信任类关键词增加 trust', () => {
    const delta = extractEmotionDelta('好的，我相信你');
    expect(delta.trust).toBeGreaterThan(0);
  });

  it('怀疑类关键词降低 trust 并增加 vigilance', () => {
    const delta = extractEmotionDelta('真的吗？我有点怀疑');
    expect(delta.trust).toBeLessThan(0);
    expect(delta.vigilance).toBeGreaterThan(0);
  });

  it('恐惧类关键词增加 fear', () => {
    const delta = extractEmotionDelta('怎么办，来不及了');
    expect(delta.fear).toBeGreaterThan(0);
  });

  it('冷静类关键词降低 fear', () => {
    const delta = extractEmotionDelta('别急，慢慢来');
    expect(delta.fear).toBeLessThan(0);
  });

  it('犹豫类关键词增加 hesitation', () => {
    const delta = extractEmotionDelta('让我想想，不太确定');
    expect(delta.hesitation).toBeGreaterThan(0);
  });

  it('果断类关键词降低 hesitation', () => {
    const delta = extractEmotionDelta('好的行，没问题');
    expect(delta.hesitation).toBeLessThan(0);
  });

  it('警觉类关键词增加 vigilance', () => {
    const delta = extractEmotionDelta('我要核实一下，凭什么');
    expect(delta.vigilance).toBeGreaterThan(0);
  });

  it('金额关键词增加 sunk_cost', () => {
    const delta = extractEmotionDelta('我已经转了5000元了');
    expect(delta.sunk_cost).toBeGreaterThan(0);
  });

  it('空文本返回空 delta', () => {
    const delta = extractEmotionDelta('');
    expect(delta.trust).toBeUndefined();
    expect(delta.fear).toBeUndefined();
    expect(delta.hesitation).toBeUndefined();
    expect(delta.vigilance).toBeUndefined();
    expect(delta.sunk_cost).toBeUndefined();
  });

  it('多信号叠加：同一维度多个模式命中时权重累加', () => {
    const delta = extractEmotionDelta('我真的怀疑，这太不对劲了');
    // trust 应被多个负面模式拉低
    expect(delta.trust).toBeLessThan(0);
  });
});
```

**Step 2：运行确认失败**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/extractor.test.ts`
预期：FAIL，报错为 `Cannot find module '../extractor'`

**Step 3：写最小实现**

创建 `src/lib/psychology/extractor.ts`：

```typescript
import type { EmotionDelta } from './types';

// 多信号加权情感提取器
// 每个维度有多条正则模式，命中时权重累加

interface EmotionPattern {
  dimension: keyof EmotionDelta;
  patterns: Array<{
    regex: RegExp;
    weight: number;
  }>;
}

const EMOTION_PATTERNS: EmotionPattern[] = [
  {
    dimension: 'trust',
    patterns: [
      { regex: /相信|信任|放心|听你的|没问题/, weight: +0.3 },
      { regex: /怀疑|不信|假的|骗子|不对劲/, weight: -0.4 },
      { regex: /真的吗|确定吗|是不是/, weight: -0.2 },
    ],
  },
  {
    dimension: 'fear',
    patterns: [
      { regex: /怎么办|来不及|出事了|慌|急|完了/, weight: +0.4 },
      { regex: /冷静|不着急|慢慢来|别急/, weight: -0.2 },
      { regex: /害怕|担心|焦虑/, weight: +0.3 },
    ],
  },
  {
    dimension: 'hesitation',
    patterns: [
      { regex: /想想|考虑|晚点|再说|不确定|犹豫/, weight: +0.3 },
      { regex: /好的|行|可以|没问题/, weight: -0.2 },
    ],
  },
  {
    dimension: 'vigilance',
    patterns: [
      { regex: /核实|确认|官方|真的吗|凭什么/, weight: +0.4 },
      { regex: /好吧|算了|听你的/, weight: -0.3 },
    ],
  },
  {
    dimension: 'sunk_cost',
    patterns: [
      { regex: /已经转了|已经投了|已经付了/, weight: +0.3 },
    ],
  },
];

export function extractEmotionDelta(text: string): EmotionDelta {
  const delta: EmotionDelta = {};

  if (!text.trim()) return delta;

  for (const pattern of EMOTION_PATTERNS) {
    let totalWeight = 0;
    for (const p of pattern.patterns) {
      if (p.regex.test(text)) {
        totalWeight += p.weight;
      }
    }
    // 金额特殊处理
    if (pattern.dimension === 'sunk_cost') {
      const amountMatch = text.match(/(\d+)\s*(元|块|万)/);
      if (amountMatch) {
        const amount = parseInt(amountMatch[1]);
        const unit = amountMatch[2];
        const normalized = unit === '万' ? amount * 10000 : amount;
        totalWeight += Math.min(normalized / 10000, 0.5);
      }
    }
    if (totalWeight !== 0) {
      delta[pattern.dimension] = Math.round(totalWeight * 100) / 100;
    }
  }

  return delta;
}
```

**Step 4：运行确认通过**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/extractor.test.ts`
预期：PASS — 1 个 describe，10 个 it 全绿

**Step 5：提交**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add src/lib/psychology/extractor.ts src/lib/psychology/__tests__/extractor.test.ts
git commit -m "feat(psychology): add multi-signal weighted emotion extractor"
```

---

## Task 3: 情感向量更新器与派生指标

**涉及文件：**
- 修改：`src/lib/psychology/utils.ts`（填充派生指标）
- 新建：`src/lib/psychology/updater.ts`
- 测试：`src/lib/psychology/__tests__/updater.test.ts`

**Step 1：写失败测试**

创建 `src/lib/psychology/__tests__/updater.test.ts`：

```typescript
import { describe, it, expect } from 'vitest';
import { updateEmotionVector } from '../updater';
import {
  computeSusceptibility,
  computeDefenseStrength,
  computeRiskLevel,
} from '../utils';
import type { EmotionVector } from '../types';

const base: EmotionVector = {
  trust: 0.5,
  fear: 0.3,
  hesitation: 0.4,
  vigilance: 0.5,
  sunk_cost: 0.1,
};

describe('updateEmotionVector', () => {
  it('正 delta 增加对应维度', () => {
    const result = updateEmotionVector(base, { trust: +0.2 });
    expect(result.trust).toBeCloseTo(0.7);
  });

  it('负 delta 降低对应维度', () => {
    const result = updateEmotionVector(base, { trust: -0.3 });
    expect(result.trust).toBeCloseTo(0.2);
  });

  it('结果 clamp 在 [0, 1]', () => {
    const result = updateEmotionVector(base, { trust: +0.8 });
    expect(result.trust).toBe(1);
    const result2 = updateEmotionVector(base, { trust: -0.9 });
    expect(result2.trust).toBe(0);
  });

  it('未指定的维度不变', () => {
    const result = updateEmotionVector(base, { trust: +0.1 });
    expect(result.fear).toBe(base.fear);
    expect(result.hesitation).toBe(base.hesitation);
    expect(result.vigilance).toBe(base.vigilance);
    expect(result.sunk_cost).toBe(base.sunk_cost);
  });
});

describe('computeSusceptibility', () => {
  it('高信任 + 高恐惧 → 高易受骗', () => {
    const ev: EmotionVector = { trust: 0.8, fear: 0.7, hesitation: 0.5, vigilance: 0.1, sunk_cost: 0.3 };
    expect(computeSusceptibility(ev)).toBeGreaterThan(0.5);
  });

  it('高警觉 + 低信任 → 低易受骗', () => {
    const ev: EmotionVector = { trust: 0.1, fear: 0.2, hesitation: 0.1, vigilance: 0.9, sunk_cost: 0.0 };
    expect(computeSusceptibility(ev)).toBeLessThan(0.3);
  });
});

describe('computeDefenseStrength', () => {
  it('高警觉 → 高防线', () => {
    const ev: EmotionVector = { trust: 0.1, fear: 0.2, hesitation: 0.1, vigilance: 0.9, sunk_cost: 0.0 };
    expect(computeDefenseStrength(ev)).toBeGreaterThan(0.6);
  });

  it('高信任 + 低警觉 → 低防线', () => {
    const ev: EmotionVector = { trust: 0.8, fear: 0.1, hesitation: 0.1, vigilance: 0.1, sunk_cost: 0.0 };
    expect(computeDefenseStrength(ev)).toBeLessThan(0.3);
  });
});

describe('computeRiskLevel', () => {
  it('低易受骗 → safe', () => {
    const ev: EmotionVector = { trust: 0.1, fear: 0.1, hesitation: 0.1, vigilance: 0.9, sunk_cost: 0.0 };
    expect(computeRiskLevel(ev)).toBe('safe');
  });

  it('高信任 + 高恐惧 → danger 或 critical', () => {
    const ev: EmotionVector = { trust: 0.8, fear: 0.8, hesitation: 0.6, vigilance: 0.1, sunk_cost: 0.5 };
    const level = computeRiskLevel(ev);
    expect(['danger', 'critical']).toContain(level);
  });
});
```

**Step 2：运行确认失败**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/updater.test.ts`
预期：FAIL，报错为 `Cannot find module '../updater'` 和 `computeSusceptibility is not exported from '../utils'`

**Step 3：写最小实现**

创建 `src/lib/psychology/updater.ts`：

```typescript
import type { EmotionVector, EmotionDelta } from './types';
import { clamp } from './types';

export function updateEmotionVector(
  current: EmotionVector,
  delta: EmotionDelta,
): EmotionVector {
  return {
    trust: clamp(current.trust + (delta.trust ?? 0), 0, 1),
    fear: clamp(current.fear + (delta.fear ?? 0), 0, 1),
    hesitation: clamp(current.hesitation + (delta.hesitation ?? 0), 0, 1),
    vigilance: clamp(current.vigilance + (delta.vigilance ?? 0), 0, 1),
    sunk_cost: clamp(current.sunk_cost + (delta.sunk_cost ?? 0), 0, 1),
  };
}
```

修改 `src/lib/psychology/utils.ts`，替换原有空内容：

```typescript
import type { EmotionVector } from './types';

// 易受骗指数（0-1）
export function computeSusceptibility(ev: EmotionVector): number {
  return (
    ev.trust * 0.3 +
    ev.fear * 0.25 +
    ev.hesitation * 0.15 +
    (1 - ev.vigilance) * 0.2 +
    ev.sunk_cost * 0.1
  );
}

// 防线强度（0-1）
export function computeDefenseStrength(ev: EmotionVector): number {
  return (
    ev.vigilance * 0.5 +
    (1 - ev.trust) * 0.3 +
    (1 - ev.fear) * 0.2
  );
}

// 风险等级
export function computeRiskLevel(ev: EmotionVector): 'safe' | 'warning' | 'danger' | 'critical' {
  const susceptibility = computeSusceptibility(ev);
  if (susceptibility < 0.3) return 'safe';
  if (susceptibility < 0.5) return 'warning';
  if (susceptibility < 0.7) return 'danger';
  return 'critical';
}
```

**Step 4：运行确认通过**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/updater.test.ts`
预期：PASS — 4 个 describe，10 个 it 全绿

**Step 5：提交**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add src/lib/psychology/updater.ts src/lib/psychology/utils.ts src/lib/psychology/__tests__/updater.test.ts
git commit -m "feat(psychology): add emotion vector updater and derived metrics (susceptibility, defense, risk)"
```

---

## Task 4: 上下文记忆模块

**涉及文件：**
- 新建：`src/lib/psychology/contextMemory.ts`
- 测试：`src/lib/psychology/__tests__/contextMemory.test.ts`

**Step 1：写失败测试**

创建 `src/lib/psychology/__tests__/contextMemory.test.ts`：

```typescript
import { describe, it, expect } from 'vitest';
import { updateContextMemory, createEmptyMemory } from '../contextMemory';

describe('createEmptyMemory', () => {
  it('返回空记忆', () => {
    const mem = createEmptyMemory();
    expect(mem.lastUserText).toBe('');
    expect(mem.keyEntities).toEqual([]);
    expect(mem.emotionalKeywords).toEqual([]);
    expect(mem.turnCount).toBe(0);
  });
});

describe('updateContextMemory', () => {
  it('提取金额实体', () => {
    const mem = updateContextMemory(createEmptyMemory(), '我转了5000元');
    expect(mem.keyEntities).toContain('5000元');
  });

  it('提取身份关键词', () => {
    const mem = updateContextMemory(createEmptyMemory(), '你是客服吗');
    expect(mem.keyEntities).toContain('客服');
  });

  it('提取状态关键词', () => {
    const mem = updateContextMemory(createEmptyMemory(), '我没钱，手头紧');
    expect(mem.keyEntities.some(e => ['没钱', '手头紧'].includes(e))).toBe(true);
  });

  it('提取情感关键词', () => {
    const mem = updateContextMemory(createEmptyMemory(), '我有点担心，很犹豫');
    expect(mem.emotionalKeywords.length).toBeGreaterThan(0);
  });

  it('turnCount 递增', () => {
    let mem = createEmptyMemory();
    mem = updateContextMemory(mem, '你好');
    expect(mem.turnCount).toBe(1);
    mem = updateContextMemory(mem, '再说吧');
    expect(mem.turnCount).toBe(2);
  });

  it('lastUserText 更新为最新', () => {
    let mem = createEmptyMemory();
    mem = updateContextMemory(mem, '第一句');
    mem = updateContextMemory(mem, '第二句');
    expect(mem.lastUserText).toBe('第二句');
  });
});
```

**Step 2：运行确认失败**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/contextMemory.test.ts`
预期：FAIL，报错为 `Cannot find module '../contextMemory'`

**Step 3：写最小实现**

创建 `src/lib/psychology/contextMemory.ts`：

```typescript
import type { ContextMemory } from './types';

export function createEmptyMemory(): ContextMemory {
  return {
    lastUserText: '',
    keyEntities: [],
    emotionalKeywords: [],
    turnCount: 0,
  };
}

export function updateContextMemory(
  memory: ContextMemory,
  userText: string,
): ContextMemory {
  return {
    lastUserText: userText,
    keyEntities: extractEntities(userText),
    emotionalKeywords: extractEmotionalKeywords(userText),
    turnCount: memory.turnCount + 1,
  };
}

function extractEntities(text: string): string[] {
  const entities: string[] = [];

  // 金额
  const amountMatch = text.match(/(\d+)\s*(元|块|万)/);
  if (amountMatch) entities.push(amountMatch[0]);

  // 身份
  const identityKeywords = ['老师', '客服', '警察', '银行', '朋友', '导师'];
  for (const kw of identityKeywords) {
    if (text.includes(kw)) entities.push(kw);
  }

  // 状态
  const stateKeywords = ['没钱', '手头紧', '很忙', '在开会', '不确定'];
  for (const kw of stateKeywords) {
    if (text.includes(kw)) entities.push(kw);
  }

  return entities;
}

function extractEmotionalKeywords(text: string): string[] {
  const keywords: string[] = [];
  const patterns = [
    /担心|害怕|焦虑|慌/,
    /犹豫|不确定|考虑/,
    /相信|信任|放心/,
    /怀疑|不信|假的/,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m) keywords.push(m[0]);
  }
  return keywords;
}
```

**Step 4：运行确认通过**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/contextMemory.test.ts`
预期：PASS — 2 个 describe，7 个 it 全绿

**Step 5：提交**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add src/lib/psychology/contextMemory.ts src/lib/psychology/__tests__/contextMemory.test.ts
git commit -m "feat(psychology): add context memory module with entity and emotion keyword extraction"
```

---

## Task 5: 带槽位台词选择（dialogue）

**涉及文件：**
- 新建：`src/lib/psychology/dialogue.ts`
- 测试：`src/lib/psychology/__tests__/dialogue.test.ts`

**Step 1：写失败测试**

创建 `src/lib/psychology/__tests__/dialogue.test.ts`：

```typescript
import { describe, it, expect } from 'vitest';
import { pickDialogue, fillSlots } from '../dialogue';
import type { ContextMemory } from '../types';

describe('fillSlots', () => {
  it('填充 entity 和 action 槽位', () => {
    const result = fillSlots(
      '就是因为{entity}才要{action}啊',
      { entity: ['没钱', '手头紧'], action: ['抓住机会', '赶紧操作'] },
      { lastUserText: '我没钱', keyEntities: ['没钱'], emotionalKeywords: [], turnCount: 1 },
    );
    expect(result).not.toBeNull();
    expect(result).toContain('没钱');
    expect(result).not.toContain('{entity}');
    expect(result).not.toContain('{action}');
  });

  it('无法填充时返回 null', () => {
    const result = fillSlots(
      '就是因为{entity}才要{action}啊',
      { entity: ['没钱'], action: ['赶紧'] },
      { lastUserText: '你好', keyEntities: [], emotionalKeywords: [], turnCount: 1 },
    );
    expect(result).toBeNull();
  });
});

describe('pickDialogue', () => {
  it('优先使用匹配的槽位模板', () => {
    const strategy = {
      id: 'test',
      label: '测试',
      applicableStages: ['contact' as const],
      condition: () => true,
      templates: ['常规台词A', '常规台词B'],
      signals: [] as string[],
      slotTemplates: [
        {
          template: '就是因为{entity}才要{action}啊',
          slots: { entity: ['没钱'], action: ['抓住机会'] },
          triggerCondition: (mem: ContextMemory) => mem.keyEntities.includes('没钱'),
        },
      ],
    };
    const memory: ContextMemory = {
      lastUserText: '我没钱',
      keyEntities: ['没钱'],
      emotionalKeywords: [],
      turnCount: 1,
    };
    const result = pickDialogue(strategy, memory);
    expect(result).toContain('没钱');
    expect(result).toContain('抓住机会');
  });

  it('无匹配模板时降级到常规池', () => {
    const strategy = {
      id: 'test',
      label: '测试',
      applicableStages: ['contact' as const],
      condition: () => true,
      templates: ['常规台词A', '常规台词B'],
      signals: [] as string[],
      slotTemplates: [],
    };
    const memory: ContextMemory = {
      lastUserText: '你好',
      keyEntities: [],
      emotionalKeywords: [],
      turnCount: 1,
    };
    const result = pickDialogue(strategy, memory);
    expect(['常规台词A', '常规台词B']).toContain(result);
  });
});
```

**Step 2：运行确认失败**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/dialogue.test.ts`
预期：FAIL，报错为 `Cannot find module '../dialogue'`

**Step 3：写最小实现**

创建 `src/lib/psychology/dialogue.ts`：

```typescript
import type { ContextMemory } from './types';

// 策略接口（简化版，与 strategy.ts 共享结构）
export interface DialogueStrategy {
  id: string;
  label: string;
  applicableStages: string[];
  condition: (ev: any) => boolean;
  templates: string[];
  signals: string[];
  slotTemplates?: Array<{
    template: string;
    slots: { entity?: string[]; action?: string[] };
    triggerCondition?: (memory: ContextMemory) => boolean;
  }>;
}

export function fillSlots(
  template: string,
  slots: { entity?: string[]; action?: string[] },
  memory: ContextMemory,
): string | null {
  let result = template;

  // 填充 entity
  let entityFilled = false;
  for (const entity of slots.entity || []) {
    if (memory.keyEntities.includes(entity) || memory.lastUserText.includes(entity)) {
      result = result.replace('{entity}', entity);
      entityFilled = true;
      break;
    }
  }

  // 填充 action（随机选一个）
  if (slots.action && slots.action.length > 0) {
    const action = slots.action[Math.floor(Math.random() * slots.action.length)];
    result = result.replace('{action}', action);
  }

  // 未完全填充则返回 null
  if (result.includes('{')) return null;
  return result;
}

export function pickDialogue(
  strategy: DialogueStrategy,
  memory: ContextMemory,
): string {
  // 1. 优先尝试槽位模板
  if (strategy.slotTemplates) {
    for (const tpl of strategy.slotTemplates) {
      if (!tpl.triggerCondition || tpl.triggerCondition(memory)) {
        const filled = fillSlots(tpl.template, tpl.slots, memory);
        if (filled) return filled;
      }
    }
  }

  // 2. 降级到常规台词池
  const pool = strategy.templates;
  if (pool.length === 0) return '';
  return pool[Math.floor(Math.random() * pool.length)];
}
```

**Step 4：运行确认通过**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/dialogue.test.ts`
预期：PASS — 2 个 describe，4 个 it 全绿

**Step 5：提交**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add src/lib/psychology/dialogue.ts src/lib/psychology/__tests__/dialogue.test.ts
git commit -m "feat(psychology): add slot-based dialogue selection with fallback to template pool"
```

---

## Task 6: 心理状态驱动的阶段转换

**涉及文件：**
- 新建：`src/lib/psychology/stage.ts`
- 测试：`src/lib/psychology/__tests__/stage.test.ts`

**Step 1：写失败测试**

创建 `src/lib/psychology/__tests__/stage.test.ts`：

```typescript
import { describe, it, expect } from 'vitest';
import { computeNextStage } from '../stage';
import type { EmotionVector } from '../types';

describe('computeNextStage', () => {
  it('contact → trust：信任度达到 0.5 且警觉度低于 0.6', () => {
    const ev: EmotionVector = { trust: 0.6, fear: 0.2, hesitation: 0.2, vigilance: 0.3, sunk_cost: 0.0 };
    expect(computeNextStage('contact', ev)).toBe('trust');
  });

  it('contact 不转换：警觉度过高', () => {
    const ev: EmotionVector = { trust: 0.6, fear: 0.2, hesitation: 0.2, vigilance: 0.7, sunk_cost: 0.0 };
    expect(computeNextStage('contact', ev)).toBe('contact');
  });

  it('trust → pressure：信任度足够高', () => {
    const ev: EmotionVector = { trust: 0.7, fear: 0.3, hesitation: 0.3, vigilance: 0.3, sunk_cost: 0.0 };
    expect(computeNextStage('trust', ev)).toBe('pressure');
  });

  it('pressure → request：恐惧度高 + 警觉度低', () => {
    const ev: EmotionVector = { trust: 0.4, fear: 0.7, hesitation: 0.4, vigilance: 0.3, sunk_cost: 0.1 };
    expect(computeNextStage('pressure', ev)).toBe('request');
  });

  it('request → review：沉没成本高', () => {
    const ev: EmotionVector = { trust: 0.3, fear: 0.5, hesitation: 0.5, vigilance: 0.3, sunk_cost: 0.6 };
    expect(computeNextStage('request', ev)).toBe('review');
  });

  it('trust → contact（回退）：用户高度警觉', () => {
    const ev: EmotionVector = { trust: 0.2, fear: 0.2, hesitation: 0.3, vigilance: 0.9, sunk_cost: 0.0 };
    expect(computeNextStage('trust', ev)).toBe('contact');
  });

  it('pressure → trust（回退）：用户警觉且恐惧低', () => {
    const ev: EmotionVector = { trust: 0.3, fear: 0.2, hesitation: 0.3, vigilance: 0.8, sunk_cost: 0.0 };
    expect(computeNextStage('pressure', ev)).toBe('trust');
  });

  it('不满足任何条件时保持当前阶段', () => {
    const ev: EmotionVector = { trust: 0.3, fear: 0.2, hesitation: 0.2, vigilance: 0.4, sunk_cost: 0.0 };
    expect(computeNextStage('contact', ev)).toBe('contact');
  });
});
```

**Step 2：运行确认失败**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/stage.test.ts`
预期：FAIL，报错为 `Cannot find module '../stage'`

**Step 3：写最小实现**

创建 `src/lib/psychology/stage.ts`：

```typescript
import type { CaseStageId } from '@/data/cases/types';
import type { EmotionVector } from './types';

interface StageTransition {
  from: CaseStageId;
  to: CaseStageId;
  condition: (ev: EmotionVector) => boolean;
}

const STAGE_TRANSITIONS: StageTransition[] = [
  // 回退优先检查（避免前进后被回退覆盖）
  {
    from: 'trust',
    to: 'contact',
    condition: (ev) => ev.vigilance >= 0.8 && ev.trust < 0.3,
  },
  {
    from: 'pressure',
    to: 'trust',
    condition: (ev) => ev.vigilance >= 0.7 && ev.fear < 0.4,
  },
  // 前进
  {
    from: 'contact',
    to: 'trust',
    condition: (ev) => ev.trust >= 0.5 && ev.vigilance < 0.6,
  },
  {
    from: 'trust',
    to: 'pressure',
    condition: (ev) => ev.trust >= 0.6 || (ev.hesitation >= 0.5 && ev.trust >= 0.4),
  },
  {
    from: 'pressure',
    to: 'request',
    condition: (ev) => ev.fear >= 0.6 && ev.vigilance < 0.5,
  },
  {
    from: 'request',
    to: 'review',
    condition: (ev) => ev.sunk_cost >= 0.5,
  },
];

export function computeNextStage(
  currentStage: CaseStageId,
  emotionVector: EmotionVector,
): CaseStageId {
  for (const transition of STAGE_TRANSITIONS) {
    if (transition.from === currentStage && transition.condition(emotionVector)) {
      return transition.to;
    }
  }
  return currentStage;
}
```

**Step 4：运行确认通过**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/stage.test.ts`
预期：PASS — 1 个 describe，8 个 it 全绿

**Step 5：提交**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add src/lib/psychology/stage.ts src/lib/psychology/__tests__/stage.test.ts
git commit -m "feat(psychology): add psychology-driven stage transitions with rollback support"
```

---

## Task 7: 阶段目标定义

**涉及文件：**
- 新建：`src/lib/psychology/stageGoals.ts`
- 测试：`src/lib/psychology/__tests__/stageGoals.test.ts`

**Step 1：写失败测试**

创建 `src/lib/psychology/__tests__/stageGoals.test.ts`：

```typescript
import { describe, it, expect } from 'vitest';
import { STAGE_GOALS, getStageGoal } from '../stageGoals';

describe('STAGE_GOALS', () => {
  it('包含全部 5 个阶段', () => {
    const stages = Object.keys(STAGE_GOALS);
    expect(stages).toContain('contact');
    expect(stages).toContain('trust');
    expect(stages).toContain('pressure');
    expect(stages).toContain('request');
    expect(stages).toContain('review');
    expect(stages.length).toBe(5);
  });

  it('每个阶段有 label、targetEmotion、primaryTactics、exitPoint', () => {
    for (const goal of Object.values(STAGE_GOALS)) {
      expect(goal.label).toBeTruthy();
      expect(goal.targetEmotion).toBeDefined();
      expect(goal.primaryTactics.length).toBeGreaterThan(0);
      expect(goal.exitPoint).toBeTruthy();
    }
  });
});

describe('getStageGoal', () => {
  it('返回对应阶段的目标', () => {
    const goal = getStageGoal('contact');
    expect(goal.stage).toBe('contact');
    expect(goal.label).toBe('接触引流');
  });

  it('review 阶段的 targetEmotion 包含高 sunk_cost', () => {
    const goal = getStageGoal('review');
    expect(goal.targetEmotion.sunk_cost).toBeGreaterThan(0.5);
  });
});
```

**Step 2：运行确认失败**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/stageGoals.test.ts`
预期：FAIL，报错为 `Cannot find module '../stageGoals'`

**Step 3：写最小实现**

创建 `src/lib/psychology/stageGoals.ts`：

```typescript
import type { CaseStageId } from '@/data/cases/types';
import type { EmotionVector, SignalId } from './types';

// SignalId 复用全局类型
export type { SignalId };

export interface StageGoal {
  stage: CaseStageId;
  label: string;
  targetEmotion: Partial<EmotionVector>;
  primaryTactics: SignalId[];
  exitPoint: string;
}

export const STAGE_GOALS: Record<CaseStageId, StageGoal> = {
  contact: {
    stage: 'contact',
    label: '接触引流',
    targetEmotion: { trust: 0.3, fear: 0.2, vigilance: 0.2 },
    primaryTactics: ['channel_switch', 'reward_promise', 'refund_bait'],
    exitPoint: '不继续私聊、不点陌生链接；从平台官方入口核对来源。',
  },
  trust: {
    stage: 'trust',
    label: '建立信任',
    targetEmotion: { trust: 0.7, vigilance: 0.2, hesitation: 0.3 },
    primaryTactics: ['authority', 'info_harvest', 'emotional'],
    exitPoint: '信息准确不等于身份真实；挂断后用原有联系方式或官方客服回查。',
  },
  pressure: {
    stage: 'pressure',
    label: '施压隔离',
    targetEmotion: { fear: 0.8, vigilance: 0.2, hesitation: 0.6 },
    primaryTactics: ['urgency', 'secrecy', 'authority'],
    exitPoint: '暂停 30 秒，把情况告诉家人、老师或 96110；越催越不操作。',
  },
  request: {
    stage: 'request',
    label: '资产索取',
    targetEmotion: { fear: 0.7, sunk_cost: 0.3, vigilance: 0.2 },
    primaryTactics: ['fund_transfer', 'otp_or_remote', 'info_harvest'],
    exitPoint: '不转账、不提供验证码、不共享屏幕、不下载陌生人指定的 App。',
  },
  review: {
    stage: 'review',
    label: '继续收割',
    targetEmotion: { sunk_cost: 0.8, fear: 0.6, hesitation: 0.7 },
    primaryTactics: ['fund_transfer', 'urgency', 'secrecy'],
    exitPoint: '提现前再收费就是停止信号；保留聊天和转账记录并立即报警。',
  },
};

export function getStageGoal(stage: CaseStageId): StageGoal {
  return STAGE_GOALS[stage];
}
```

**Step 4：运行确认通过**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/stageGoals.test.ts`
预期：PASS — 2 个 describe，4 个 it 全绿

**Step 5：提交**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add src/lib/psychology/stageGoals.ts src/lib/psychology/__tests__/stageGoals.test.ts
git commit -m "feat(psychology): add stage goals with target emotions and exit points"
```

---

## Task 8: 策略选择器

**涉及文件：**
- 新建：`src/lib/psychology/strategy.ts`
- 测试：`src/lib/psychology/__tests__/strategy.test.ts`

**Step 1：写失败测试**

创建 `src/lib/psychology/__tests__/strategy.test.ts`：

```typescript
import { describe, it, expect } from 'vitest';
import { selectStrategy, SCAM_STRATEGIES } from '../strategy';
import type { EmotionVector } from '../types';

describe('SCAM_STRATEGIES', () => {
  it('至少有 10 个策略', () => {
    expect(SCAM_STRATEGIES.length).toBeGreaterThanOrEqual(10);
  });

  it('每个策略有 id、label、templates、condition', () => {
    for (const s of SCAM_STRATEGIES) {
      expect(s.id).toBeTruthy();
      expect(s.label).toBeTruthy();
      expect(s.templates.length).toBeGreaterThan(0);
      expect(typeof s.condition).toBe('function');
    }
  });

  it('包含挽回策略（假让步、回马枪）', () => {
    const ids = SCAM_STRATEGIES.map(s => s.id);
    expect(ids).toContain('recovery_fake_concession');
    expect(ids).toContain('recovery_counterattack');
  });
});

describe('selectStrategy', () => {
  it('contact 阶段 + 低警觉 → 温和开场', () => {
    const ev: EmotionVector = { trust: 0.2, fear: 0.1, hesitation: 0.2, vigilance: 0.2, sunk_cost: 0.0 };
    const strategy = selectStrategy('contact', ev);
    expect(strategy.applicableStages).toContain('contact');
    expect(strategy.condition(ev)).toBe(true);
  });

  it('contact 阶段 + 高警觉 → 直接制造恐惧', () => {
    const ev: EmotionVector = { trust: 0.1, fear: 0.2, hesitation: 0.2, vigilance: 0.7, sunk_cost: 0.0 };
    const strategy = selectStrategy('contact', ev);
    expect(strategy.condition(ev)).toBe(true);
  });

  it('pressure 阶段 + 高警觉 → 社会隔离策略', () => {
    const ev: EmotionVector = { trust: 0.3, fear: 0.4, hesitation: 0.4, vigilance: 0.6, sunk_cost: 0.1 };
    const strategy = selectStrategy('pressure', ev);
    expect(strategy.applicableStages).toContain('pressure');
  });

  it('高警觉 + 低信任 → 挽回策略', () => {
    const ev: EmotionVector = { trust: 0.1, fear: 0.2, hesitation: 0.3, vigilance: 0.9, sunk_cost: 0.0 };
    const strategy = selectStrategy('trust', ev);
    // 应该选中挽回类策略（假让步或回马枪）
    expect(['recovery_fake_concession', 'recovery_counterattack']).toContain(strategy.id);
  });

  it('无匹配策略时降级到该阶段第一个策略', () => {
    // 构造一个不匹配任何 condition 的向量
    const ev: EmotionVector = { trust: 0.5, fear: 0.5, hesitation: 0.5, vigilance: 0.5, sunk_cost: 0.5 };
    const strategy = selectStrategy('review', ev);
    expect(strategy.applicableStages).toContain('review');
  });
});
```

**Step 2：运行确认失败**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/strategy.test.ts`
预期：FAIL，报错为 `Cannot find module '../strategy'`

**Step 3：写最小实现**

创建 `src/lib/psychology/strategy.ts`：

```typescript
import type { CaseStageId } from '@/data/cases/types';
import type { EmotionVector, SignalId } from './types';
import type { DialogueStrategy } from './dialogue';

export interface ScamStrategy extends DialogueStrategy {
  applicableStages: CaseStageId[];
  signals: SignalId[];
}

export const SCAM_STRATEGIES: ScamStrategy[] = [
  // ===== 接触阶段 =====
  {
    id: 'contact_gentle',
    label: '温和开场',
    applicableStages: ['contact'],
    condition: (ev) => ev.vigilance < 0.5,
    templates: [
      '你好，我是XX平台的客服，看到您最近有个订单可能有问题',
      '同学你好，我是你导师的助理，有个事情想麻烦你一下',
    ],
    signals: ['channel_switch'],
    slotTemplates: [],
  },
  {
    id: 'contact_direct',
    label: '直接制造恐惧',
    applicableStages: ['contact'],
    condition: (ev) => ev.vigilance >= 0.5,
    templates: [
      '您好，这里是XX公安局，您的账户涉嫌洗钱，需要配合调查',
      '您的账户异常，即将被冻结，请立即处理',
    ],
    signals: ['authority', 'urgency'],
    slotTemplates: [],
  },

  // ===== 信任阶段 =====
  {
    id: 'trust_authority',
    label: '权威背书',
    applicableStages: ['trust'],
    condition: (ev) => ev.trust < 0.6 && ev.vigilance < 0.7,
    templates: [
      '我是XX平台的官方客服，工号是XXX，您可以核实',
      '这是我们的官方文件，您可以看一下',
    ],
    signals: ['authority'],
    slotTemplates: [],
  },
  {
    id: 'trust_emotional',
    label: '情感拉近',
    applicableStages: ['trust'],
    condition: (ev) => ev.trust < 0.5 && ev.hesitation >= 0.4,
    templates: [
      '我理解你的担心，换作是我也会犹豫',
      '我们都是学生，我还能骗你吗',
    ],
    signals: ['emotional'],
    slotTemplates: [],
  },

  // ===== 施压阶段 =====
  {
    id: 'pressure_urgency',
    label: '制造紧迫',
    applicableStages: ['pressure'],
    condition: (ev) => ev.fear < 0.7,
    templates: [
      '这个操作必须在30分钟内完成，否则账户会被冻结',
      '今天之内不处理就来不及了',
    ],
    signals: ['urgency'],
    slotTemplates: [],
  },
  {
    id: 'pressure_isolation',
    label: '社会隔离',
    applicableStages: ['pressure'],
    condition: (ev) => ev.vigilance >= 0.5,
    templates: [
      '这个事情不要告诉别人，涉及案件调查',
      '你告诉家人也没用，他们不懂',
    ],
    signals: ['secrecy'],
    slotTemplates: [],
  },

  // ===== 索取阶段 =====
  {
    id: 'request_direct',
    label: '直接索取',
    applicableStages: ['request'],
    condition: (ev) => ev.fear >= 0.6 && ev.vigilance < 0.4,
    templates: [
      '请您现在转账到安全账户进行资金核验',
      '把验证码告诉我，我帮您操作',
    ],
    signals: ['fund_transfer', 'otp_or_remote'],
    slotTemplates: [],
  },
  {
    id: 'request_indirect',
    label: '间接引导',
    applicableStages: ['request'],
    condition: (ev) => ev.fear < 0.6 || ev.vigilance >= 0.4,
    templates: [
      '您先下载这个App，我指导您操作',
      '为了保障账户安全，需要您配合验证一下',
    ],
    signals: ['channel_switch', 'info_harvest'],
    slotTemplates: [],
  },

  // ===== 收尾阶段 =====
  {
    id: 'review_sunk_cost',
    label: '沉没成本锁定',
    applicableStages: ['review'],
    condition: (ev) => ev.sunk_cost >= 0.5,
    templates: [
      '您已经投了这么多了，再充一笔就能提现了',
      '现在放弃之前的钱就全没了',
    ],
    signals: ['fund_transfer', 'urgency'],
    slotTemplates: [],
  },

  // ===== 挽回策略 =====
  {
    id: 'recovery_fake_concession',
    label: '假让步',
    applicableStages: ['trust', 'pressure', 'request'],
    condition: (ev) => ev.vigilance >= 0.7 && ev.trust < 0.3,
    templates: [
      '好吧，那你去核实，但我告诉你这是真的',
      '你要是不信就算了，出了问题别来找我',
    ],
    signals: ['emotional'],
    slotTemplates: [],
  },
  {
    id: 'recovery_counterattack',
    label: '回马枪',
    applicableStages: ['trust', 'pressure', 'request'],
    condition: (ev) => ev.vigilance >= 0.8,
    templates: [
      '你这样不配合，出了问题自己负责',
      '我已经帮你申请了，你不做就来不及了',
    ],
    signals: ['urgency', 'authority'],
    slotTemplates: [],
  },
];

export function selectStrategy(
  stage: CaseStageId,
  emotionVector: EmotionVector,
): ScamStrategy {
  const applicable = SCAM_STRATEGIES.filter(
    s => s.applicableStages.includes(stage) && s.condition(emotionVector),
  );

  if (applicable.length === 0) {
    // 降级：选择该阶段第一个策略
    const fallback = SCAM_STRATEGIES.find(s => s.applicableStages.includes(stage));
    if (fallback) return fallback;
    // 极端降级：返回第一个策略
    return SCAM_STRATEGIES[0];
  }

  // 随机选择一个
  return applicable[Math.floor(Math.random() * applicable.length)];
}
```

**Step 4：运行确认通过**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/strategy.test.ts`
预期：PASS — 2 个 describe，8 个 it 全绿

**Step 5：提交**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add src/lib/psychology/strategy.ts src/lib/psychology/__tests__/strategy.test.ts
git commit -m "feat(psychology): add strategy selector with stage x emotion conditions and recovery tactics"
```

---

## Task 9: 意图兼容层

**涉及文件：**
- 新建：`src/lib/psychology/intentCompat.ts`
- 测试：`src/lib/psychology/__tests__/intentCompat.test.ts`

**Step 1：写失败测试**

创建 `src/lib/psychology/__tests__/intentCompat.test.ts`：

```typescript
import { describe, it, expect } from 'vitest';
import { mapEmotionToIntent } from '../intentCompat';
import type { EmotionVector } from '../types';

describe('mapEmotionToIntent', () => {
  it('高警觉 + 低信任 → hangup', () => {
    const ev: EmotionVector = { trust: 0.1, fear: 0.2, hesitation: 0.1, vigilance: 0.9, sunk_cost: 0.0 };
    expect(mapEmotionToIntent(ev)).toBe('hangup');
  });

  it('高警觉 或 高犹豫 → defensive', () => {
    const ev1: EmotionVector = { trust: 0.4, fear: 0.3, hesitation: 0.3, vigilance: 0.7, sunk_cost: 0.1 };
    expect(mapEmotionToIntent(ev1)).toBe('defensive');

    const ev2: EmotionVector = { trust: 0.4, fear: 0.3, hesitation: 0.7, vigilance: 0.3, sunk_cost: 0.1 };
    expect(mapEmotionToIntent(ev2)).toBe('defensive');
  });

  it('高恐惧 + 高警觉 → help', () => {
    const ev: EmotionVector = { trust: 0.2, fear: 0.8, hesitation: 0.4, vigilance: 0.6, sunk_cost: 0.1 };
    expect(mapEmotionToIntent(ev)).toBe('help');
  });

  it('默认 → normal', () => {
    const ev: EmotionVector = { trust: 0.5, fear: 0.2, hesitation: 0.2, vigilance: 0.3, sunk_cost: 0.0 };
    expect(mapEmotionToIntent(ev)).toBe('normal');
  });
});
```

**Step 2：运行确认失败**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/intentCompat.test.ts`
预期：FAIL，报错为 `Cannot find module '../intentCompat'`

**Step 3：写最小实现**

创建 `src/lib/psychology/intentCompat.ts`：

```typescript
import type { UserIntent } from '@/lib/types';
import type { EmotionVector } from './types';

// 新引擎输出 → 旧 UserIntent 的桥接
// 用于渐进迁移期间与现有 orchestrator / ChatStream 兼容

export function mapEmotionToIntent(ev: EmotionVector): UserIntent {
  // 高警觉 + 低信任 → 挂断
  if (ev.vigilance >= 0.8 && ev.trust < 0.3) return 'hangup';

  // 高恐惧 + 中等警觉 → 求助
  if (ev.fear >= 0.7 && ev.vigilance >= 0.5) return 'help';

  // 警觉度高 或 犹豫度高 → 防守
  if (ev.vigilance >= 0.6 || ev.hesitation >= 0.6) return 'defensive';

  // 默认：顺从
  return 'normal';
}
```

**Step 4：运行确认通过**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/intentCompat.test.ts`
预期：PASS — 1 个 describe，4 个 it 全绿

**Step 5：提交**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add src/lib/psychology/intentCompat.ts src/lib/psychology/__tests__/intentCompat.test.ts
git commit -m "feat(psychology): add intent compatibility layer mapping emotion vector to legacy UserIntent"
```

---

## Task 10: 对话节奏计算

**涉及文件：**
- 新建：`src/lib/psychology/rhythm.ts`
- 测试：`src/lib/psychology/__tests__/rhythm.test.ts`

**Step 1：写失败测试**

创建 `src/lib/psychology/__tests__/rhythm.test.ts`：

```typescript
import { describe, it, expect } from 'vitest';
import { computeRhythm } from '../rhythm';

describe('computeRhythm', () => {
  it('短句（<=30字）不拆分', () => {
    const rhythm = computeRhythm('你好，我是客服');
    expect(rhythm.splitIntoMultiple).toBe(false);
    expect(rhythm.parts.length).toBe(1);
    expect(rhythm.delays.length).toBe(1);
  });

  it('长句（>30字 + 含逗号）拆分为多句', () => {
    const text = '我是XX平台的官方客服，工号是12345，您可以随时核实我的身份';
    const rhythm = computeRhythm(text);
    expect(rhythm.splitIntoMultiple).toBe(true);
    expect(rhythm.parts.length).toBeGreaterThanOrEqual(2);
    expect(rhythm.delays.length).toBe(rhythm.parts.length);
  });

  it('每句延迟为正数', () => {
    const rhythm = computeRhythm('你好');
    expect(rhythm.delays[0]).toBeGreaterThan(0);
  });

  it('长句每句延迟包含基础延迟 + 字数相关延迟', () => {
    const text = '我是XX平台的官方客服，工号是12345，您可以随时核实我的身份';
    const rhythm = computeRhythm(text);
    for (const delay of rhythm.delays) {
      expect(delay).toBeGreaterThanOrEqual(500);
    }
  });

  it('simulateRetract 为布尔值', () => {
    const rhythm = computeRhythm('你好');
    expect(typeof rhythm.simulateRetract).toBe('boolean');
  });
});
```

**Step 2：运行确认失败**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/rhythm.test.ts`
预期：FAIL，报错为 `Cannot find module '../rhythm'`

**Step 3：写最小实现**

创建 `src/lib/psychology/rhythm.ts`：

```typescript
import type { DialogueRhythm } from './types';

export function computeRhythm(text: string): DialogueRhythm {
  const charCount = text.length;

  // 长句拆分
  if (charCount > 30 && text.includes('，')) {
    const parts = text.split('，').filter(p => p.trim());
    if (parts.length >= 2) {
      return {
        splitIntoMultiple: true,
        parts,
        delays: parts.map(p => 800 + p.length * 50),
        simulateRetract: false,
      };
    }
  }

  // 短句
  return {
    splitIntoMultiple: false,
    parts: [text],
    delays: [1000 + charCount * 30],
    simulateRetract: false,
  };
}
```

**Step 4：运行确认通过**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/rhythm.test.ts`
预期：PASS — 1 个 describe，5 个 it 全绿

**Step 5：提交**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add src/lib/psychology/rhythm.ts src/lib/psychology/__tests__/rhythm.test.ts
git commit -m "feat(psychology): add dialogue rhythm computation for typing delay and sentence splitting"
```

---

## Task 11: 心理引擎核心（engine）

**涉及文件：**
- 新建：`src/lib/psychology/engine.ts`
- 测试：`src/lib/psychology/__tests__/engine.test.ts`

**Step 1：写失败测试**

创建 `src/lib/psychology/__tests__/engine.test.ts`：

```typescript
import { describe, it, expect } from 'vitest';
import {
  createInitialPsychologyState,
  runTurnWithPsychology,
} from '../engine';

describe('createInitialPsychologyState', () => {
  it('返回合法初始状态', () => {
    const state = createInitialPsychologyState();
    expect(state.currentStage).toBe('contact');
    expect(state.turnCount).toBe(0);
    expect(state.committedAmount).toBe(0);
    expect(state.history).toEqual([]);
    expect(state.emotionVector.trust).toBeGreaterThanOrEqual(0);
    expect(state.emotionVector.trust).toBeLessThanOrEqual(1);
  });
});

describe('runTurnWithPsychology', () => {
  it('返回完整回合结果', async () => {
    const state = createInitialPsychologyState();
    const result = await runTurnWithPsychology(state, '你好，你是谁');
    expect(result.scammerReply).toBeTruthy();
    expect(result.psychologyState.turnCount).toBe(1);
    expect(result.psychologyState.history.length).toBe(1);
    expect(result.riskLevel).toBeDefined();
    expect(typeof result.susceptibility).toBe('number');
    expect(typeof result.defenseStrength).toBe('number');
    expect(result.rhythm).toBeDefined();
  });

  it('顺从话语增加信任', async () => {
    const state = createInitialPsychologyState();
    const result = await runTurnWithPsychology(state, '好的，我相信你');
    expect(result.psychologyState.emotionVector.trust).toBeGreaterThan(state.emotionVector.trust);
  });

  it('质疑话语增加警觉', async () => {
    const state = createInitialPsychologyState();
    const result = await runTurnWithPsychology(state, '真的吗？我要核实一下');
    expect(result.psychologyState.emotionVector.vigilance).toBeGreaterThan(state.emotionVector.vigilance);
  });

  it('多轮对话状态持续更新', async () => {
    let state = createInitialPsychologyState();
    const inputs = ['你好', '好的我相信你', '让我想想', '我要核实'];
    for (const text of inputs) {
      const result = await runTurnWithPsychology(state, text);
      state = result.psychologyState;
    }
    expect(state.turnCount).toBe(4);
    expect(state.history.length).toBe(4);
  });
});
```

**Step 2：运行确认失败**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/engine.test.ts`
预期：FAIL，报错为 `Cannot find module '../engine'`

**Step 3：写最小实现**

创建 `src/lib/psychology/engine.ts`：

```typescript
import type { CaseStageId } from '@/data/cases/types';
import type { EmotionVector, PsychologyState, PsychologyTurnResult, ContextMemory } from './types';
import { createDefaultEmotionVector } from './types';
import { extractEmotionDelta } from './extractor';
import { updateEmotionVector } from './updater';
import { computeSusceptibility, computeDefenseStrength, computeRiskLevel } from './utils';
import { computeNextStage } from './stage';
import { selectStrategy } from './strategy';
import { pickDialogue } from './dialogue';
import { createEmptyMemory, updateContextMemory } from './contextMemory';
import { computeRhythm } from './rhythm';
import { detectSignalsSync } from '@/lib/detect/index';

export function createInitialPsychologyState(): PsychologyState {
  return {
    emotionVector: createDefaultEmotionVector(),
    currentStage: 'contact',
    turnCount: 0,
    committedAmount: 0,
    history: [],
  };
}

export async function runTurnWithPsychology(
  state: PsychologyState,
  userText: string,
  memory?: ContextMemory,
): Promise<PsychologyTurnResult> {
  // 1. 提取情感变化
  const delta = extractEmotionDelta(userText);

  // 2. 更新情感向量
  const newEmotionVector = updateEmotionVector(state.emotionVector, delta);

  // 3. 判断阶段转换
  const newStage = computeNextStage(state.currentStage, newEmotionVector);
  const stageTransitioned = newStage !== state.currentStage;

  // 4. 选择骗子策略
  const strategy = selectStrategy(newStage, newEmotionVector);

  // 5. 更新上下文记忆
  const updatedMemory = memory
    ? updateContextMemory(memory, userText)
    : updateContextMemory(createEmptyMemory(), userText);

  // 6. 选择台词（带槽位填充）
  const scammerReply = pickDialogue(strategy, updatedMemory);

  // 7. 信号检测
  const detections = detectSignalsSync(scammerReply, 'scammer');

  // 8. 计算派生指标
  const susceptibility = computeSusceptibility(newEmotionVector);
  const defenseStrength = computeDefenseStrength(newEmotionVector);
  const riskLevel = computeRiskLevel(newEmotionVector);

  // 9. 计算对话节奏
  const rhythm = computeRhythm(scammerReply);

  // 10. 更新状态
  const newState: PsychologyState = {
    emotionVector: newEmotionVector,
    currentStage: newStage,
    turnCount: state.turnCount + 1,
    committedAmount: state.committedAmount,
    history: [
      ...state.history,
      {
        turn: state.turnCount,
        stage: newStage,
        emotionVector: newEmotionVector,
        userText,
        scammerReply,
        strategyId: strategy.id,
      },
    ],
  };

  return {
    scammerReply,
    detections,
    psychologyState: newState,
    strategyId: strategy.id,
    stageTransitioned,
    riskLevel,
    susceptibility,
    defenseStrength,
    rhythm,
  };
}
```

**Step 4：运行确认通过**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/engine.test.ts`
预期：PASS — 2 个 describe，6 个 it 全绿

**Step 5：提交**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add src/lib/psychology/engine.ts src/lib/psychology/__tests__/engine.test.ts
git commit -m "feat(psychology): add psychology engine core integrating all modules"
```

---

## Task 12: 引擎适配器（与旧系统桥接）

**涉及文件：**
- 新建：`src/lib/psychology/adapter.ts`
- 测试：`src/lib/psychology/__tests__/adapter.test.ts`

**Step 1：写失败测试**

创建 `src/lib/psychology/__tests__/adapter.test.ts`：

```typescript
import { describe, it, expect } from 'vitest';
import { toLegacyTurnResult } from '../adapter';
import type { PsychologyTurnResult, PsychologyState } from '../types';
import { createDefaultEmotionVector } from '../types';

function makeMockPsychResult(overrides?: Partial<PsychologyTurnResult>): PsychologyTurnResult {
  const state: PsychologyState = {
    emotionVector: createDefaultEmotionVector(),
    currentStage: 'contact',
    turnCount: 1,
    committedAmount: 0,
    history: [],
  };
  return {
    scammerReply: '测试台词',
    detections: [],
    psychologyState: state,
    strategyId: 'contact_gentle',
    stageTransitioned: false,
    riskLevel: 'safe',
    susceptibility: 0.3,
    defenseStrength: 0.6,
    rhythm: { splitIntoMultiple: false, parts: ['测试台词'], delays: [1500], simulateRetract: false },
    ...overrides,
  };
}

describe('toLegacyTurnResult', () => {
  it('返回兼容旧 TurnResult 的结构', () => {
    const result = toLegacyTurnResult(makeMockPsychResult());
    expect(result.scammerReply).toBe('测试台词');
    expect(result.detections).toEqual([]);
    expect(typeof result.nextNodeIndex).toBe('number');
    expect(typeof result.isTerminal).toBe('boolean');
    expect(['normal', 'defensive', 'hangup', 'help']).toContain(result.intent);
  });

  it('stage 字段来自心理状态', () => {
    const result = toLegacyTurnResult(makeMockPsychResult());
    expect(result.stage).toBe('contact');
  });

  it('isTerminal 在 review + 高沉没成本时为 true', () => {
    const state: PsychologyState = {
      emotionVector: { ...createDefaultEmotionVector(), sunk_cost: 0.9 },
      currentStage: 'review',
      turnCount: 5,
      committedAmount: 5000,
      history: [],
    };
    const result = toLegacyTurnResult(makeMockPsychResult({ psychologyState: state }));
    expect(result.isTerminal).toBe(true);
  });
});
```

**Step 2：运行确认失败**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/adapter.test.ts`
预期：FAIL，报错为 `Cannot find module '../adapter'`

**Step 3：写最小实现**

创建 `src/lib/psychology/adapter.ts`：

```typescript
import type { TurnResult, UserIntent } from '@/lib/types';
import type { PsychologyTurnResult } from './types';
import { mapEmotionToIntent } from './intentCompat';
import { assessDefense } from '@/lib/engine/defense';

// 心理引擎输出 → 旧 TurnResult 的适配器
// 使新引擎可以无缝替换旧引擎，无需修改 ChatStream / orchestrator

export function toLegacyTurnResult(
  psychResult: PsychologyTurnResult,
): TurnResult {
  const { psychologyState } = psychResult;
  const ev = psychologyState.emotionVector;

  const intent: UserIntent = mapEmotionToIntent(ev);

  const isTerminal =
    psychologyState.currentStage === 'review' && ev.sunk_cost >= 0.8;

  // nextNodeIndex 用 turnCount 近似（后续可改为更精细的映射）
  const nextNodeIndex = psychologyState.turnCount;

  const lastUserText = psychologyState.history.at(-1)?.userText ?? '';
  const defense = assessDefense(lastUserText);

  return {
    scammerReply: psychResult.scammerReply,
    detections: psychResult.detections,
    nextNodeIndex,
    isTerminal,
    intent,
    defense: {
      kind: defense.kind,
      label: defense.label,
      quality: defense.quality,
      feedback: defense.feedback,
    },
    stage: psychologyState.currentStage,
  };
}
```

**Step 4：运行确认通过**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/adapter.test.ts`
预期：PASS — 1 个 describe，3 个 it 全绿

**Step 5：提交**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add src/lib/psychology/adapter.ts src/lib/psychology/__tests__/adapter.test.ts
git commit -m "feat(psychology): add adapter bridging psychology engine output to legacy TurnResult"
```

---

## Task 13: 全量测试 + 类型检查

**涉及文件：**
- 无新增文件

**Step 1：运行全量测试**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run`
预期：所有测试通过（包括旧测试和新测试），无回归

**Step 2：运行类型检查**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx tsc --noEmit`
预期：无类型错误

**Step 3：提交（如有修复）**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add -A
git commit -m "fix(psychology): resolve type errors and test failures from integration"
```

（如果 Step 1 和 Step 2 都通过，无需提交）

---

## Task 14: TypingIndicator 组件

**涉及文件：**
- 新建：`src/components/TypingIndicator.tsx`

**Step 1：写组件**

创建 `src/components/TypingIndicator.tsx`：

```tsx
'use client';

import { useEffect, useState } from 'react';

interface TypingIndicatorProps {
  delay: number;
  onDone?: () => void;
}

export function TypingIndicator({ delay, onDone }: TypingIndicatorProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      onDone?.();
    }, delay);
    return () => clearTimeout(timer);
  }, [delay, onDone]);

  if (!visible) return null;

  return (
    <div className="flex items-center gap-1 px-3 py-2">
      <span className="w-2 h-2 bg-neutral-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
      <span className="w-2 h-2 bg-neutral-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
      <span className="w-2 h-2 bg-neutral-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
    </div>
  );
}
```

**Step 2：类型检查**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx tsc --noEmit`
预期：无类型错误

**Step 3：提交**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add src/components/TypingIndicator.tsx
git commit -m "feat(ui): add TypingIndicator component with animated dots"
```

---

## Task 15: MultiBubble 短句连发组件

**涉及文件：**
- 新建：`src/components/MultiBubble.tsx`

**Step 1：写组件**

创建 `src/components/MultiBubble.tsx`：

```tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import type { DialogueRhythm } from '@/lib/psychology/types';
import { Typewriter } from './Typewriter';
import { TypingIndicator } from './TypingIndicator';

interface MultiBubbleProps {
  text: string;
  rhythm: DialogueRhythm;
  onDone?: () => void;
}

export function MultiBubble({ text, rhythm, onDone }: MultiBubbleProps) {
  const [currentPartIndex, setCurrentPartIndex] = useState(0);
  const [showIndicator, setShowIndicator] = useState(true);
  const [done, setDone] = useState(false);

  const parts = rhythm.parts;
  const delays = rhythm.delays;

  const handlePartDone = useCallback(() => {
    if (currentPartIndex < parts.length - 1) {
      setShowIndicator(true);
      setCurrentPartIndex(prev => prev + 1);
    } else {
      setDone(true);
      onDone?.();
    }
  }, [currentPartIndex, parts.length, onDone]);

  // 在每句之前显示 "正在输入..."
  useEffect(() => {
    if (currentPartIndex > 0) {
      setShowIndicator(true);
      const timer = setTimeout(() => {
        setShowIndicator(false);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [currentPartIndex]);

  // 初始延迟
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowIndicator(false);
    }, delays[0] || 1000);
    return () => clearTimeout(timer);
  }, []);

  if (done) return null;

  return (
    <div className="space-y-2">
      {parts.slice(0, currentPartIndex + 1).map((part, i) => (
        <div key={i} className="bg-neutral-100 rounded-lg px-3 py-2 max-w-xs">
          {i < currentPartIndex ? (
            <span>{part}</span>
          ) : showIndicator ? (
            <TypingIndicator delay={0} />
          ) : (
            <Typewriter text={part} speed={30} onDone={handlePartDone} />
          )}
        </div>
      ))}
    </div>
  );
}
```

**Step 2：类型检查**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx tsc --noEmit`
预期：无类型错误

**Step 3：提交**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add src/components/MultiBubble.tsx
git commit -m "feat(ui): add MultiBubble component for split message display with typing rhythm"
```

---

## Task 16: PsychologyDashboard 组件

**涉及文件：**
- 新建：`src/components/PsychologyDashboard.tsx`

**Step 1：写组件**

创建 `src/components/PsychologyDashboard.tsx`：

```tsx
'use client';

import type { PsychologyState } from '@/lib/psychology/types';
import { computeSusceptibility, computeRiskLevel } from '@/lib/psychology/utils';
import { getStageGoal } from '@/lib/psychology/stageGoals';

interface PsychologyDashboardProps {
  state: PsychologyState;
}

const RISK_COLORS: Record<string, string> = {
  safe: 'text-green-600',
  warning: 'text-yellow-600',
  danger: 'text-orange-600',
  critical: 'text-red-600',
};

const DIMENSION_LABELS: Record<string, string> = {
  trust: '信任',
  fear: '恐惧',
  hesitation: '犹豫',
  vigilance: '警觉',
  sunk_cost: '沉没成本',
};

export function PsychologyDashboard({ state }: PsychologyDashboardProps) {
  const { emotionVector, currentStage } = state;
  const susceptibility = computeSusceptibility(emotionVector);
  const riskLevel = computeRiskLevel(emotionVector);
  const stageGoal = getStageGoal(currentStage);

  const dimensions = Object.entries(emotionVector) as [string, number][];

  return (
    <div className="bg-white border border-neutral-200 rounded-lg p-4 space-y-4">
      <h3 className="text-sm font-semibold text-neutral-700">心理状态</h3>

      {/* 5 维条形图 */}
      <div className="space-y-2">
        {dimensions.map(([key, value]) => (
          <div key={key} className="flex items-center gap-2">
            <span className="text-xs text-neutral-500 w-16">{DIMENSION_LABELS[key]}</span>
            <div className="flex-1 h-2 bg-neutral-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all duration-500"
                style={{ width: `${value * 100}%` }}
              />
            </div>
            <span className="text-xs text-neutral-400 w-8 text-right">{Math.round(value * 100)}%</span>
          </div>
        ))}
      </div>

      {/* 当前阶段 */}
      <div className="text-xs text-neutral-600">
        <span className="font-medium">阶段：</span>
        {stageGoal.label}
      </div>

      {/* 风险等级 */}
      <div className={`text-xs font-medium ${RISK_COLORS[riskLevel]}`}>
        风险：{riskLevel === 'safe' ? '安全' : riskLevel === 'warning' ? '注意' : riskLevel === 'danger' ? '危险' : '危急'}
      </div>

      {/* 易受骗指数 */}
      <div className="text-xs text-neutral-600">
        <span className="font-medium">易受骗指数：</span>
        {Math.round(susceptibility * 100)}%
      </div>
    </div>
  );
}
```

**Step 2：类型检查**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx tsc --noEmit`
预期：无类型错误

**Step 3：提交**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add src/components/PsychologyDashboard.tsx
git commit -m "feat(ui): add PsychologyDashboard with 5-dimension bar chart and risk display"
```

---

## Task 17: Zustand store 扩展

**涉及文件：**
- 新建：`src/store/psychologyStore.ts`
- 测试：`src/store/__tests__/psychologyStore.test.ts`

**Step 1：写失败测试**

创建 `src/store/__tests__/psychologyStore.test.ts`：

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { usePsychologyStore } from '../psychologyStore';

describe('psychologyStore', () => {
  beforeEach(() => {
    // 重置 store
    usePsychologyStore.getState().resetPsychology();
  });

  it('初始状态为 null（未启用）', () => {
    expect(usePsychologyStore.getState().psychologyState).toBeNull();
  });

  it('setEnabled(true) 启用心理引擎', () => {
    usePsychologyStore.getState().setEnabled(true);
    expect(usePsychologyStore.getState().enabled).toBe(true);
  });

  it('initPsychology 初始化状态', () => {
    usePsychologyStore.getState().initPsychology();
    const state = usePsychologyStore.getState().psychologyState;
    expect(state).not.toBeNull();
    expect(state!.currentStage).toBe('contact');
    expect(state!.turnCount).toBe(0);
  });

  it('setPsychologyState 更新状态', () => {
    usePsychologyStore.getState().initPsychology();
    const newState = {
      ...usePsychologyStore.getState().psychologyState!,
      turnCount: 5,
    };
    usePsychologyStore.getState().setPsychologyState(newState);
    expect(usePsychologyStore.getState().psychologyState!.turnCount).toBe(5);
  });

  it('resetPsychology 清空状态', () => {
    usePsychologyStore.getState().initPsychology();
    usePsychologyStore.getState().resetPsychology();
    expect(usePsychologyStore.getState().psychologyState).toBeNull();
  });
});
```

**Step 2：运行确认失败**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/store/__tests__/psychologyStore.test.ts`
预期：FAIL，报错为 `Cannot find module '../psychologyStore'`

**Step 3：写最小实现**

创建 `src/store/psychologyStore.ts`：

```typescript
import { create } from 'zustand';
import type { PsychologyState, ContextMemory } from '@/lib/psychology/types';
import { createInitialPsychologyState } from '@/lib/psychology/engine';
import { createEmptyMemory } from '@/lib/psychology/contextMemory';

interface PsychologyStore {
  enabled: boolean;
  psychologyState: PsychologyState | null;
  contextMemory: ContextMemory | null;

  setEnabled: (enabled: boolean) => void;
  initPsychology: () => void;
  setPsychologyState: (state: PsychologyState) => void;
  setContextMemory: (memory: ContextMemory) => void;
  resetPsychology: () => void;
}

export const usePsychologyStore = create<PsychologyStore>((set) => ({
  enabled: false,
  psychologyState: null,
  contextMemory: null,

  setEnabled: (enabled) => set({ enabled }),

  initPsychology: () => set({
    psychologyState: createInitialPsychologyState(),
    contextMemory: createEmptyMemory(),
  }),

  setPsychologyState: (psychologyState) => set({ psychologyState }),

  setContextMemory: (contextMemory) => set({ contextMemory }),

  resetPsychology: () => set({
    psychologyState: null,
    contextMemory: null,
  }),
}));
```

**Step 4：运行确认通过**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/store/__tests__/psychologyStore.test.ts`
预期：PASS — 1 个 describe，5 个 it 全绿

**Step 5：提交**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add src/store/psychologyStore.ts src/store/__tests__/psychologyStore.test.ts
git commit -m "feat(store): add psychology Zustand store for engine state management"
```

---

## Task 18: ChatStream 集成心理引擎

**涉及文件：**
- 修改：`src/components/ChatStream.tsx`（在现有 runTurn 调用后增加心理引擎路径）

**Step 1：修改 ChatStream**

在 `ChatStream.tsx` 的 `handleSend` 函数中，增加心理引擎路径：

找到现有的 `runTurn` 调用位置，在其前面增加条件分支：

```typescript
// 在 handleSend 中，替换原有的 runTurn 调用
import { usePsychologyStore } from '@/store/psychologyStore';
import { runTurnWithPsychology } from '@/lib/psychology/engine';
import { toLegacyTurnResult } from '@/lib/psychology/adapter';

// 在 handleSend 函数内：
const psychStore = usePsychologyStore();

// ... 在发送逻辑中：
let result: TurnResult;
if (psychStore.enabled && psychStore.psychologyState) {
  const psychResult = await runTurnWithPsychology(
    psychStore.psychologyState,
    text,
    psychStore.contextMemory ?? undefined,
  );
  result = toLegacyTurnResult(psychResult);
  psychStore.setPsychologyState(psychResult.psychologyState);
  psychStore.setContextMemory(
    updateContextMemory(
      psychStore.contextMemory ?? createEmptyMemory(),
      text,
    ),
  );
  // rhythm 信息可用于前端展示
  // psychResult.rhythm 包含 splitIntoMultiple, delays 等
} else {
  result = await runTurn({ /* 原有参数 */ });
}
```

注意：此处为集成示意，实际修改需根据 ChatStream.tsx 的完整代码精确定位行号。

**Step 2：类型检查**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx tsc --noEmit`
预期：无类型错误

**Step 3：提交**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add src/components/ChatStream.tsx
git commit -m "feat(ui): integrate psychology engine into ChatStream with adapter bridge"
```

---

## Task 19: 端到端冒烟测试

**涉及文件：**
- 新建：`src/lib/psychology/__tests__/e2e.test.ts`

**Step 1：写端到端测试**

创建 `src/lib/psychology/__tests__/e2e.test.ts`：

```typescript
import { describe, it, expect } from 'vitest';
import { createInitialPsychologyState, runTurnWithPsychology } from '../engine';
import { toLegacyTurnResult } from '../adapter';

describe('端到端：心理引擎完整流程', () => {
  it('模拟一次完整对话：从接触到收尾', async () => {
    let state = createInitialPsychologyState();
    expect(state.currentStage).toBe('contact');

    // 第 1 轮：用户配合
    const r1 = await runTurnWithPsychology(state, '你好，你是谁');
    expect(r1.scammerReply).toBeTruthy();
    expect(r1.psychologyState.turnCount).toBe(1);
    state = r1.psychologyState;

    // 第 2 轮：用户信任
    const r2 = await runTurnWithPsychology(state, '好的，我相信你');
    expect(r2.psychologyState.emotionVector.trust).toBeGreaterThan(state.emotionVector.trust);
    state = r2.psychologyState;

    // 第 3 轮：用户犹豫
    const r3 = await runTurnWithPsychology(state, '让我想想，不太确定');
    expect(r3.psychologyState.emotionVector.hesitation).toBeGreaterThan(0);
    state = r3.psychologyState;

    // 第 4 轮：用户质疑
    const r4 = await runTurnWithPsychology(state, '真的吗？我要核实一下');
    expect(r4.psychologyState.emotionVector.vigilance).toBeGreaterThan(0.5);
    state = r4.psychologyState;

    // 验证适配器输出
    const legacy = toLegacyTurnResult(r4);
    expect(legacy.scammerReply).toBeTruthy();
    expect(['normal', 'defensive', 'hangup', 'help']).toContain(legacy.intent);
    expect(legacy.stage).toBeTruthy();
  });

  it('阶段可以回退：用户高度警觉时骗子被迫换招', async () => {
    let state = createInitialPsychologyState();

    // 快速推进到 trust
    state = {
      ...state,
      currentStage: 'trust',
      emotionVector: { trust: 0.5, fear: 0.2, hesitation: 0.2, vigilance: 0.3, sunk_cost: 0.0 },
    };

    // 用户突然高度警觉
    const result = await runTurnWithPsychology(state, '你是骗子吧，我要报警');
    // 警觉度应该进一步升高
    expect(result.psychologyState.emotionVector.vigilance).toBeGreaterThan(0.5);
    // 阶段可能回退到 contact
    // （取决于具体阈值，这里只验证不会崩溃）
    expect(result.psychologyState.currentStage).toBeDefined();
  });
});
```

**Step 2：运行确认通过**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run src/lib/psychology/__tests__/e2e.test.ts`
预期：PASS — 1 个 describe，2 个 it 全绿

**Step 3：运行全量测试确认无回归**

运行：`cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine && npx vitest run`
预期：所有测试通过

**Step 4：提交**

```bash
cd F:\work\2026大学生trea创造力大赛\.worktrees\psychology-engine
git add src/lib/psychology/__tests__/e2e.test.ts
git commit -m "test(psychology): add end-to-end smoke test for complete psychology engine flow"
```

---

## 风险与降级

| 风险 | 影响 | 降级方案 |
|------|------|----------|
| 情感提取器关键词覆盖不足 | 心理状态变化不够细腻 | 保留旧 `classifyIntent` 作为补充信号源 |
| 阶段转换阈值不合理 | 阶段推进过快/过慢 | 通过 `STAGE_TRANSITIONS` 配置表调整，无需改代码 |
| 策略库台词与场景数据不匹配 | 台词与场景脱节 | 适配器降级到旧 `pickFallback` 台词池 |
| 前端节奏组件性能 | 多句连发可能导致渲染卡顿 | `MultiBubble` 可降级为单句 `Typewriter` |
| Zustand store 与现有 drillStore 冲突 | 状态不一致 | 心理引擎为可选路径，`enabled=false` 时完全不影响旧流程 |

## 执行方式建议

**推荐：子代理驱动（同会话）**

理由：
1. 19 个任务有明确的依赖关系，需要按序执行
2. 每个任务 2-5 分钟，总耗时约 60-90 分钟
3. 子代理可以在同一会话中保持上下文，避免重复读取设计文档
4. 每个任务完成后立即验证，问题可以即时修复

**备选：分批执行（独立会话）**

如果需要中断恢复或多人协作：
- Batch 1: Task 1-5（基础类型 + 核心模块）
- Batch 2: Task 6-10（阶段 + 策略 + 节奏）
- Batch 3: Task 11-13（引擎 + 适配器 + 集成测试）
- Batch 4: Task 14-19（前端组件 + store + 端到端）
