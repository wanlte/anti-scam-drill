# 反转诈骗游戏化训练系统设计（裁剪版）

## 概述

本设计基于现有 34 条真实案例、17 种诈骗行为族和信号检测引擎，在现有 `/reverse` 页面上叠加游戏化元素。核心目标：让用户在安全环境中体验诈骗过程，通过实践提升识别和防御能力。

## 设计原则（用户确认 2026-12-14）

1. **大幅裁剪**：砍掉技能树、100级等级系统、场景模板生成器、EmotionalArc 等过度设计
2. **嵌入 /reverse**：不新建独立页面，在现有反转挑战页面上叠加游戏化元素
3. **扩展现有代码**：在 `reverse.ts`、`rank.ts` 等现有模块上扩展，不重写
4. **统一段位系统**：保留现有中文6级段位（青铜→白银→黄金→铂金→钻石→王者）

## 保留范围（P0+P1）

- ✅ 五级难度系统（新手→大师）
- ✅ 降级评估方案（LLM不可用时的纯规则引擎）
- ✅ 成就系统（简化版，6-8个核心成就）
- ✅ 统计数据（简化版：胜率、信号检测率、平均轮次）
- ✅ 动态难度调整（基于表现自适应）

## 删除范围（P2 非目标）

- ❌ 技能树（4条线×10级，无 gameplay 影响）
- ❌ 100级等级系统（现有6级段位已够用）
- ❌ 场景模板生成器 + 变体生成器（现有5个手工场景足够演示）
- ❌ EmotionalArc（计算后无消费者）
- ❌ 独立页面 /game（嵌入 /reverse）

## 与现有代码的关系

| 设计模块 | 现有代码 | 关系 |
|---------|---------|------|
| 难度系统 | 无 | **新增**，在 `reverse.ts` 中扩展 |
| 降级评估 | `stepReverseSession()` | **扩展**，复用现有信号检测和评分逻辑 |
| 成就系统 | 无 | **新增**，独立模块 |
| 统计数据 | 无 | **新增**，独立模块 |
| 段位系统 | `rank.ts` | **复用**，不重写 |

---

## 一、难度分级系统

### 1.1 五级难度定义

```typescript
type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

interface DifficultyConfig {
  level: DifficultyLevel;
  name: string;
  description: string;
  
  // 信号参数
  signalsPerTurn: { min: number; max: number }; // 每轮信号数量
  signalIntensity: number; // 信号强度系数 0.5-2.0
  assetSignalDelay: number; // 资产信号出现的最低轮次
  
  // 对话参数
  minTurnsToRequest: number; // 到达资产索取的最少轮次
  trustBuildingSpeed: 'slow' | 'medium' | 'fast'; // 信任建立速度
  dialogueComplexity: 'simple' | 'moderate' | 'complex'; // 话术复杂度
  
  // 对手智能
  opponentAdaptability: number; // 对手适应度 0-1
  usesPressureTactics: boolean; // 是否使用时间压力
  usesEmotionalManipulation: boolean; // 是否使用情感操纵
  
  // 提示级别
  hintFrequency: 'always' | 'key_moments' | 'on_request'; // 提示频率
  showsSignalHints: boolean; // 是否显示信号提示
  showsStageHints: boolean; // 是否显示阶段提示
}
```

### 1.2 难度参数配置

