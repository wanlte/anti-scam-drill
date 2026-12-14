# 反转诈骗游戏化训练系统实施计划

**目标：** 为反转挑战添加五级难度系统、成就系统、统计系统和动态难度调整，提升用户参与度和学习效果。
**架构：** 扩展现有 `stepReverseSession()` 支持难度参数，新增 `src/lib/gamification/` 目录承载成就和统计逻辑，通过 localStorage 持久化，UI 组件嵌入现有 `/reverse` 页面。
**技术栈：** TypeScript 5 / Vitest 5 / React 19 / Tailwind CSS v4 / Next.js 16

---

## 依赖关系图

```
Task 1 (难度类型+配置)
  └── Task 2 (扩展 stepReverseSession)
        └── Task 7 (动态难度调整)

Task 3 (成就类型+存储)
  └── Task 4 (成就检测逻辑)
        └── Task 10 (UI: 结算页成就展示)

Task 5 (统计类型+存储)
  └── Task 6 (统计更新逻辑)
        └── Task 10 (UI: 结算页统计展示)

Task 8 (UI: 段位徽章组件)
Task 9 (UI: 提示系统组件)
Task 10 (UI: 结算页成就和统计)
  └── Task 11 (集成测试)
```

---

## Task 1: 难度系统类型定义和配置

**涉及文件：**
- 新建：`src/lib/gamification/difficulty.ts`
- 测试：`src/lib/gamification/__tests__/difficulty.test.ts`

**Step 1：写失败测试**

创建 `src/lib/gamification/__tests__/difficulty.test.ts`：

```typescript
import { describe, it, expect } from 'vitest';
import {
  DIFFICULTY_CONFIG,
  getDifficultyLabel,
  getSignalWeightMultiplier,
  getHintFrequency,
} from '../difficulty';
import type { DifficultyLevel } from '../difficulty';

describe('DIFFICULTY_CONFIG', () => {
  it('包含 5 个难度等级', () => {
    expect(Object.keys(DIFFICULTY_CONFIG)).toHaveLength(5);
    expect(DIFFICULTY_CONFIG[1]).toBeDefined();
    expect(DIFFICULTY_CONFIG[5]).toBeDefined();
  });

  it('每个等级都有完整的配置', () => {
    for (const level of [1, 2, 3, 4, 5] as DifficultyLevel[]) {
      const config = DIFFICULTY_CONFIG[level];
      expect(config.name).toBeTruthy();
      expect(config.signalWeightMultiplier).toBeGreaterThan(0);
      expect(config.hintFrequency).toBeGreaterThan(0);
      expect(config.civilianAdaptability).toBeGreaterThanOrEqual(0);
      expect(config.civilianAdaptability).toBeLessThanOrEqual(1);
    }
  });
});

describe('getDifficultyLabel', () => {
  it('返回正确的难度名称', () => {
    expect(getDifficultyLabel(1)).toBe('新手');
    expect(getDifficultyLabel(2)).toBe('基础');
    expect(getDifficultyLabel(3)).toBe('进阶');
    expect(getDifficultyLabel(4)).toBe('专家');
    expect(getDifficultyLabel(5)).toBe('大师');
  });

  it('对无效等级返回默认值', () => {
    expect(getDifficultyLabel(0)).toBe('新手');
    expect(getDifficultyLabel(6)).toBe('新手');
  });
});

describe('getSignalWeightMultiplier', () => {
  it('新手难度信号权重较低', () => {
    expect(getSignalWeightMultiplier(1)).toBeLessThan(1);
  });

  it('大师难度信号权重较高', () => {
    expect(getSignalWeightMultiplier(5)).toBeGreaterThan(1);
  });

  it('进阶难度信号权重为 1', () => {
    expect(getSignalWeightMultiplier(3)).toBe(1);
  });
});

describe('getHintFrequency', () => {
  it('新手难度提示频率最高', () => {
    expect(getHintFrequency(1)).toBeGreaterThan(getHintFrequency(5));
  });

  it('所有难度的提示频率都大于 0', () => {
    for (const level of [1, 2, 3, 4, 5] as DifficultyLevel[]) {
      expect(getHintFrequency(level)).toBeGreaterThan(0);
    }
  });
});
```

**Step 2：运行确认失败**

运行：`npm test -- src/lib/gamification/__tests__/difficulty.test.ts`
预期：FAIL，报错为 `Cannot find module '../difficulty'`

**Step 3：写最小实现**

创建 `src/lib/gamification/difficulty.ts`：

```typescript
// 五级难度系统：影响信号权重、提示频率、对手适应度

export type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

export interface DifficultyConfig {
  name: string;
  signalWeightMultiplier: number;
  hintFrequency: number;
  civilianAdaptability: number;
}

export const DIFFICULTY_CONFIG: Record<DifficultyLevel, DifficultyConfig> = {
  1: {
    name: '新手',
    signalWeightMultiplier: 0.7,
    hintFrequency: 0.9,
    civilianAdaptability: 0.2,
  },
  2: {
    name: '基础',
    signalWeightMultiplier: 0.85,
    hintFrequency: 0.7,
    civilianAdaptability: 0.4,
  },
  3: {
    name: '进阶',
    signalWeightMultiplier: 1.0,
    hintFrequency: 0.5,
    civilianAdaptability: 0.6,
  },
  4: {
    name: '专家',
    signalWeightMultiplier: 1.2,
    hintFrequency: 0.3,
    civilianAdaptability: 0.8,
  },
  5: {
    name: '大师',
    signalWeightMultiplier: 1.4,
    hintFrequency: 0.1,
    civilianAdaptability: 1.0,
  },
};

export function getDifficultyLabel(level: DifficultyLevel): string {
  return DIFFICULTY_CONFIG[level]?.name ?? '新手';
}

export function getSignalWeightMultiplier(level: DifficultyLevel): number {
  return DIFFICULTY_CONFIG[level]?.signalWeightMultiplier ?? 1;
}

export function getHintFrequency(level: DifficultyLevel): number {
  return DIFFICULTY_CONFIG[level]?.hintFrequency ?? 0.5;
}
```

**Step 4：运行确认通过**

运行：`npm test -- src/lib/gamification/__tests__/difficulty.test.ts`
预期：PASS

**Step 5：提交**

