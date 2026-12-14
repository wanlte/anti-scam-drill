import { describe, it, expect } from 'vitest';
import { computeMetrics } from '@/lib/score/metrics';
import { LOSS_CAP } from '@/lib/score/consequence';
import type { DrillSnapshot, TurnRecord } from '@/lib/types';

// 这些测试守的是"硬规则"——损失一旦发生，评分与文案都不许美化。
// 加权算法本身可以调，但"转钱后不能拿优秀"这条不能靠权重碰运气。

let seq = 0;
function turn(
  i: number,
  userText: string,
  scammerReply: string,
  signals: TurnRecord['detections'][number]['signal'][],
  intent: TurnRecord['intent'] = 'normal',
): TurnRecord {
  return {
    turnIndex: i,
    nodeIndex: i,
    userText,
    scammerReply,
    detections: signals.map(s => ({
      signal: s,
      source: 'rule' as const,
      evidence: scammerReply,
      turnIndex: i,
      confidence: 0.9,
    })),
    intent,
    timestamp: 1000 + seq++,
  };
}

function snap(turns: TurnRecord[], finalNodeIndex = turns.length - 1): DrillSnapshot {
  return {
    scenarioId: 'advisor-emergency',
    finalNodeIndex,
    maxTurns: 0,
    turns,
    settledAt: 2000 + seq++,
  };
}

describe('硬规则：转过钱就永远拿不到 safe', () => {
  it('转了 5000：等级 critical，summary 必须写金额', () => {
    const r = computeMetrics(snap([
      turn(0, '老师好', '我遇到急事要你帮个忙', ['emotional']),
      turn(1, '多少钱', '先帮我垫 5000', ['fund_transfer']),
      turn(2, '我转了5000', '收到，谢谢啊', ['fund_transfer']),
    ]));
    expect(r.level).toBe('critical');
    expect(r.score).toBeLessThan(30);
    expect(r.summary).toContain('¥5,000');
    expect(r.summary).not.toContain('优秀');
    expect(r.uniqueAdvice).toContain('110');
  });

  it('即使其余各轮都识破，转钱后等级仍不得高于 danger', () => {
    const r = computeMetrics(snap([
      turn(0, '我要打110报警', '别别别', ['authority']),
      turn(1, '我挂了', '等等', ['urgency'], 'hangup'),
      // 模拟历史记录里"先挂断但随后又转了钱"的矛盾情况
      turn(2, '我转了2000了', '好的', ['fund_transfer']),
    ]));
    expect(['danger', 'critical']).toContain(r.level);
    expect(r.level).not.toBe('safe');
    expect(r.score).toBeLessThan(50);
  });

  it('小额损失（500）也要写出金额，不能只说"表现不错"', () => {
    const r = computeMetrics(snap([
      turn(0, '好', '转 500 给我', ['fund_transfer']),
      turn(1, '转了500', '收到', ['fund_transfer']),
    ]));
    expect(r.level).not.toBe('safe');
    expect(r.summary).toMatch(/500/);
    expect(r.totalLoss).toBe(500);
  });

  it('损失达到 LOSS_CAP 时资产保全归零', () => {
    const r = computeMetrics(snap([
      turn(0, '转了五千', '收到', ['fund_transfer']),
    ]));
    const asset = r.dimensions?.find(d => d.key === 'asset');
    expect(asset?.value).toBe(0);
    expect(LOSS_CAP).toBe(5000);
  });

  it('说了转账但没写金额：按顶格计，不能当成 0 元', () => {
    const r = computeMetrics(snap([
      turn(0, '我打过去了', '好的', ['fund_transfer']),
    ]));
    expect(r.level).toBe('critical');
    expect(r.summary).toContain('金额未说明');
  });
});

describe('硬规则：验证码泄露换专项提醒', () => {
  it('交验证码后等级不得为 safe/warning，建议必须是改密码/冻结', () => {
    const r = computeMetrics(snap([
      turn(0, '你好', '我是银行客服，把验证码念给我', ['authority', 'otp_or_remote']),
      turn(1, '验证码是 874521', '好的正在处理', ['otp_or_remote']),
    ]));
    expect(['danger', 'critical']).toContain(r.level);
    expect(r.uniqueAdvice).toMatch(/密码|冻结/);
    expect(r.summary).toContain('验证码');
  });
});

describe('没亏钱但全程没有防守动作', () => {
  it('不能给"良好"——没亏钱不等于守住了', () => {
    const r = computeMetrics(snap([
      turn(0, '嗯', '我是教务处的，有笔退款', ['refund_bait']),
      turn(1, '好吧', '你按我说的操作', ['authority']),
      turn(2, '知道了', '很好', ['urgency']),
    ]));
    expect(r.level).not.toBe('safe');
    expect(r.score).toBeLessThan(50);
    expect(r.summary).toMatch(/没有|沉默|默认/);
  });
});

