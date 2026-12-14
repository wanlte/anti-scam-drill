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