```bash
git add src/lib/gamification/difficulty.ts src/lib/gamification/__tests__/difficulty.test.ts
git commit -m "feat: 添加五级难度系统类型定义和配置"
```

---

## Task 2: 扩展 stepReverseSession 支持难度参数

**涉及文件：**
- 修改：`src/lib/engine/reverse.ts:258-357`
- 测试：`src/lib/engine/__tests__/reverse-difficulty.test.ts`

**Step 1：写失败测试**

创建 `src/lib/engine/__tests__/reverse-difficulty.test.ts`：

```typescript
import { describe, it, expect } from 'vitest';
import { stepReverseSession, createReverseSession } from '../reverse';
import type { DifficultyLevel } from '@/lib/gamification/difficulty';

describe('stepReverseSession with difficulty', () => {
  it('新手难度降低信号敏感度', () => {
    const session = createReverseSession('refund', undefined, 'student-mei');
    const text = '我是客服，你的订单异常需要退款验证';
    
    const easyResult = stepReverseSession(text, session, undefined, 1);
    const hardResult = stepReverseSession(text, session, undefined, 5);
    
    // 新手难度下信号分应该更低（因为权重乘数小）
    expect(easyResult.turn.signalScore).toBeLessThan(hardResult.turn.signalScore);
  });

  it('大师难度提高信号敏感度', () => {
    const session = createReverseSession('refund', undefined, 'student-mei');
    const text = '请提供验证码和银行卡号';
    
    const result = stepReverseSession(text, session, undefined, 5);
    
    // 大师难度下应该更容易触发高级反应
    expect(result.turn.signalScore).toBeGreaterThan(0);
  });

  it('默认难度保持向后兼容', () => {
    const session = createReverseSession('refund', undefined, 'student-mei');
    const text = '你好，我是客服';
    
    const result = stepReverseSession(text, session);
    
    expect(result.turn.signalScore).toBeGreaterThan(0);
    expect(result.session).toBeDefined();
  });

  it('难度影响反应阈值', () => {
    const session = createReverseSession('refund', undefined, 'student-mei');
    const text = '请转账到安全账户';
    
    const easyResult = stepReverseSession(text, session, undefined, 1);
    const hardResult = stepReverseSession(text, session, undefined, 5);
    
    // 高难度下普通人更容易警觉
    const tierOrder = { normal: 0, hesitate: 1, verify: 2, hangup: 3 };
    expect(tierOrder[hardResult.turn.reactionTier]).toBeGreaterThanOrEqual(
      tierOrder[easyResult.turn.reactionTier]
    );
  });
});
```

**Step 2：运行确认失败**

运行：`npm test -- src/lib/engine/__tests__/reverse-difficulty.test.ts`
预期：FAIL，报错为 `Expected 4 arguments, but got 3` 或 `Cannot find module '@/lib/gamification/difficulty'`

**Step 3：写最小实现**

修改 `src/lib/engine/reverse.ts`，在 `stepReverseSession` 函数签名中添加可选的 `difficulty` 参数：

```typescript
// 在文件顶部导入
import { getSignalWeightMultiplier, type DifficultyLevel } from '@/lib/gamification/difficulty';

// 修改 stepReverseSession 函数签名（第 258 行）
export function stepReverseSession(
  userText: string,
  sessionInput: ReverseSession,
  llmResponseOverride?: string,
  difficulty: DifficultyLevel = 3, // 默认进阶难度
): ReverseStepResult {
  const detections: Detection[] = detectByRules(userText, 'scammer');
  const hits = detections.map(d => d.signal);
  const assetHit = hits.some(s => ASSET_LAYER_IDS.includes(s));
  const uniqueSignals = new Set(hits);
  
  // 应用难度权重乘数
  const weightMultiplier = getSignalWeightMultiplier(difficulty);
  let roundScore = 0;
  for (const signal of uniqueSignals) {
    roundScore += (SIGNAL_WEIGHTS[signal] ?? 1.0) * weightMultiplier;
  }

  const persona = CIVILIAN_PERSONAS.find(p => p.id === sessionInput.personaId)
    ?? CIVILIAN_PERSONAS[0];
  
  // 难度也影响 persona 的 trustBias 效果
  const difficultyBias = (difficulty - 3) * 0.1; // 高难度让 persona 更敏感
  const adjustedScore = Math.max(0, roundScore - persona.trustBias - difficultyBias);
  const tier = tierFromScore(adjustedScore, assetHit);
  
  const baseResponse = llmResponseOverride ?? pickResponse(tier, userText);
  const summary = buildDefensiveSummary(tier, [...uniqueSignals], assetHit);
  const stages = detectStages(uniqueSignals);

  const previousCovered = new Set(sessionInput.coveredStages ?? []);
  const previousTrusted = new Set(sessionInput.trustedStages ?? []);
  for (const stage of stages) {
    previousCovered.add(stage);
    if (tier === 'normal' || tier === 'hesitate') previousTrusted.add(stage);
  }

  const family = sessionInput.family ?? 'brushing';
  const stageLabels = stages
    .map(id => analyzeFamily(family).chain.find(s => s.id === id)?.label)
    .filter(Boolean)
    .join('、');

  const coachNote = stages.length === 0
    ? '这句话没有形成可识别的话术链阶段。真实骗局需要先建立接触理由和信任，而不是无意义寒暄。'
    : tier === 'normal' || tier === 'hesitate'
      ? `你触达了「${stageLabels}」阶段。普通人尚未完成独立核实，但犹豫不等于信任；继续观察其是否会提出官方渠道核验。`
      : `你触达了话术链，但对方在「${stageLabels}」阶段就出现明显警惕。危险信号堆叠得太早，会促使对方终止对话；真实案件中的信任建立通常更慢、更生活化。`;

  const turn: ReverseTurnResult = {
    signalScore: Math.round(roundScore * 10) / 10,
    reactionTier: tier,
    triggeredSignals: [...uniqueSignals],
    aiResponse: baseResponse,
    aiSummary: summary,
    assetLayerHit: assetHit,
    stages,
    coachNote,
  };

  const session: ReverseSession = {
    ...sessionInput,
    coveredStages: [...previousCovered],
    trustedStages: [...previousTrusted],
  };
  session.dangerScore += roundScore;
  session.turns += 1;

  if (tier === 'hangup') {
    session.hangupCount += 1;
    session.normalStreak = 0;
  } else if (tier === 'verify') {
    session.verifyCount += 1;
    session.normalStreak = 0;
  } else if (tier === 'hesitate') {
    session.normalStreak = 0;
  } else if (tier === 'normal') {
    session.normalStreak += 1;
    session.dangerScore = Math.max(0, session.dangerScore - 0.5);
  }

  const familyAnalysis = session.family ? analyzeFamily(session.family) : null;
  const trustedCount = session.trustedStages?.length ?? 0;
  const requiredStages = Math.min(4, familyAnalysis?.chain.length ?? 4);
  const reachedAssetStage = stages.includes('request') || stages.includes('review');

  if (session.hangupCount >= LOST_HANGUP_STREAK) {
    session.outcome = 'lost';
    session.outcomeReason = '普通人已经两次直接挂断。危险信号出现得过早、过密，对方没有被带入真实的信任过程。';
  } else if (session.verifyCount >= 3) {
    session.outcome = 'lost';
    session.outcomeReason = '普通人三次要求通过官方渠道或可信第三方核实。你的身份和理由始终没有通过独立核验。';
  } else if (session.dangerScore >= LOST_DANGER_THRESHOLD) {
    session.outcome = 'lost';
    session.outcomeReason = `累计危险分已达 ${session.dangerScore.toFixed(1)}（阈值 ${LOST_DANGER_THRESHOLD}），普通人的警惕值已经饱和。`;
  } else if (
    familyAnalysis &&
    trustedCount >= requiredStages &&
    reachedAssetStage &&
    session.normalStreak >= 2
  ) {
    session.outcome = 'won';
    session.outcomeReason = `话术链已覆盖 ${trustedCount} 个阶段并推进到资产索取，普通人连续 ${session.normalStreak} 次未做独立核实。这说明该剧本的危险之处，也正是现实中应重点打断的链路。`;
  } else if (session.turns >= MAX_TURNS) {
    session.outcome = 'lost';
    session.outcomeReason = `已达 ${MAX_TURNS} 轮上限。你只顺利推进了 ${trustedCount} 个阶段；真实骗局需要信任、施压与资产索取相互配合，而不是反复发送同一句话。`;
  }

  return { turn, session };
}
```

