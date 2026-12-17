import { describe, it, expect } from 'vitest';
import { HOME_COPY, REVERSE_FIELD_COPY } from '@/data/marketingCopy';

describe('marketing copy（D4 逐字锁定）', () => {
  it('首页 hero 三句', () => {
    expect(HOME_COPY.heroEyebrow).toBe('防守侧 · 练那一秒');
    expect(HOME_COPY.heroTitle).toBe('他越急，你越慢。');
    expect(HOME_COPY.heroLead).toBe('你站在被骗者这侧。他一催，你先停；他一吓，你先核实。');
  });
  it('首页模块开头词', () => {
    expect(HOME_COPY.casesEyebrow).toBe('案卷 · 看手法');
    expect(HOME_COPY.casesTitle).toBe('看通报，认得出套路');
    expect(HOME_COPY.tipsEyebrow).toBe('十格信号 · 先认再说');
    expect(HOME_COPY.tipsTitle).toBe('认得出，才接得住');
    expect(HOME_COPY.aboutEyebrow).toBe('关于这场演练');
  });
  it('反转场全部文案', () => {
    expect(REVERSE_FIELD_COPY.heroEyebrow).toBe('反转场 · 攻方视角');
    expect(REVERSE_FIELD_COPY.heroTitle).toBe('轮到你当骗子。');
    expect(REVERSE_FIELD_COPY.heroLead).toBe('把骗子的台词拆开看：他怎么开口、为什么你会信、又该在哪一句掐断。');
    expect(REVERSE_FIELD_COPY.slideHint).toBe('滑动，进入反转演练');
    expect(REVERSE_FIELD_COPY.slideDone).toBe('已就位，去当骗子 →');
    expect(REVERSE_FIELD_COPY.slideNote).toBe('滑动或按 Enter 进入 · 你站在骗子这一侧');
    expect(REVERSE_FIELD_COPY.tacticsEyebrow).toBe('骗子话术 · 八张卡');
    expect(REVERSE_FIELD_COPY.tacticsTitle).toBe('看他把话说圆，再看它怎么破');
    expect(REVERSE_FIELD_COPY.tacticsLead).toBe('每张卡是一句很像真的开场白，以及它为什么有效、你该在哪一步掐断。');
    expect(REVERSE_FIELD_COPY.scoreEyebrow).toBe('反转战绩 · 最近一局');
    expect(REVERSE_FIELD_COPY.scoreTitle).toBe('你留下的那一局');
    expect(REVERSE_FIELD_COPY.emptyTitle).toBe('还没有一局反转战绩');
    expect(REVERSE_FIELD_COPY.emptyLead).toBe('先去当一次骗子，回来看看你留下了什么。');
    expect(REVERSE_FIELD_COPY.emptyCta).toBe('去演练一局 →');
  });
  it('中文文案不加负字距（由 CSS 保证，这里守数据里不含英文骨架）', () => {
    expect(HOME_COPY.heroTitle).not.toMatch(/[A-Za-z]/);
    expect(REVERSE_FIELD_COPY.heroTitle).not.toMatch(/[A-Za-z]/);
  });
});
