// D4 锁定的全部页面文案。页面组件只引用这里，不在 JSX 内联字符串。
export const HOME_COPY = {
  heroEyebrow: '防守侧 · 练那一秒',
  heroTitle: '他越急，你越慢。',
  heroLead: '你站在被骗者这侧。他一催，你先停；他一吓，你先核实。',
  casesEyebrow: '案卷 · 看手法',
  casesTitle: '看通报，认得出套路',
  tipsEyebrow: '十格信号 · 先认再说',
  tipsTitle: '认得出，才接得住',
  aboutEyebrow: '关于这场演练',
} as const;

export const REVERSE_FIELD_COPY = {
  heroEyebrow: '反转场 · 攻方视角',
  heroTitle: '轮到你当骗子。',
  heroLead: '把骗子的台词拆开看：他怎么开口、为什么你会信、又该在哪一句掐断。',
  slideHint: '滑动，进入反转演练',
  slideDone: '已就位，去当骗子 →',
  slideNote: '滑动或按 Enter 进入 · 你站在骗子这一侧',
  tacticsEyebrow: '骗子话术 · 八张卡',
  tacticsTitle: '看他把话说圆，再看它怎么破',
  tacticsLead: '每张卡是一句很像真的开场白，以及它为什么有效、你该在哪一步掐断。',
  scoreEyebrow: '反转战绩 · 最近一局',
  scoreTitle: '你留下的那一局',
  emptyTitle: '还没有一局反转战绩',
  emptyLead: '先去当一次骗子，回来看看你留下了什么。',
  emptyCta: '去演练一局 →',
} as const;