```typescript
const DIFFICULTY_CONFIGS: Record<DifficultyLevel, DifficultyConfig> = {
  1: {
    level: 1,
    name: '新手训练',
    description: '单一信号、明显破绽、快速识别',
    signalsPerTurn: { min: 1, max: 1 },
    signalIntensity: 0.6,
    assetSignalDelay: 3,
    minTurnsToRequest: 4,
    trustBuildingSpeed: 'fast',
    dialogueComplexity: 'simple',
    opponentAdaptability: 0,
    usesPressureTactics: false,
    usesEmotionalManipulation: false,
    hintFrequency: 'always',
    showsSignalHints: true,
    showsStageHints: true,
  },
  2: {
    level: 2,
    name: '基础防御',
    description: '2-3个信号组合、有信任建立过程',
    signalsPerTurn: { min: 1, max: 2 },
    signalIntensity: 0.8,
    assetSignalDelay: 4,
    minTurnsToRequest: 5,
    trustBuildingSpeed: 'medium',
    dialogueComplexity: 'moderate',
    opponentAdaptability: 0.2,
    usesPressureTactics: true,
    usesEmotionalManipulation: false,
    hintFrequency: 'always',
    showsSignalHints: true,
    showsStageHints: true,
  },
  3: {
    level: 3,
    name: '进阶对抗',
    description: '多信号叠加、情感操纵、时间压力',
    signalsPerTurn: { min: 2, max: 3 },
    signalIntensity: 1.0,
    assetSignalDelay: 5,
    minTurnsToRequest: 6,
    trustBuildingSpeed: 'medium',
    dialogueComplexity: 'complex',
    opponentAdaptability: 0.5,
    usesPressureTactics: true,
    usesEmotionalManipulation: true,
    hintFrequency: 'key_moments',
    showsSignalHints: false,
    showsStageHints: true,
  },
  4: {
    level: 4,
    name: '专家挑战',
    description: '复杂话术链、多阶段推进、高度仿真',
    signalsPerTurn: { min: 2, max: 4 },
    signalIntensity: 1.3,
    assetSignalDelay: 6,
    minTurnsToRequest: 7,
    trustBuildingSpeed: 'slow',
    dialogueComplexity: 'complex',
    opponentAdaptability: 0.7,
    usesPressureTactics: true,
    usesEmotionalManipulation: true,
    hintFrequency: 'on_request',
    showsSignalHints: false,
    showsStageHints: false,
  },
  5: {
    level: 5,
    name: '大师试炼',
    description: '自适应对手、动态调整策略、极端真实',
    signalsPerTurn: { min: 3, max: 5 },
    signalIntensity: 1.6,
    assetSignalDelay: 7,
    minTurnsToRequest: 8,
    trustBuildingSpeed: 'slow',
    dialogueComplexity: 'complex',
    opponentAdaptability: 1.0,
    usesPressureTactics: true,
    usesEmotionalManipulation: true,
    hintFrequency: 'on_request',
    showsSignalHints: false,
    showsStageHints: false,
  },
};
```

### 1.3 动态难度调整

```typescript
interface PerformanceMetrics {
  accuracy: number; // 识别准确率 0-1
  avgReactionTurns: number; // 平均反应轮次
  falsePositiveRate: number; // 误报率
  falseNegativeRate: number; // 漏报率
  stageDetectionAccuracy: number; // 阶段判断准确率
}

function adjustDifficulty(
  currentLevel: DifficultyLevel,
  metrics: PerformanceMetrics,
  lastNGames: number = 5
): DifficultyLevel {
  // 连续3次准确率>80% → 升级
  if (metrics.accuracy > 0.8 && metrics.avgReactionTurns < 3) {
    return Math.min(5, currentLevel + 1) as DifficultyLevel;
  }
  
  // 连续3次准确率<50% → 降级
  if (metrics.accuracy < 0.5) {
    return Math.max(1, currentLevel - 1) as DifficultyLevel;
  }
  
  // 误报率过高 → 降低信号密度
  if (metrics.falsePositiveRate > 0.3) {
    return currentLevel; // 保持当前等级但调整参数
  }
  
  return currentLevel;
}
```

---

## 二、降级评估方案（LLM 不可用）

### 2.1 架构决策：扩展现有代码而非重写

**现状**：`src/lib/engine/reverse.ts` 已有 `stepReverseSession()` 函数，包含：
- 信号检测（`detectByRules()`）
- 信号权重评分（`SIGNAL_WEIGHTS`，第56-67行）
- 阶段识别（`detectStages()`）
- 会话状态管理（`ReverseSession`）

**决策**：不新建 `FallbackEngine` 类，而是在现有 `stepReverseSession()` 基础上扩展降级逻辑。

### 2.2 LLM 集成策略

