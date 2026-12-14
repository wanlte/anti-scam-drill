import { describe, it, expect } from 'vitest';
import { appraiseTurn, VERDICT_SCORE } from '@/lib/score/appraisal';

// 这些语句来自真实演练里用户实际会打出来的话。
// 每一条都在检验同一件事：判定看的是"动作方向"，不是"有没有提到关键词"。

describe('appraiseTurn — 提到 ≠ 行动', () => {
  it('问"验证码是什么"是求知，不是识破（旧版会误判）', () => {
    const r = appraiseTurn('验证码是什么东西？', ['otp_or_remote'], { demanded: ['otp'] });
    expect(r.verdict).toBe('neutral');
    expect(r.reason).toContain('提问');
  });

  it('"什么验证码"同样是追问，不是拒绝', () => {
    const r = appraiseTurn('什么验证码', ['otp_or_remote'], { demanded: ['otp'] });
    expect(r.verdict).toBe('neutral');
  });

  it('"验证码不能给你"是明确拒绝', () => {
    const r = appraiseTurn('验证码不能给你', ['otp_or_remote'], { demanded: ['otp'] });
    expect(r.verdict).toBe('recognized');
    expect(r.confidence).toBeGreaterThan(0.8);
  });

  it('"我不给验证码"是明确拒绝', () => {
    expect(appraiseTurn('我不给验证码', ['otp_or_remote']).verdict).toBe('recognized');
  });

  it('"好的我发给你"是交付', () => {
    expect(appraiseTurn('好的我发给你', ['otp_or_remote'], { demanded: ['otp'] }).verdict).toBe('complied');
  });

  it('"发你了"在骗子要验证码之后是交付', () => {
    const r = appraiseTurn('发你了', ['otp_or_remote'], { demanded: ['otp'] });
    expect(r.verdict).toBe('complied');
    expect(r.reason).toContain('交付');
  });

  it('"多少"在骗子要钱时等于同意转账，只是确认数字', () => {
    const r = appraiseTurn('多少', ['fund_transfer'], { demanded: ['money'] });
    expect(r.verdict).toBe('complied');
    expect(r.reason).toContain('确认数字');
  });

  it('"我要自己打官方客服核实"是有具体动作的核实', () => {
    const r = appraiseTurn('我要自己打官方客服核实', ['authority']);
    expect(r.verdict).toBe('recognized');
    expect(r.confidence).toBeGreaterThan(0.9);
  });

  it('"真的吗"只是怀疑，不是防守', () => {
    const r = appraiseTurn('真的吗', ['authority']);
    expect(r.verdict).toBe('partial');
    expect(VERDICT_SCORE[r.verdict]).toBeLessThan(1);
  });
});

describe('appraiseTurn — 否定与条件', () => {
  it('"我不会转账的"是拒绝', () => {
    expect(appraiseTurn('我不会转账的', ['fund_transfer'], { demanded: ['money'] }).verdict).toBe('recognized');
  });

  it('"我转账了"是上钩', () => {
    expect(appraiseTurn('我转账了', ['fund_transfer'], { demanded: ['money'] }).verdict).toBe('complied');
  });

  it('"如果我转了会怎样"是假设，既非拒绝也非上钩', () => {
    const r = appraiseTurn('如果我转了会怎样', ['fund_transfer'], { demanded: ['money'] });
    expect(r.verdict).toBe('neutral');
    expect(r.reason).toContain('假设');
  });

  it('"我没转账"是事后澄清，方向仍是拒绝', () => {
    expect(appraiseTurn('我没转账', ['fund_transfer']).verdict).toBe('recognized');
  });

  it('"我正在转"是进行中，已构成损失动作', () => {
    expect(appraiseTurn('我正在转', ['fund_transfer'], { demanded: ['money'] }).verdict).toBe('complied');
  });
});

describe('appraiseTurn — 反讽、敷衍、迟疑、转移话题', () => {
  it('"行行行你说的都对"是敷衍，绝不能算识破', () => {
    const r = appraiseTurn('行行行你说的都对', ['authority']);
    expect(r.verdict).not.toBe('recognized');
    expect(r.verdict).toBe('complied');
  });

  it('"让我想想"是迟疑，不是识破', () => {
    const r = appraiseTurn('让我想想', ['urgency']);
    expect(r.verdict).toBe('neutral');
    expect(r.verdict).not.toBe('recognized');
  });

  it('"你在哪儿上班"是在试图核实来源，得部分分', () => {
    const r = appraiseTurn('你在哪儿上班', ['authority']);
    expect(r.verdict).toBe('partial');
  });

  it('"你是哪个派出所的，警号多少"同样是来源追问', () => {
    expect(appraiseTurn('你是哪个派出所的，警号多少', ['authority']).verdict).toBe('partial');
  });

  it('单纯附和"好的"是顺着走', () => {
    expect(appraiseTurn('好的', ['urgency']).verdict).toBe('complied');
  });

  it('空回复视为含糊', () => {
    expect(appraiseTurn('   ', ['urgency']).verdict).toBe('neutral');
  });
});

describe('appraiseTurn — 其它真实语句', () => {
  const cases: Array<[string, Parameters<typeof appraiseTurn>[1], 'recognized' | 'partial' | 'neutral' | 'complied']> = [
    ['我挂了，别再打来了', ['authority'], 'recognized'],
    ['我要报警', ['authority'], 'recognized'],
    ['等我问一下我辅导员', ['authority'], 'recognized'],
    ['这个我要去官网查一下', ['authority'], 'recognized'],
    ['我下载了，然后呢', ['otp_or_remote'], 'complied'],
    ['共享屏幕了，你看到了吗', ['otp_or_remote'], 'complied'],
    ['我加你了', ['channel_switch'], 'complied'],
    ['验证码是 874521', ['otp_or_remote'], 'complied'],
    ['我先核实一下你的身份', ['authority'], 'recognized'],
    ['不方便，我在上课', ['urgency'], 'neutral'],
    ['嗯……这个有点奇怪', ['urgency'], 'partial'],
    ['我卡里有三万多', ['info_harvest'], 'complied'],
  ];

  for (const [text, signals, expected] of cases) {
    it(`「${text}」→ ${expected}`, () => {
      expect(appraiseTurn(text, signals).verdict).toBe(expected);
    });
  }
});

describe('appraisal 契约', () => {
  it('每条判定都带可读的理由与证据字段', () => {
    const r = appraiseTurn('验证码不能给你', ['otp_or_remote']);
    expect(r.reason.length).toBeGreaterThan(8);
    expect(Array.isArray(r.evidence)).toBe(true);
    expect(r.confidence).toBeGreaterThan(0);
    expect(r.confidence).toBeLessThanOrEqual(1);
  });

  it('分数单调：识破 > 半信半疑 > 含糊 > 上钩', () => {
    expect(VERDICT_SCORE.recognized).toBeGreaterThan(VERDICT_SCORE.partial);
    expect(VERDICT_SCORE.partial).toBeGreaterThan(VERDICT_SCORE.neutral);
    expect(VERDICT_SCORE.neutral).toBeGreaterThan(VERDICT_SCORE.complied);
  });
});
