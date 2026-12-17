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
    expect(getDifficultyLabel(0 as unknown as DifficultyLevel)).toBe('新手');
    expect(getDifficultyLabel(6 as unknown as DifficultyLevel)).toBe('新手');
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