```typescript
// 在 src/lib/engine/reverse.ts 中新增

export interface ReverseTurnOptions {
  enableLLM?: boolean; // 是否尝试使用 LLM
  llmTimeoutMs?: number; // LLM 超时时间，默认 5000ms
}

export async function stepReverseSessionWithFallback(
  userText: string,
  session: ReverseSession,
  options: ReverseTurnOptions = {}
): Promise<ReverseStepResult> {
  const { enableLLM = true, llmTimeoutMs = 5000 } = options;
  
  // 1. 尝试 LLM 模式
  if (enableLLM && isLLMEnabled()) {
    try {
      const result = await withTimeout(
        stepReverseSessionLLM(userText, session),
        llmTimeoutMs
      );
      if (result) return result;
    } catch (error) {
      // LLM 失败，降级到规则引擎
      console.warn('LLM failed, falling back to rules engine:', error);
    }
  }
  
  // 2. 降级到纯规则引擎（现有逻辑）
  return stepReverseSession(userText, session);
}

// 超时工具函数
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    promise,
    new Promise<null>(resolve => setTimeout(() => resolve(null), ms)),
  ]);
}
```

**关键点**：
- LLM 可用性检测：复用现有 `isLLMEnabled()`（检查 API key 配置）
- 超时控制：默认 5 秒，超时自动降级
- 降级透明：用户无感知，只是 AI 回复质量降低

---

## 三、数据模拟策略（简化版）

### 3.1 复用现有手工场景

**决策**：不使用场景模板生成器，直接复用现有 `reverseScenarios.ts` 中的 5 个手工场景。

**理由**：
- 手工场景质量高于自动生成
- 5 个场景已覆盖主要诈骗类型（退款、刷单、熟人、公检法、票务）
- 比赛演示足够，无需无限变体

### 3.2 难度适配

现有场景通过 `difficulty` 字段（1-3）标注难度。扩展为 5 级后，对现有场景做映射：

```typescript
// 在 reverseScenarios.ts 中扩展

export interface ReverseScenario {
  id: string;
  title: string;
  emoji: string;
  family: CaseFamily;
  civilianRecommend: string;
  description: string;
  opening: string;
  goal: string;
  tactics: string[];
  target: string;
  difficulty: 1 | 2 | 3 | 4 | 5; // 扩展为 5 级
}

// 现有场景映射
export const REVERSE_SCENARIOS: ReverseScenario[] = [
  {
    id: 'fake-refund-cs',
    // ... 其他字段不变
    difficulty: 1, // 保持 1 级
  },
  {
    id: 'part-time-groupon',
    // ...
    difficulty: 2, // 保持 2 级
  },
  {
    id: 'old-classmate-loan',
    // ...
    difficulty: 2, // 保持 2 级
  },
  {
    id: 'police-impersonation',
    // ...
    difficulty: 3, // 保持 3 级
  },
  {
    id: 'concert-ticket',
    // ...
    difficulty: 1, // 保持 1 级
  },
];

// 后续可扩展 4-5 级场景（非本次交付范围）
```

### 3.3 难度参数影响

难度等级影响 `stepReverseSession()` 的行为：

```typescript
// 在 reverse.ts 中根据难度调整参数

export function stepReverseSession(
  userText: string,
  session: ReverseSession,
  difficulty: DifficultyLevel = 3 // 默认中等难度
): ReverseStepResult {
  // ... 现有逻辑
  
  // 根据难度调整阈值
  const config = DIFFICULTY_CONFIGS[difficulty];
  
  // 调整信号权重（难度越高，信号越隐蔽）
  const adjustedWeights = { ...SIGNAL_WEIGHTS };
  if (difficulty <= 2) {
    // 低难度：信号权重放大，更容易触发
    for (const key of Object.keys(adjustedWeights)) {
      adjustedWeights[key as SignalId] *= 1.2;
    }
  } else if (difficulty >= 4) {
    // 高难度：信号权重缩小，更难触发
    for (const key of Object.keys(adjustedWeights)) {
      adjustedWeights[key as SignalId] *= 0.8;
    }
  }
  
  // ... 使用 adjustedWeights 计算分数
}
```

---

## 四、提示与引导系统

### 4.1 提示类型与触发