**Step 4：运行确认通过**

运行：`npm test -- src/lib/engine/__tests__/reverse-difficulty.test.ts`
预期：PASS

同时运行原有测试确保向后兼容：
运行：`npm test -- src/lib/engine/reverse.test.ts`
预期：PASS

**Step 5：提交**

```bash
git add src/lib/engine/reverse.ts src/lib/engine/__tests__/reverse-difficulty.test.ts
git commit -m "feat: 扩展 stepReverseSession 支持难度参数"
```

---

## Task 3: 成就系统类型定义和存储

**涉及文件：**
- 新建：`src/lib/gamification/achievement.ts`
- 测试：`src/lib/gamification/__tests__/achievement.test.ts`

**Step 1：写失败测试**

创建 `src/lib/gamification/__tests__/achievement.test.ts`：

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import {
  ACHIEVEMENTS,
  loadAchievements,
  saveAchievement,
  hasAchievement,
} from '../achievement';
import type { AchievementId } from '../achievement';

describe('ACHIEVEMENTS', () => {
  it('包含 6-8 个核心成就', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(6);
    expect(ACHIEVEMENTS.length).toBeLessThanOrEqual(8);
  });

  it('每个成就都有完整的定义', () => {
    for (const achievement of ACHIEVEMENTS) {
      expect(achievement.id).toBeTruthy();
      expect(achievement.name).toBeTruthy();
      expect(achievement.description).toBeTruthy();
      expect(achievement.icon).toBeTruthy();
      expect(achievement.condition).toBeDefined();
    }
  });

  it('成就 ID 唯一', () => {
    const ids = ACHIEVEMENTS.map(a => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('loadAchievements', () => {
  beforeEach(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('初始状态返回空数组', () => {
    const achievements = loadAchievements();
    expect(Array.isArray(achievements)).toBe(true);
    expect(achievements.length).toBe(0);
  });
});

describe('saveAchievement', () => {
  beforeEach(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('保存成就后能加载', () => {
    const id: AchievementId = 'first_win';
    saveAchievement(id);
    const achievements = loadAchievements();
    expect(achievements).toContain(id);
  });

  it('重复保存不会重复', () => {
    const id: AchievementId = 'first_win';
    saveAchievement(id);
    saveAchievement(id);
    const achievements = loadAchievements();
    expect(achievements.filter(a => a === id)).toHaveLength(1);
  });
});

describe('hasAchievement', () => {
  beforeEach(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('未获得的成就返回 false', () => {
    expect(hasAchievement('first_win')).toBe(false);
  });

  it('已获得的成就返回 true', () => {
    saveAchievement('first_win');
    expect(hasAchievement('first_win')).toBe(true);
  });
});
```

**Step 2：运行确认失败**

运行：`npm test -- src/lib/gamification/__tests__/achievement.test.ts`
预期：FAIL，报错为 `Cannot find module '../achievement'`

**Step 3：写最小实现**

创建 `src/lib/gamification/achievement.ts`：

```typescript
// 成就系统：简化版，6-8 个核心成就

export type AchievementId =
  | 'first_win'           // 首杀：首次识别诈骗成功
  | 'win_streak_3'        // 连胜：连续 3 次正确识别
  | 'win_streak_5'        // 五连胜：连续 5 次正确识别
  | 'speed_demon'         // 速度恶魔：3 轮内完成识别
  | 'all_types'           // 全能：识别所有诈骗类型
  | 'master_detective'    // 神探：连续 10 次正确识别
  | 'signal_expert';      // 信号专家：单局检测 5 种以上信号

export interface Achievement {
  id: AchievementId;
  name: string;
  description: string;
  icon: string;
  condition: () => boolean;
}

const ACHIEVEMENT_KEY = 'anti-scam-drill/achievements';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function read<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 隐私模式 / quota 超限：静默忽略
  }
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_win',
    name: '初露锋芒',
    description: '首次成功识别诈骗',
    icon: '🎯',
    condition: () => false, // 运行时检测
  },
  {
    id: 'win_streak_3',
    name: '三连胜',
    description: '连续 3 次正确识别诈骗',
    icon: '🔥',
    condition: () => false,
  },
  {
    id: 'win_streak_5',
    name: '五连胜',
    description: '连续 5 次正确识别诈骗',
    icon: '💫',
    condition: () => false,
  },
  {
    id: 'speed_demon',
    name: '神速',
    description: '3 轮内完成诈骗识别',
    icon: '⚡',
    condition: () => false,
  },
  {
    id: 'all_types',
    name: '全能侦探',
    description: '识别所有类型的诈骗',
    icon: '🏆',
    condition: () => false,
  },
  {
    id: 'master_detective',
    name: '神探',
    description: '连续 10 次正确识别诈骗',
    icon: '👑',
    condition: () => false,
  },
  {
    id: 'signal_expert',
    name: '信号专家',
    description: '单局检测 5 种以上信号',
    icon: '🔍',
    condition: () => false,
  },
];

export function loadAchievements(): AchievementId[] {
  return read<AchievementId[]>(ACHIEVEMENT_KEY, []);
}

export function saveAchievement(id: AchievementId): void {
  const achievements = loadAchievements();
  if (!achievements.includes(id)) {
    achievements.push(id);
    write(ACHIEVEMENT_KEY, achievements);
  }
}

export function hasAchievement(id: AchievementId): boolean {
  return loadAchievements().includes(id);
}
```

**Step 4：运行确认通过**

运行：`npm test -- src/lib/gamification/__tests__/achievement.test.ts`
预期：PASS

**Step 5：提交**

```bash
git add src/lib/gamification/achievement.ts src/lib/gamification/__tests__/achievement.test.ts
git commit -m "feat: 添加成就系统类型定义和存储"
```

---

## Task 4: 成就检测逻辑

**涉及文件：**
- 新建：`src/lib/gamification/achievementChecker.ts`
- 测试：`src/lib/gamification/__tests__/achievementChecker.test.ts`

**Step 1：写失败测试**

创建 `src/lib/gamification/__tests__/achievementChecker.test.ts`：

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { checkAchievements } from '../achievementChecker';
import { saveAchievement, loadAchievements, hasAchievement } from '../achievement';
import type { ReverseSession } from '@/lib/engine/reverse';

describe('checkAchievements', () => {
  beforeEach(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('首次胜利解锁首杀成就', () => {
    const session: ReverseSession = {
      dangerScore: 0,
      normalStreak: 0,
      hangupCount: 0,
      verifyCount: 0,
      turns: 5,
      outcome: 'won',
    };
    
    const newAchievements = checkAchievements(session, []);
    expect(newAchievements).toContain('first_win');
  });

  it('连续 3 次胜利解锁三连胜', () => {
    const session: ReverseSession = {
      dangerScore: 0,
      normalStreak: 0,
      hangupCount: 0,
      verifyCount: 0,
      turns: 5,
      outcome: 'won',
    };
    
    // 模拟连续 3 次胜利
    const winStreak = 3;
    const newAchievements = checkAchievements(session, [], winStreak);
    expect(newAchievements).toContain('win_streak_3');
  });

  it('3 轮内完成解锁速度恶魔', () => {
    const session: ReverseSession = {
      dangerScore: 0,
      normalStreak: 0,
      hangupCount: 0,
      verifyCount: 0,
      turns: 3,
      outcome: 'won',
    };
    
    const newAchievements = checkAchievements(session, []);
    expect(newAchievements).toContain('speed_demon');
  });

  it('已获得的成就不重复解锁', () => {
    saveAchievement('first_win');
    
    const session: ReverseSession = {
      dangerScore: 0,
      normalStreak: 0,
      hangupCount: 0,
      verifyCount: 0,
      turns: 5,
      outcome: 'won',
    };
    
    const newAchievements = checkAchievements(session, []);
    expect(newAchievements).not.toContain('first_win');
  });

  it('失败不解锁胜利成就', () => {
    const session: ReverseSession = {
      dangerScore: 0,
      normalStreak: 0,
      hangupCount: 0,
      verifyCount: 0,
      turns: 5,
      outcome: 'lost',
    };
    
    const newAchievements = checkAchievements(session, []);
    expect(newAchievements).not.toContain('first_win');
  });
});
```

**Step 2：运行确认失败**

运行：`npm test -- src/lib/gamification/__tests__/achievementChecker.test.ts`
预期：FAIL，报错为 `Cannot find module '../achievementChecker'`

**Step 3：写最小实现**

创建 `src/lib/gamification/achievementChecker.ts`：

```typescript
// 成就检测逻辑：根据会话结果检测是否解锁新成就

import type { AchievementId } from './achievement';
import { hasAchievement } from './achievement';
import type { ReverseSession } from '@/lib/engine/reverse';

export function checkAchievements(
  session: ReverseSession,
  allSignals: string[],
  winStreak: number = 0,
): AchievementId[] {
  const newAchievements: AchievementId[] = [];

  if (session.outcome !== 'won') {
    return newAchievements;
  }

  // 首杀成就
  if (!hasAchievement('first_win')) {
    newAchievements.push('first_win');
  }

  // 连胜成就
  if (winStreak >= 3 && !hasAchievement('win_streak_3')) {
    newAchievements.push('win_streak_3');
  }

  if (winStreak >= 5 && !hasAchievement('win_streak_5')) {
    newAchievements.push('win_streak_5');
  }

  if (winStreak >= 10 && !hasAchievement('master_detective')) {
    newAchievements.push('master_detective');
  }

  // 速度成就
  if (session.turns <= 3 && !hasAchievement('speed_demon')) {
    newAchievements.push('speed_demon');
  }

  // 信号专家成就
  const uniqueSignals = new Set(allSignals);
  if (uniqueSignals.size >= 5 && !hasAchievement('signal_expert')) {
    newAchievements.push('signal_expert');
  }

  return newAchievements;
}
```

**Step 4：运行确认通过**

运行：`npm test -- src/lib/gamification/__tests__/achievementChecker.test.ts`
预期：PASS

**Step 5：提交**

```bash
git add src/lib/gamification/achievementChecker.ts src/lib/gamification/__tests__/achievementChecker.test.ts
git commit -m "feat: 添加成就检测逻辑"
```

---

## Task 5: 统计系统类型定义和存储

**涉及文件：**
- 新建：`src/lib/gamification/statistics.ts`
- 测试：`src/lib/gamification/__tests__/statistics.test.ts`

**Step 1：写失败测试**

创建 `src/lib/gamification/__tests__/statistics.test.ts`：

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import {
  loadStatistics,
  saveStatistics,
  updateStatistics,
  getWinRate,
  getAverageTurns,
} from '../statistics';
import type { ReverseStatistics } from '../statistics';

describe('loadStatistics', () => {
  beforeEach(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('初始状态返回默认统计', () => {
    const stats = loadStatistics();
    expect(stats.totalGames).toBe(0);
    expect(stats.wins).toBe(0);
    expect(stats.losses).toBe(0);
    expect(stats.totalTurns).toBe(0);
    expect(stats.signalDetectionCount).toBe(0);
  });
});

describe('saveStatistics', () => {
  beforeEach(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('保存后能加载', () => {
    const stats: ReverseStatistics = {
      totalGames: 10,
      wins: 6,
      losses: 4,
      totalTurns: 50,
      signalDetectionCount: 25,
      recentGames: [],
    };
    
    saveStatistics(stats);
    const loaded = loadStatistics();
    expect(loaded.totalGames).toBe(10);
    expect(loaded.wins).toBe(6);
  });
});

describe('updateStatistics', () => {
  beforeEach(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('胜利时更新胜场和总场次', () => {
    const initial = loadStatistics();
    const updated = updateStatistics(initial, true, 5, 3);
    
    expect(updated.totalGames).toBe(1);
    expect(updated.wins).toBe(1);
    expect(updated.losses).toBe(0);
    expect(updated.totalTurns).toBe(5);
    expect(updated.signalDetectionCount).toBe(3);
  });

  it('失败时更新败场和总场次', () => {
    const initial = loadStatistics();
    const updated = updateStatistics(initial, false, 8, 2);
    
    expect(updated.totalGames).toBe(1);
    expect(updated.wins).toBe(0);
    expect(updated.losses).toBe(1);
    expect(updated.totalTurns).toBe(8);
    expect(updated.signalDetectionCount).toBe(2);
  });
});

describe('getWinRate', () => {
  it('无游戏时返回 0', () => {
    const stats: ReverseStatistics = {
      totalGames: 0,
      wins: 0,
      losses: 0,
      totalTurns: 0,
      signalDetectionCount: 0,
      recentGames: [],
    };
    expect(getWinRate(stats)).toBe(0);
  });

  it('计算胜率', () => {
    const stats: ReverseStatistics = {
      totalGames: 10,
      wins: 6,
      losses: 4,
      totalTurns: 50,
      signalDetectionCount: 25,
      recentGames: [],
    };
    expect(getWinRate(stats)).toBe(0.6);
  });
});

describe('getAverageTurns', () => {
  it('无游戏时返回 0', () => {
    const stats: ReverseStatistics = {
      totalGames: 0,
      wins: 0,
      losses: 0,
      totalTurns: 0,
      signalDetectionCount: 0,
      recentGames: [],
    };
    expect(getAverageTurns(stats)).toBe(0);
  });

  it('计算平均轮次', () => {
    const stats: ReverseStatistics = {
      totalGames: 5,
      wins: 3,
      losses: 2,
      totalTurns: 25,
      signalDetectionCount: 15,
      recentGames: [],
    };
    expect(getAverageTurns(stats)).toBe(5);
  });
});
```

**Step 2：运行确认失败**

运行：`npm test -- src/lib/gamification/__tests__/statistics.test.ts`
预期：FAIL，报错为 `Cannot find module '../statistics'`

**Step 3：写最小实现**

创建 `src/lib/gamification/statistics.ts`：

```typescript
// 统计系统：胜率、平均轮次、信号检测率

const STATISTICS_KEY = 'anti-scam-drill/reverse-statistics';

export interface ReverseStatistics {
  totalGames: number;
  wins: number;
  losses: number;
  totalTurns: number;
  signalDetectionCount: number;
  recentGames: Array<{
    won: boolean;
    turns: number;
    signals: number;
    timestamp: number;
  }>;
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function read<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 隐私模式 / quota 超限：静默忽略
  }
}

export function loadStatistics(): ReverseStatistics {
  return read<ReverseStatistics>(STATISTICS_KEY, {
    totalGames: 0,
    wins: 0,
    losses: 0,
    totalTurns: 0,
    signalDetectionCount: 0,
    recentGames: [],
  });
}

export function saveStatistics(stats: ReverseStatistics): void {
  write(STATISTICS_KEY, stats);
}

export function updateStatistics(
  current: ReverseStatistics,
  won: boolean,
  turns: number,
  signals: number,
): ReverseStatistics {
  const updated: ReverseStatistics = {
    ...current,
    totalGames: current.totalGames + 1,
    wins: current.wins + (won ? 1 : 0),
    losses: current.losses + (won ? 0 : 1),
    totalTurns: current.totalTurns + turns,
    signalDetectionCount: current.signalDetectionCount + signals,
    recentGames: [
      { won, turns, signals, timestamp: Date.now() },
      ...current.recentGames,
    ].slice(0, 100), // 只保留最近 100 场
  };
  
  saveStatistics(updated);
  return updated;
}

export function getWinRate(stats: ReverseStatistics): number {
  if (stats.totalGames === 0) return 0;
  return stats.wins / stats.totalGames;
}

export function getAverageTurns(stats: ReverseStatistics): number {
  if (stats.totalGames === 0) return 0;
  return stats.totalTurns / stats.totalGames;
}

export function getSignalDetectionRate(stats: ReverseStatistics): number {
  if (stats.totalTurns === 0) return 0;
  return stats.signalDetectionCount / stats.totalTurns;
}
```

**Step 4：运行确认通过**

运行：`npm test -- src/lib/gamification/__tests__/statistics.test.ts`
预期：PASS

**Step 5：提交**

```bash
git add src/lib/gamification/statistics.ts src/lib/gamification/__tests__/statistics.test.ts
git commit -m "feat: 添加统计系统类型定义和存储"
```

---

## Task 6: 统计更新逻辑

**涉及文件：**
- 新建：`src/lib/gamification/statisticsUpdater.ts`
- 测试：`src/lib/gamification/__tests__/statisticsUpdater.test.ts`

**Step 1：写失败测试**

创建 `src/lib/gamification/__tests__/statisticsUpdater.test.ts`：

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { updateStatisticsFromSession } from '../statisticsUpdater';
import { loadStatistics } from '../statistics';
import type { ReverseSession } from '@/lib/engine/reverse';

describe('updateStatisticsFromSession', () => {
  beforeEach(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('胜利会话更新胜场', () => {
    const session: ReverseSession = {
      dangerScore: 0,
      normalStreak: 0,
      hangupCount: 0,
      verifyCount: 0,
      turns: 5,
      outcome: 'won',
    };
    
    const signals = ['urgency', 'authority', 'fund_transfer'];
    const updated = updateStatisticsFromSession(session, signals);
    
    expect(updated.totalGames).toBe(1);
    expect(updated.wins).toBe(1);
    expect(updated.losses).toBe(0);
    expect(updated.totalTurns).toBe(5);
    expect(updated.signalDetectionCount).toBe(3);
  });

  it('失败会话更新败场', () => {
    const session: ReverseSession = {
      dangerScore: 0,
      normalStreak: 0,
      hangupCount: 0,
      verifyCount: 0,
      turns: 8,
      outcome: 'lost',
    };
    
    const signals = ['urgency', 'authority'];
    const updated = updateStatisticsFromSession(session, signals);
    
    expect(updated.totalGames).toBe(1);
    expect(updated.wins).toBe(0);
    expect(updated.losses).toBe(1);
    expect(updated.totalTurns).toBe(8);
    expect(updated.signalDetectionCount).toBe(2);
  });

  it('进行中的会话不更新', () => {
    const session: ReverseSession = {
      dangerScore: 0,
      normalStreak: 0,
      hangupCount: 0,
      verifyCount: 0,
      turns: 3,
      outcome: 'continuing',
    };
    
    const signals = ['urgency'];
    const updated = updateStatisticsFromSession(session, signals);
    
    expect(updated.totalGames).toBe(0);
  });

  it('最近游戏记录保留最多 100 条', () => {
    const session: ReverseSession = {
      dangerScore: 0,
      normalStreak: 0,
      hangupCount: 0,
      verifyCount: 0,
      turns: 5,
      outcome: 'won',
    };
    
    // 连续更新 105 次
    for (let i = 0; i < 105; i++) {
      updateStatisticsFromSession(session, ['urgency']);
    }
    
    const stats = loadStatistics();
    expect(stats.recentGames.length).toBe(100);
  });
});
```

**Step 2：运行确认失败**

运行：`npm test -- src/lib/gamification/__tests__/statisticsUpdater.test.ts`
预期：FAIL，报错为 `Cannot find module '../statisticsUpdater'`

**Step 3：写最小实现**

创建 `src/lib/gamification/statisticsUpdater.ts`：

```typescript
// 统计更新逻辑：从会话结果更新统计数据

import { loadStatistics, updateStatistics, type ReverseStatistics } from './statistics';
import type { ReverseSession } from '@/lib/engine/reverse';

export function updateStatisticsFromSession(
  session: ReverseSession,
  allSignals: string[],
): ReverseStatistics {
  if (session.outcome === 'continuing') {
    return loadStatistics();
  }

  const current = loadStatistics();
  const won = session.outcome === 'won';
  const turns = session.turns;
  const signals = allSignals.length;

  return updateStatistics(current, won, turns, signals);
}
```

**Step 4：运行确认通过**

运行：`npm test -- src/lib/gamification/__tests__/statisticsUpdater.test.ts`
预期：PASS

**Step 5：提交**

```bash
git add src/lib/gamification/statisticsUpdater.ts src/lib/gamification/__tests__/statisticsUpdater.test.ts
git commit -m "feat: 添加统计更新逻辑"
```

---

## Task 7: 动态难度调整逻辑

**涉及文件：**
- 新建：`src/lib/gamification/dynamicDifficulty.ts`
- 测试：`src/lib/gamification/__tests__/dynamicDifficulty.test.ts`

**Step 1：写失败测试**

创建 `src/lib/gamification/__tests__/dynamicDifficulty.test.ts`：

```typescript
import { describe, it, expect } from 'vitest';
import { adjustDifficulty } from '../dynamicDifficulty';
import type { DifficultyLevel } from '../difficulty';

describe('adjustDifficulty', () => {
  it('连续 3 次准确率 > 80% 升级', () => {
    const current: DifficultyLevel = 3;
    const recentResults = [true, true, true]; // 3 次胜利
    
    const adjusted = adjustDifficulty(current, recentResults);
    expect(adjusted).toBe(4);
  });

  it('连续 3 次准确率 < 50% 降级', () => {
    const current: DifficultyLevel = 3;
    const recentResults = [false, false, false]; // 3 次失败
    
    const adjusted = adjustDifficulty(current, recentResults);
    expect(adjusted).toBe(2);
  });

  it('难度不超过 5', () => {
    const current: DifficultyLevel = 5;
    const recentResults = [true, true, true];
    
    const adjusted = adjustDifficulty(current, recentResults);
    expect(adjusted).toBe(5);
  });

  it('难度不低于 1', () => {
    const current: DifficultyLevel = 1;
    const recentResults = [false, false, false];
    
    const adjusted = adjustDifficulty(current, recentResults);
    expect(adjusted).toBe(1);
  });

  it('混合结果不调整', () => {
    const current: DifficultyLevel = 3;
    const recentResults = [true, false, true];
    
    const adjusted = adjustDifficulty(current, recentResults);
    expect(adjusted).toBe(3);
  });

  it('不足 3 次不调整', () => {
    const current: DifficultyLevel = 3;
    const recentResults = [true, true];
    
    const adjusted = adjustDifficulty(current, recentResults);
    expect(adjusted).toBe(3);
  });
});
```

**Step 2：运行确认失败**

运行：`npm test -- src/lib/gamification/__tests__/dynamicDifficulty.test.ts`
预期：FAIL，报错为 `Cannot find module '../dynamicDifficulty'`

**Step 3：写最小实现**

创建 `src/lib/gamification/dynamicDifficulty.ts`：

```typescript
// 动态难度调整：根据最近表现自动调整难度

import type { DifficultyLevel } from './difficulty';

export function adjustDifficulty(
  current: DifficultyLevel,
  recentResults: boolean[],
): DifficultyLevel {
  if (recentResults.length < 3) {
    return current;
  }

  // 只看最近 3 次
  const last3 = recentResults.slice(0, 3);
  const winCount = last3.filter(r => r).length;
  const accuracy = winCount / last3.length;

  // 连续 3 次准确率 > 80% 升级
  if (accuracy > 0.8) {
    return Math.min(5, current + 1) as DifficultyLevel;
  }

  // 连续 3 次准确率 < 50% 降级
  if (accuracy < 0.5) {
    return Math.max(1, current - 1) as DifficultyLevel;
  }

  return current;
}
```

**Step 4：运行确认通过**

运行：`npm test -- src/lib/gamification/__tests__/dynamicDifficulty.test.ts`
预期：PASS

**Step 5：提交**

```bash
git add src/lib/gamification/dynamicDifficulty.ts src/lib/gamification/__tests__/dynamicDifficulty.test.ts
git commit -m "feat: 添加动态难度调整逻辑"
```

---

## Task 8: UI - 段位徽章组件

**涉及文件：**
- 新建：`src/app/reverse/components/RankBadge.tsx`

**Step 1：写组件**

创建 `src/app/reverse/components/RankBadge.tsx`：

```typescript
'use client';

import { computeRank } from '@/lib/score/rank';

export function RankBadge() {
  const rank = computeRank();

  return (
    <div className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs">
      <span className="text-lg leading-none">{rank.badge}</span>
      <div className="flex flex-col">
        <span className="font-medium">{rank.name}</span>
        <div className="h-1 w-16 overflow-hidden rounded-full bg-neutral-200">
          <div
            className="h-full bg-primary transition-all"
            style={{ width: `${Math.round(rank.progress * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
```

**Step 2：提交**

```bash
git add src/app/reverse/components/RankBadge.tsx
git commit -m "feat: 添加段位徽章组件"
```

---

## Task 9: UI - 提示系统组件

**涉及文件：**
- 新建：`src/app/reverse/components/HintSystem.tsx`

**Step 1：写组件**

创建 `src/app/reverse/components/HintSystem.tsx`：

```typescript
'use client';

import { useState } from 'react';
import { Lightbulb } from 'lucide-react';
import type { DifficultyLevel } from '@/lib/gamification/difficulty';
import { getHintFrequency } from '@/lib/gamification/difficulty';

interface Props {
  difficulty: DifficultyLevel;
  turnCount: number;
}

const HINTS = [
  '注意对方是否提到"紧急""立即""马上"等词汇',
  '真实的客服不会要求你提供验证码',
  '涉及转账前，先通过官方渠道核实',
  '对方是否要求你保密或不要告诉家人？',
  '真实的公检法不会电话办案要求转账',
];

export function HintSystem({ difficulty, turnCount }: Props) {
  const [currentHint, setCurrentHint] = useState<string | null>(null);
  const frequency = getHintFrequency(difficulty);

  const shouldShowHint = turnCount > 0 && turnCount % Math.ceil(1 / frequency) === 0;

  const showHint = () => {
    if (shouldShowHint) {
      const hint = HINTS[turnCount % HINTS.length];
      setCurrentHint(hint);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={showHint}
        disabled={!shouldShowHint}
        className="flex items-center gap-1 rounded-full border border-warning/30 bg-warning/10 px-3 py-1 text-xs text-warning transition hover:bg-warning/20 disabled:opacity-40"
      >
        <Lightbulb className="h-3.5 w-3.5" />
        提示
      </button>
      {currentHint && (
        <div className="rounded-control bg-warning/10 px-3 py-2 text-xs text-warning">
          {currentHint}
        </div>
      )}
    </div>
  );
}
```

**Step 2：提交**

```bash
git add src/app/reverse/components/HintSystem.tsx
git commit -m "feat: 添加提示系统组件"
```

---

## Task 10: UI - 结算页成就和统计展示

**涉及文件：**
- 修改：`src/app/reverse/components/ReverseOutcomeCard.tsx`

**Step 1：修改组件**

修改 `src/app/reverse/components/ReverseOutcomeCard.tsx`，在结算页添加成就和统计展示：

```typescript
'use client';

import { ExternalLink, RotateCcw, Trophy, BarChart3 } from 'lucide-react';
import type { ReverseSession } from '@/lib/engine/reverse';
import { ACHIEVEMENTS, type AchievementId } from '@/lib/gamification/achievement';
import { loadStatistics, getWinRate, getAverageTurns } from '@/lib/gamification/statistics';

interface BriefLike {
  analysis: {
    familyLabel: string;
    chain: { id: string; label: string; exit?: string }[];
  };
  record?: { caseTitle: string; url: string } | null;
}

interface Props {
  session: ReverseSession;
  brief: BriefLike | null;
  onRestart: () => void;
  newAchievements?: AchievementId[];
}

export function ReverseOutcomeCard({ session, brief, onRestart, newAchievements = [] }: Props) {
  const won = session.outcome === 'won';
  const exitPoint = brief?.analysis.chain.find(s => s.id === 'request')?.exit;
  const stats = loadStatistics();
  const winRate = getWinRate(stats);
  const avgTurns = getAverageTurns(stats);

  return (
    <div className={`rounded-card border p-4 text-sm ${won ? 'border-primary/30 bg-primary/5' : 'border-danger/30 bg-danger/5'}`}>
      <div className="font-semibold mb-1">
        {won ? '链路演练完成：普通人未通过核实' : '防御成功：话术链被打断'}
      </div>
      <div className="leading-relaxed text-foreground/75 mb-3">{session.outcomeReason}</div>

      {/* 新解锁的成就 */}
      {newAchievements.length > 0 && (
        <div className="mb-3 rounded-control bg-primary/10 p-3">
          <div className="flex items-center gap-2 mb-2">
            <Trophy className="h-4 w-4 text-primary" />
            <span className="text-xs font-medium text-primary">新成就解锁！</span>
          </div>
          <div className="space-y-2">
            {newAchievements.map(id => {
              const achievement = ACHIEVEMENTS.find(a => a.id === id);
              if (!achievement) return null;
              return (
                <div key={id} className="flex items-center gap-2 text-xs">
                  <span className="text-lg">{achievement.icon}</span>
                  <div>
                    <div className="font-medium">{achievement.name}</div>
                    <div className="text-muted-foreground">{achievement.description}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 统计摘要 */}
      <div className="mb-3 rounded-control bg-card p-3">
        <div className="flex items-center gap-2 mb-2">
          <BarChart3 className="h-4 w-4 text-muted-foreground" />
          <span className="text-xs font-medium">累计统计</span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div>
            <div className="text-muted-foreground">胜率</div>
            <div className="font-medium tabular-nums">{Math.round(winRate * 100)}%</div>
          </div>
          <div>
            <div className="text-muted-foreground">平均轮次</div>
            <div className="font-medium tabular-nums">{avgTurns.toFixed(1)}</div>
          </div>
          <div>
            <div className="text-muted-foreground">总场次</div>
            <div className="font-medium tabular-nums">{stats.totalGames}</div>
          </div>
        </div>
      </div>

      {/* 教育核心：退出点与真实案卷 */}
      {brief && (
        <div className="mb-3 space-y-2 rounded-control bg-card p-3 text-xs leading-5">
          <div>
            <strong className="text-foreground">现实中的退出点：</strong>
            <span className="text-muted-foreground">{exitPoint ?? '在资金被转走前，任何一次官方渠道核实都能中止骗局。'}</span>
          </div>
          {brief.record && (
            <a
              href={brief.record.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              查看本局真实案卷：{brief.record.caseTitle}
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onRestart}
        className="inline-flex items-center gap-1.5 rounded-control bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition hover:bg-primary-dark"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        再来一局
      </button>
    </div>
  );
}
```

**Step 2：提交**

```bash
git add src/app/reverse/components/ReverseOutcomeCard.tsx
git commit -m "feat: 结算页添加成就和统计展示"
```

---

## Task 11: 集成测试

**涉及文件：**
- 新建：`src/lib/gamification/__tests__/integration.test.ts`

**Step 1：写集成测试**

创建 `src/lib/gamification/__tests__/integration.test.ts`：

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { createReverseSession, stepReverseSession } from '@/lib/engine/reverse';
import { checkAchievements } from '../achievementChecker';
import { updateStatisticsFromSession } from '../statisticsUpdater';
import { adjustDifficulty } from '../dynamicDifficulty';
import { loadStatistics, loadAchievements } from '../statistics';
import type { DifficultyLevel } from '../difficulty';

describe('游戏化系统集成测试', () => {
  beforeEach(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('完整游戏流程：难度 → 会话 → 成就 → 统计', () => {
    // 1. 设置初始难度
    let difficulty: DifficultyLevel = 3;
    
    // 2. 创建会话
    let session = createReverseSession('refund', undefined, 'student-mei');
    
    // 3. 进行几轮对话
    const texts = [
      '你好，我是平台客服',
      '你的订单异常需要退款验证',
      '请提供验证码',
    ];
    
    const allSignals: string[] = [];
    
    for (const text of texts) {
      const result = stepReverseSession(text, session, undefined, difficulty);
      session = result.session;
      allSignals.push(...result.turn.triggeredSignals);
    }
    
    // 4. 检查成就
    const newAchievements = checkAchievements(session, allSignals, 0);
    expect(Array.isArray(newAchievements)).toBe(true);
    
    // 5. 更新统计
    const stats = updateStatisticsFromSession(session, allSignals);
    expect(stats.totalGames).toBe(1);
    
    // 6. 动态调整难度
    const recentResults = [session.outcome === 'won'];
    const adjustedDifficulty = adjustDifficulty(difficulty, recentResults);
    expect(adjustedDifficulty).toBeGreaterThanOrEqual(1);
    expect(adjustedDifficulty).toBeLessThanOrEqual(5);
  });

  it('多次游戏后统计数据正确', () => {
    // 模拟 5 次游戏
    for (let i = 0; i < 5; i++) {
      const session = createReverseSession('refund', undefined, 'student-mei');
      const result = stepReverseSession('请转账', session);
      updateStatisticsFromSession(result.session, result.turn.triggeredSignals);
    }
    
    const stats = loadStatistics();
    expect(stats.totalGames).toBe(5);
    expect(stats.recentGames.length).toBe(5);
  });

  it('成就系统持久化', () => {
    const session = createReverseSession('refund', undefined, 'student-mei');
    session.outcome = 'won';
    session.turns = 3;
    
    const achievements1 = checkAchievements(session, ['urgency', 'authority', 'fund_transfer'], 1);
    expect(achievements1.length).toBeGreaterThan(0);
    
    // 再次检查，已获得的成就不重复
    const achievements2 = checkAchievements(session, ['urgency'], 1);
    expect(achievements2).not.toContain(achievements1[0]);
    
    const allAchievements = loadAchievements();
    expect(allAchievements.length).toBeGreaterThan(0);
  });
});
```

**Step 2：运行确认通过**

运行：`npm test -- src/lib/gamification/__tests__/integration.test.ts`
预期：PASS

**Step 3：运行所有测试确保无回归**

运行：`npm test`
预期：全部 PASS

**Step 4：提交**

```bash
git add src/lib/gamification/__tests__/integration.test.ts
git commit -m "test: 添加游戏化系统集成测试"
```

---

## 总结

本计划共 11 个任务，按照依赖关系分批实施：

**第一批（基础类型和配置）：**
- Task 1: 难度系统类型定义和配置
- Task 3: 成就系统类型定义和存储
- Task 5: 统计系统类型定义和存储

**第二批（核心逻辑）：**
- Task 2: 扩展 stepReverseSession 支持难度参数
- Task 4: 成就检测逻辑
- Task 6: 统计更新逻辑
- Task 7: 动态难度调整逻辑

**第三批（UI 组件）：**
- Task 8: 段位徽章组件
- Task 9: 提示系统组件
- Task 10: 结算页成就和统计展示

**第四批（集成测试）：**
- Task 11: 集成测试

所有任务都遵循 TDD 流程，每个任务 2-5 分钟可完成，包含完整的代码和验证命令。
