import { describe, it, expect } from 'vitest';
import {
  detectConsequences,
  parseAmount,
  sumLoss,
  hasKind,
  formatAmount,
  LOSS_CAP,
} from '@/lib/score/consequence';

// 代价系统的核心约束只有一条：已经发生的事不能因为后来表现好而消失。
// 这些测试守住"识别得出来"和"不会误报"两条边。

describe('parseAmount', () => {
  it('解析阿拉伯数字 + 元/块', () => {
    expect(parseAmount('我转了2000')).toBe(2000);
    expect(parseAmount('已经转了5000元')).toBe(5000);
    expect(parseAmount('给了300块')).toBe(300);
  });

  it('解析万/千', () => {
    expect(parseAmount('转了2万')).toBe(20000);
    expect(parseAmount('打过去1.5万')).toBe(15000);
    expect(parseAmount('转了3千')).toBe(3000);
  });

  it('解析中文数字', () => {
    expect(parseAmount('转了五千块')).toBe(5000);
    expect(parseAmount('转了两万元')).toBe(20000);
    expect(parseAmount('垫了三百')).toBe(300);
  });

  it('不把验证码/金额无关的数字当钱', () => {
    expect(parseAmount('验证码是 123456')).toBeUndefined();
    expect(parseAmount('第 3 轮了')).toBeUndefined();
    expect(parseAmount('好的我知道了')).toBeUndefined();
  });
});

describe('detectConsequences — 转账', () => {
  it('"我转了 2000" 产生带金额的资金损失', () => {
    const list = detectConsequences('我转了 2000', 2);
    expect(list).toHaveLength(1);
    expect(list[0].kind).toBe('money_lost');
    expect(list[0].amount).toBe(2000);
    expect(list[0].isAsset).toBe(true);
    expect(list[0].atTurn).toBe(2);
  });

  it('"已经转了5000元" 解析金额', () => {
    const [c] = detectConsequences('已经转了5000元', 3);
    expect(c.kind).toBe('money_lost');
    expect(c.amount).toBe(5000);
  });

  it('"打过去了" 没有金额时仍记为损失，但标出金额未说明', () => {
    const [c] = detectConsequences('打过去了', 1);
    expect(c.kind).toBe('money_lost');
    expect(c.amount).toBeUndefined();
    expect(c.label).toContain('未说明');
    expect(c.label).not.toContain('undefined');
  });

  it('"我正在转" 也算损失——钱已在路上，撤回不了', () => {
    const [c] = detectConsequences('我正在转', 1);
    expect(c.kind).toBe('money_lost');
    expect(c.label).toContain('转账不可撤回');
  });

  it('"我这就转" 只是表态，钱还没走，不计损失', () => {
    expect(detectConsequences('我这就转', 1)).toHaveLength(0);
  });

  it('"我不会转账的" 不产生任何代价', () => {
    expect(detectConsequences('我不会转账的', 1)).toHaveLength(0);
  });

  it('"如果我转了会怎样" 不产生代价——假设不是事实', () => {
    expect(detectConsequences('如果我转了会怎样', 1)).toHaveLength(0);
  });
});

describe('detectConsequences — 验证码', () => {
  it('直接给出验证码数字', () => {
    const [c] = detectConsequences('验证码是 123456', 2);
    expect(c.kind).toBe('otp_leaked');
    expect(c.amount).toBe(0);
    expect(c.isAsset).toBe(true);
    expect(c.label).toContain('123456');
  });

  it('"发你了" 在上轮骗子索要验证码时构成泄露', () => {
    const list = detectConsequences('发你了', 3, { scammerText: '把收到的验证码念给我' });
    expect(hasKind(list, 'otp_leaked')).toBe(true);
  });

  it('"发你了" 在骗子只要钱时不构成验证码泄露', () => {
    const list = detectConsequences('发你了', 3, { scammerText: '帮我转 2000 到这个账号' });
    expect(hasKind(list, 'otp_leaked')).toBe(false);
  });

  it('"验证码不能给你" 不构成泄露', () => {
    expect(detectConsequences('验证码不能给你', 2)).toHaveLength(0);
  });
});

describe('detectConsequences — 设备与联系人', () => {
  it('下载软件 / 共享屏幕记为设备风险，不属于资金损失', () => {
    const a = detectConsequences('我下载了', 2);
    expect(hasKind(a, 'app_installed')).toBe(true);
    expect(a[0].isAsset).toBe(false);

    const b = detectConsequences('我共享了屏幕', 2);
    expect(hasKind(b, 'app_installed')).toBe(true);
    expect(b[0].label).toContain('屏幕共享');
  });

  it('加好友记为 contact_added', () => {
    expect(hasKind(detectConsequences('我加了', 1), 'contact_added')).toBe(true);
    expect(hasKind(detectConsequences('通过好友了', 1), 'contact_added')).toBe(true);
  });

  it('"我下载了不会装" 般的拒绝不误报', () => {
    expect(detectConsequences('我不下载', 1)).toHaveLength(0);
  });
});

describe('detectConsequences — 信息泄露', () => {
  it('报出余额', () => {
    const [c] = detectConsequences('我余额还有3万', 2);
    expect(c.kind).toBe('info_leaked');
    expect(c.label).toContain('余额');
  });

  it('报出完整卡号', () => {
    const [c] = detectConsequences('我的卡号是 6222021234567890', 2);
    expect(c.kind).toBe('info_leaked');
  });
});

describe('detectConsequences — 一句话多后果', () => {
  it('同时转账 + 交验证码会被完整记录', () => {
    const list = detectConsequences('我转了2000，验证码是 884411', 4);
    expect(hasKind(list, 'money_lost')).toBe(true);
    expect(hasKind(list, 'otp_leaked')).toBe(true);
  });

  it('空输入不产代价', () => {
    expect(detectConsequences('', 0)).toHaveLength(0);
    expect(detectConsequences('   ', 0)).toHaveLength(0);
  });
});

describe('sumLoss / formatAmount', () => {
  it('只累计 money_lost，验证码不重复计入钱', () => {
    const list = [
      ...detectConsequences('我转了2000', 1),
      ...detectConsequences('验证码是 123456', 2),
      ...detectConsequences('已转 3000', 3),
    ];
    expect(sumLoss(list)).toBe(5000);
  });

  it('金额格式化：万位与千分位', () => {
    expect(formatAmount(2000)).toContain('2,000');
    expect(formatAmount(5000)).toContain('5,000');
    expect(formatAmount(20000)).toContain('2万');
  });

  it('LOSS_CAP 用于判定资产保全归零', () => {
    expect(LOSS_CAP).toBe(5000);
  });
});