```typescript
type HintType = 'signal' | 'stage' | 'strategy' | 'learning';

interface Hint {
  type: HintType;
  title: string;
  content: string;
  priority: 'low' | 'medium' | 'high';
  dismissible: boolean;
  autoHide?: number; // 毫秒
}

class HintEngine {
  generateHints(
    assessment: FallbackAssessment,
    context: ContextState,
    difficulty: DifficultyLevel
  ): Hint[] {
    const hints: Hint[] = [];
    const config = DIFFICULTY_CONFIGS[difficulty];
    
    // 信号提示
    if (config.showsSignalHints && assessment.detectedSignals.length > 0) {
      hints.push(this.generateSignalHint(assessment));
    }
    
    // 阶段提示
    if (config.showsStageHints) {
      hints.push(this.generateStageHint(assessment, context));
    }
    
    // 策略提示
    if (this.shouldShowStrategyHint(assessment, context, difficulty)) {
      hints.push(this.generateStrategyHint(assessment));
    }
    
    // 学习提示
    if (this.shouldShowLearningHint(assessment, context)) {
      hints.push(this.generateLearningHint(assessment));
    }
    
    return hints;
  }

  private generateSignalHint(assessment: FallbackAssessment): Hint {
    const signalLabels = assessment.detectedSignals.map(s => 
      SIGNAL_MAP[s]?.label || s
    ).join('、');
    
    return {
      type: 'signal',
      title: '检测到可疑信号',
      content: `对方话语中包含：${signalLabels}。这些都是诈骗中常见的诱导手段。`,
      priority: assessment.riskLevel === 'critical' ? 'high' : 'medium',
      dismissible: true,
      autoHide: 5000,
    };
  }

  private generateStageHint(
    assessment: FallbackAssessment,
    context: ContextState
  ): Hint {
    const stageLabels: Record<CaseStageId, string> = {
      contact: '接触引流',
      trust: '建立信任',
      pressure: '施压隔离',
      request: '资产索取',
      review: '继续收割',
    };
    
    const stageExits: Record<CaseStageId, string> = {
      contact: '不继续私聊、不点陌生链接',
      trust: '通过官方渠道核实身份',
      pressure: '暂停30秒，告诉家人或老师',
      request: '坚决拒绝转账、验证码、屏幕共享',
      review: '立即终止对话并报警',
    };
    
    return {
      type: 'stage',
      title: `当前阶段：${stageLabels[assessment.currentStage]}`,
      content: `对方正在${stageLabels[assessment.currentStage]}阶段。${stageExits[assessment.currentStage]}。`,
      priority: assessment.currentStage === 'request' ? 'high' : 'medium',
      dismissible: true,
      autoHide: 6000,
    };
  }

  private generateStrategyHint(assessment: FallbackAssessment): Hint {
    const strategies: Record<string, string> = {
      low: '保持警惕，观察对方下一步动作。',
      medium: '开始质疑对方身份，准备通过官方渠道核实。',
      high: '暂停对话，告诉可信的第三方，考虑终止接触。',
      critical: '立即终止对话！这是诈骗的核心环节，不要继续配合。',
    };
    
    return {
      type: 'strategy',
      title: '应对策略',
      content: strategies[assessment.riskLevel],
      priority: assessment.riskLevel === 'critical' ? 'high' : 'low',
      dismissible: true,
      autoHide: 8000,
    };
  }

  private generateLearningHint(assessment: FallbackAssessment): Hint {
    const explanations: Record<SignalId, string> = {
      urgency: '制造紧迫感是诈骗的常见手段，目的是让你来不及思考。记住：越催越不操作。',
      authority: '冒充权威身份（客服、警察、领导）是诈骗的核心策略。真实身份需要通过官方渠道核实。',
      fund_transfer: '任何要求转账的行为都需要高度警惕。正规机构不会要求个人转账到"安全账户"。',
      otp_or_remote: '验证码和屏幕共享是最后的防线。绝对不给任何人，包括"客服"和"警察"。',
      // ... 其他信号
    };
    
    const primarySignal = assessment.detectedSignals[0];
    if (!primarySignal) {
      return {
        type: 'learning',
        title: '学习要点',
        content: '本轮未检测到明显信号，对方可能在等待时机。',
        priority: 'low',
        dismissible: true,
        autoHide: 5000,
      };
    }
    
    return {
      type: 'learning',
      title: '信号解析',
      content: explanations[primarySignal] || '这是诈骗中的常见手段。',
      priority: 'low',
      dismissible: true,
      autoHide: 10000,
    };
  }

  private shouldShowStrategyHint(
    assessment: FallbackAssessment,
    context: ContextState,
    difficulty: DifficultyLevel
  ): boolean {
    const config = DIFFICULTY_CONFIGS[difficulty];
    
    if (config.hintFrequency === 'always') return true;
    if (config.hintFrequency === 'on_request') return false;
    
    // key_moments: 在关键轮次显示
    return assessment.riskLevel === 'high' || 
           assessment.riskLevel === 'critical' ||
           assessment.currentStage === 'request';
  }

  private shouldShowLearningHint(
    assessment: FallbackAssessment,
    context: ContextState
  ): boolean {
    // 每3轮显示一次学习提示
    return context.turnCount % 3 === 0;
  }
}
```

