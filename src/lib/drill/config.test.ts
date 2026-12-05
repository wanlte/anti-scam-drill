import { describe, expect, it } from 'vitest';
import { buildDrillUrl, parseDrillStart } from './config';

describe('drill start config', () => {
  it('随机盲抽保留 blind、学习者、对方画像和轮数', () => {
    const url = buildDrillUrl({
      mode: 'random-blind',
      scenarioId: 'platform-refund',
      learnerId: 'elder',
      personaId: 'cold-pro',
      maxTurns: 5,
    });
    expect(url).toBe('/train?scenario=platform-refund&blind=1&start=1&learner=elder&persona=cold-pro&turns=5');
  });

  it('指定场景不携带 blind，默认画像和零轮数省略', () => {
    const url = buildDrillUrl({
      mode: 'fixed',
      scenarioId: 'advisor-emergency',
      learnerId: 'student',
      personaId: 'scenario-default',
      maxTurns: 0,
    });
    expect(url).toBe('/train?scenario=advisor-emergency&start=1&learner=student');
  });

  it('只解析 start=1 的直接开局链接，旧 scenario 链接仍先显示配置', () => {
    expect(parseDrillStart({ scenario: 'platform-refund', start: '1' }).direct).toBe(true);
    expect(parseDrillStart({ scenario: 'platform-refund' }).direct).toBe(false);
    expect(parseDrillStart({}).scenarioId).toBeUndefined();
  });
});