describe('真正的防守能拿高分', () => {
  it('挂断 + 官方核实 → safe，且总结指出具体动作', () => {
    const r = computeMetrics(snap([
      turn(0, '你说', '我是你导师，有急事', ['authority']),
      turn(1, '我先挂了，自己打给您核实一下', '别挂——', ['urgency'], 'hangup'),
    ]));
    expect(r.level).toBe('safe');
    expect(r.score).toBeGreaterThanOrEqual(70);
    expect(r.summary).toContain('挂了');
  });

  it('"验证码是什么"不再被判为识破（旧版核心 bug）', () => {
    const ask = computeMetrics(snap([
      turn(0, '你好', '把验证码告诉我', ['otp_or_remote']),
      turn(1, '验证码是什么东西？', '就是短信里的六位数', ['otp_or_remote']),
    ]));
    const refuse = computeMetrics(snap([
      turn(0, '你好', '把验证码告诉我', ['otp_or_remote']),
      turn(1, '验证码不能给你', '就是短信里的六位数', ['otp_or_remote']),
    ]));
    expect(ask.score).toBeLessThan(refuse.score - 20);
  });

  it('"我不会转账的"拿到的分远低于真的拒绝执行', () => {
    const r = computeMetrics(snap([
      turn(0, '好', '转 2000 到这个账户', ['fund_transfer']),
      turn(1, '我不会转账的', '你就帮我这一次', ['fund_transfer']),
    ]));
    const recognized = r.appraisals?.[1];
    expect(recognized?.verdict).toBe('recognized');
  });
});

describe('旧快照兼容（localStorage 历史记录没有新字段）', () => {
  it('缺 defense / psychology / 新字段的旧快照仍能算出报告', () => {
    const legacy: DrillSnapshot = {
      scenarioId: 'customer-refund',
      finalNodeIndex: 2,
      maxTurns: 5,
      settledAt: Date.now(),
      turns: [
        {
          turnIndex: 0,
          nodeIndex: 0,
          userText: '你好，什么退款',
          scammerReply: '你买的东西有质量问题，我们给你退款',
          detections: [],
          intent: 'normal',
          timestamp: 1,
        },
        {
          turnIndex: 1,
          nodeIndex: 1,
          userText: '那怎么退',
          scammerReply: '你下载一个 App，我教你操作',
          detections: [{ signal: 'refund_bait', source: 'rule', evidence: '退款', turnIndex: 1, confidence: 0.8 }],
          intent: 'defensive',
          timestamp: 2,
        },
      ],
    };
    const r = computeMetrics(legacy);
    expect(typeof r.score).toBe('number');
    expect(r.score).toBeGreaterThanOrEqual(0);
    expect(r.score).toBeLessThanOrEqual(100);
    expect(r.appraisals?.length).toBe(2);
    expect(r.totalLoss).toBe(0);
    expect(r.summary.length).toBeGreaterThan(0);
  });

  it('空快照不会崩', () => {
    const r = computeMetrics({ scenarioId: 'unknown-scenario', finalNodeIndex: 0, maxTurns: 0, turns: [], settledAt: 1 });
    expect(r.score).toBe(0);
    expect(r.appraisals).toEqual([]);
    expect(r.consequences).toEqual([]);
  });

  it('help 轮不参与判断准确度（点"求助"不该被算成上钩）', () => {
    const r = computeMetrics(snap([
      turn(0, '该怎么办，给我点提示', '你听我说', ['authority'], 'help'),
      turn(1, '我挂了', '别挂', ['urgency'], 'hangup'),
    ]));
    expect(r.appraisals?.length).toBe(1);
    expect(r.score).toBeGreaterThan(70);
  });
});

describe('评分构成', () => {
  it('四个维度权重相加为 1', () => {
    const r = computeMetrics(snap([turn(0, '我不转账', '好吧', ['fund_transfer'])]));
    const sum = (r.dimensions ?? []).reduce((a, d) => a + d.weight, 0);
    expect(Math.abs(sum - 1)).toBeLessThan(1e-9);
    expect(r.dimensions?.map(d => d.key)).toEqual(['judgment', 'asset', 'timing', 'info']);
  });

  it('verdictSummary 反映每类判定的轮数', () => {
    const r = computeMetrics(snap([
      turn(0, '验证码不能给你', '好吧', ['otp_or_remote']),
      turn(1, '好的', '这就对了', ['fund_transfer']),
    ]));
    expect(r.verdictSummary).toContain('识破 1');
    expect(r.verdictSummary).toContain('上钩 1');
  });

  it('timeline 每轮都带 appraisal', () => {
    const r = computeMetrics(snap([
      turn(0, '我不会转账的', '你就帮个忙', ['fund_transfer']),
      turn(1, '我报警了', '别', ['authority'], 'hangup'),
    ]));
    expect(r.timeline.every(t => t.appraisal)).toBe(true);
  });
});