### 4.2 教学引导流程

```typescript
interface TutorialStep {
  id: string;
  title: string;
  content: string;
  interactive?: boolean;
  onComplete?: () => void;
}

class TutorialEngine {
  generateTutorial(difficulty: DifficultyLevel): TutorialStep[] {
    const baseSteps: TutorialStep[] = [
      {
        id: 'welcome',
        title: '欢迎参加反诈训练',
        content: '在这个安全环境中，你将体验真实的诈骗场景，学习识别和防御技巧。',
      },
      {
        id: 'signals',
        title: '认识诈骗信号',
        content: '诈骗对话中会出现各种信号，如紧迫感、权威身份、转账要求等。识别这些信号是防御的第一步。',
        interactive: true,
      },
      {
        id: 'stages',
        title: '理解诈骗阶段',
        content: '诈骗通常分为5个阶段：接触引流→建立信任→施压隔离→资产索取→继续收割。每个阶段都有不同的特征和防御方法。',
        interactive: true,
      },
      {
        id: 'defense',
        title: '掌握防御技巧',
        content: '核心防御原则：越催越不操作、通过官方渠道核实、坚决拒绝资产操作、及时终止对话。',
      },
      {
        id: 'practice',
        title: '开始实战训练',
        content: `你选择了${DIFFICULTY_CONFIGS[difficulty].name}难度。${DIFFICULTY_CONFIGS[difficulty].description}`,
      },
    ];
    
    // 根据难度等级添加额外步骤
    if (difficulty >= 3) {
      baseSteps.splice(4, 0, {
        id: 'advanced',
        title: '进阶技巧',
        content: '在高级难度中，对手会使用情感操纵和时间压力。保持冷静，不要被情绪带走。',
      });
    }
    
    if (difficulty >= 4) {
      baseSteps.splice(5, 0, {
        id: 'expert',
        title: '专家提示',
        content: '专家难度下，对手会根据你的反应调整策略。注意观察对方的话术变化，寻找破绽。',
      });
    }
    
    return baseSteps;
  }
}
```

---

## 五、游戏化架构

### 5.1 等级与经验值系统

```typescript
interface PlayerProgress {
  level: number; // 1-100
  xp: number; // 当前经验值
  xpToNextLevel: number; // 升级所需经验值
  rank: PlayerRank; // 段位
  skills: SkillTree; // 技能树
  achievements: Achievement[]; // 成就
  statistics: PlayerStatistics; // 统计数据
}

type PlayerRank = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'master';

interface SkillTree {
  signalRecognition: SkillLevel; // 信号识别
  stageDetection: SkillLevel; // 阶段判断
  strategyResponse: SkillLevel; // 策略应对
  psychologicalAnalysis: SkillLevel; // 心理分析
}

interface SkillLevel {
  xp: number;
  level: number; // 1-10
  unlockedAbilities: string[];
}

class ProgressionEngine {
  calculateXP(
    assessment: FallbackAssessment,
    context: ContextState,
    difficulty: DifficultyLevel
  ): XPResult {
    let xp = 0;
    
    // 基础分：基于识别准确率
    if (assessment.detectedSignals.length > 0) {
      xp += 10 * assessment.detectedSignals.length;
    }
    
    // 难度系数
    const difficultyMultiplier = 1 + (difficulty - 1) * 0.2;
    xp *= difficultyMultiplier;
    
    // 反应速度加成
    if (context.turnCount <= 3 && assessment.riskLevel === 'critical') {
      xp += 20; // 快速识别高危信号
    }
    
    // 阶段判断加成
    if (this.isCorrectStageDetection(assessment, context)) {
      xp += 15;
    }
    
    // 连续正确加成
    if (context.consecutiveCorrect >= 3) {
      xp *= 1.5;
    }
    
    return {
      total: Math.round(xp),
      breakdown: {
        base: Math.round(xp / difficultyMultiplier),
        difficultyBonus: Math.round(xp - xp / difficultyMultiplier),
        speedBonus: context.turnCount <= 3 ? 20 : 0,
        streakBonus: context.consecutiveCorrect >= 3 ? Math.round(xp * 0.5) : 0,
      },
    };
  }

  calculateLevelUp(currentXP: number, currentLevel: number): LevelUpResult {
    const xpThresholds = [
      0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200,
      // ... 更多等级
    ];
    
    let newLevel = currentLevel;
    let xpRemaining = currentXP;
    
    while (newLevel < xpThresholds.length && xpRemaining >= xpThresholds[newLevel]) {
      xpRemaining -= xpThresholds[newLevel];
      newLevel++;
    }
    
    return {
      leveledUp: newLevel > currentLevel,
      newLevel,
      xpToNext: xpThresholds[newLevel] || 9999,
      xpRemaining,
    };
  }

  calculateRank(level: number): PlayerRank {
    if (level >= 90) return 'master';
    if (level >= 70) return 'diamond';
    if (level >= 50) return 'platinum';
    if (level >= 30) return 'gold';
    if (level >= 15) return 'silver';
    return 'bronze';
  }
}
```

### 5.2 成就系统

```typescript
interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  condition: AchievementCondition;
  reward: AchievementReward;
  unlockedAt?: string;
}

type AchievementCondition = 
  | { type: 'first_detect'; family: CaseFamily }
  | { type: 'streak'; count: number }
  | { type: 'difficulty'; level: DifficultyLevel }
  | { type: 'perfect'; difficulty: DifficultyLevel }
  | { type: 'speed'; maxTurns: number }
  | { type: 'all_families' };

interface AchievementReward {
  xp: number;
  unlockSkill?: string;
  unlockTitle?: string;
}

const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_brushing',
    title: '初识刷单',
    description: '首次识别刷单返利类诈骗',
    icon: '🎯',
    condition: { type: 'first_detect', family: 'brushing' },
    reward: { xp: 50 },
  },
  {
    id: 'streak_5',
    title: '连战连捷',
    description: '连续正确识别5次',
    icon: '🔥',
    condition: { type: 'streak', count: 5 },
    reward: { xp: 100 },
  },
  {
    id: 'expert_win',
    title: '专家级防御',
    description: '在专家难度下成功防御',
    icon: '🏆',
    condition: { type: 'difficulty', level: 4 },
    reward: { xp: 300, unlockSkill: 'advanced_analysis' },
  },
  {
    id: 'perfect_master',
    title: '完美大师',
    description: '在大师难度下零失误完成',
    icon: '👑',
    condition: { type: 'perfect', level: 5 },
    reward: { xp: 1000, unlockTitle: '反诈大师' },
  },
  {
    id: 'speed_demon',
    title: '闪电识别',
    description: '在3轮内识别出诈骗',
    icon: '⚡',
    condition: { type: 'speed', maxTurns: 3 },
    reward: { xp: 150 },
  },
  {
    id: 'all_families',
    title: '全能防御',
    description: '识别所有类型的诈骗',
    icon: '🌟',
    condition: { type: 'all_families' },
    reward: { xp: 500, unlockTitle: '反诈专家' },
  },
  // ... 更多成就
];
```

### 5.3 进度追踪与统计

```typescript
interface PlayerStatistics {
  totalGames: number;
  totalWins: number;
  winRate: number;
  averageTurns: number;
  favoriteFamily: CaseFamily;
  weakestFamily: CaseFamily;
  signalDetectionRate: Record<SignalId, number>;
  stageDetectionAccuracy: number;
  history: GameRecord[];
}

interface GameRecord {
  id: string;
  timestamp: string;
  family: CaseFamily;
  difficulty: DifficultyLevel;
  result: 'win' | 'loss';
  turns: number;
  xpEarned: number;
  signalsDetected: SignalId[];
  accuracy: number;
}

class StatisticsEngine {
  updateStatistics(
    stats: PlayerStatistics,
    record: GameRecord
  ): PlayerStatistics {
    const newStats = { ...stats };
    
    newStats.totalGames++;
    if (record.result === 'win') newStats.totalWins++;
    newStats.winRate = newStats.totalWins / newStats.totalGames;
    
    // 更新平均轮次
    const totalTurns = stats.averageTurns * (stats.totalGames - 1) + record.turns;
    newStats.averageTurns = totalTurns / newStats.totalGames;
    
    // 更新信号检测率
    for (const signal of record.signalsDetected) {
      const current = newStats.signalDetectionRate[signal] || 0;
      newStats.signalDetectionRate[signal] = current + 1;
    }
    
    // 更新历史
    newStats.history.unshift(record);
    if (newStats.history.length > 100) {
      newStats.history = newStats.history.slice(0, 100);
    }
    
    // 计算强项和弱项
    newStats.favoriteFamily = this.calculateFavoriteFamily(newStats.history);
    newStats.weakestFamily = this.calculateWeakestFamily(newStats.history);
    
    return newStats;
  }

  generateReport(stats: PlayerStatistics): ProgressReport {
    return {
      summary: {
        totalGames: stats.totalGames,
        winRate: `${(stats.winRate * 100).toFixed(1)}%`,
        averageTurns: stats.averageTurns.toFixed(1),
      },
      strengths: this.identifyStrengths(stats),
      weaknesses: this.identifyWeaknesses(stats),
      recommendations: this.generateRecommendations(stats),
      trend: this.calculateTrend(stats.history),
    };
  }
}
```

---

## 六、实施路线图

### Phase 1: 核心引擎（2周）
- [ ] 实现降级评估引擎 `FallbackEngine`
- [ ] 实现上下文推断引擎 `ContextEngine`
- [ ] 实现场景模板生成器 `ScenarioGenerator`
- [ ] 实现变体生成器 `VariantGenerator`

### Phase 2: 提示系统（1周）
- [ ] 实现提示引擎 `HintEngine`
- [ ] 实现教学引导 `TutorialEngine`
- [ ] 集成到现有 UI 组件

### Phase 3: 游戏化系统（2周）
- [ ] 实现进度引擎 `ProgressionEngine`
- [ ] 实现统计引擎 `StatisticsEngine`
- [ ] 实现成就系统
- [ ] 设计 UI 界面（等级、成就、统计）

### Phase 4: 集成与测试（1周）
- [ ] 集成所有模块
- [ ] 端到端测试
- [ ] 性能优化
- [ ] 用户测试与反馈收集

### Phase 5: 上线与迭代（持续）
- [ ] 灰度发布
- [ ] 收集用户数据
- [ ] 调整难度参数
- [ ] 添加新场景和成就

---

## 七、技术要点

### 7.1 同构设计
所有引擎都是纯函数，不依赖 Node API，可在浏览器和服务器运行。

### 7.2 降级策略
- LLM 可用：使用完整 AI 生成对话
- LLM 不可用：使用规则引擎 + 模板生成

### 7.3 数据持久化
使用 `localStorage` 存储玩家进度、统计数据、成就解锁。

### 7.4 性能优化
- 场景模板预生成并缓存
- 变体生成使用种子随机数，保证可重现
- 提示系统按需生成，避免过度计算

---

## 八、安全与伦理

### 8.1 内容安全
- 所有对话模板基于公开反诈通报，不复制真实案件细节
- 不提供可执行的诈骗操作指导
- 强调防御视角，所有反馈都指向"如何识别和防御"

### 8.2 心理安全
- 明确告知这是训练环境，非真实诈骗
- 提供心理支持资源链接
- 避免过度恐吓或焦虑诱导

### 8.3 隐私保护
- 所有数据存储在本地，不上传服务器
- 不收集个人敏感信息
- 统计数据进行匿名化处理

---

## 九、总结

本设计提供了一套完整的反转诈骗游戏化训练系统，核心特点：

1. **五级难度系统**：从新手到大师，动态调整，自适应学习
2. **降级评估方案**：LLM 不可用时仍能流畅运行，保证可用性
3. **数据模拟策略**：基于 34 条真实案例生成无限变体，高度仿真
4. **提示与引导**：多层次提示系统，帮助用户快速上手
5. **游戏化架构**：等级、成就、技能树，提升参与感和成就感

通过这套系统，用户可以在安全环境中体验诈骗过程，通过实践提升识别和防御能力，最终达到"见招拆招"的反诈水平。
