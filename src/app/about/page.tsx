import Link from 'next/link';
import { ShieldAlert, ArrowRight, Shuffle, Cpu, BookOpen, Compass, GraduationCap } from 'lucide-react';
import AboutClient from './AboutClient';
import { SIGNALS } from '@/data/signals';
import { SCENARIOS } from '@/data/scenarios';

// 长文档排版：外层容器对齐导航（max-w-6xl），正文列收在 68ch。
// About 页不是卡片墙——它是一份说明文件，靠小节序号与分隔线建立层级。
const SOURCES: [string, string][] = [
  [
    '高发类型',
    '公安部 2026 年 6 月 12 日发布会通报的十大高发诈骗类型（刷单返利、虚假购物服务、虚假网络投资理财、冒充电商物流客服、贷款征信、网络游戏虚假交易、网络婚恋交友、冒充公检法、冒充领导熟人、机票退改签），该 10 类合计占全部电诈案件 85%。',
  ],
  [
    '宏观数据',
    '2025 年全国侦破电诈案件 25.8 万起、紧急止付涉诈资金 2170.7 亿元（公安部）；2025 年起诉电诈犯罪 6.9 万人（最高人民检察院工作报告）。',
  ],
  [
    '受害人画像',
    '湖北省公安厅 2025 年数据显示 16–35 岁青年占受骗人 45.86%，其中 16–25 岁 00 后占 21.5%；上海市公安局数据显示 25 岁以下群体占全部电诈案件 15%。',
  ],
  [
    '校园案例',
    '公安部暑期安全提示，以及北京化工大学、辽宁科技大学、榆林大学等高校保卫处警情通报。',
  ],
  ['10 种诈骗信号分类', '参考公开反诈通报与国家反诈中心常见套路分类。'],
  ['诱导树话术', '我们原创创作，基于真实诈骗话术的结构模式，逐条过红线检查。'],
];

const METHOD: [string, string][] = [
  ['① 理论框架', 'Cialdini《影响力》六大说服原则 + Rogers 保护动机理论（PMT），解释诈骗为什么能绕过理性。'],
  ['② 信号体系', '把抽象原则落成 10 条可机检的风险信号（情绪层 7 条 + 资产层 3 条），每条标注理论出处。'],
  ['③ 场景工程', '多棵多轮诱导树，对齐公安部十大高发类型，话术结构来自真实通报且逐条过红线。'],
  ['④ 行为评分', '四档意图（配合 / 防守 / 挂断 / 求助）+ 四指标报告，把对话行为转成可解释的分数。'],
  ['⑤ 效果验证', 'SJT 情景判断测验：前测 → 演练 → 后测 → 7 天留存，用分数差值证明训练真实有效。'],
];

const REFERENCES: string[] = [
  'Cialdini, R. B. (2006). Influence: The Psychology of Persuasion.（影响力六原则：互惠、承诺一致、社会认同、喜好、权威、稀缺）',
  'Rogers, R. W. (1975). A Protection Motivation Theory of Fear Appeals and Attitude Change. Journal of Psychology, 91, 93–114.',
  'Slovic, P. 等：情感启发式（Affect Heuristic）相关研究。',
  '公安部 2026 年 6 月 12 日新闻发布会：十大高发电信网络诈骗类型及宏观态势。',
  '最高人民检察院 2025 年工作报告：电信网络诈骗犯罪起诉数据。',
  '《中华人民共和国个人信息保护法》：敏感个人信息处理规则。',
];

function SectionHead({ index, eyebrow, title }: { index: string; eyebrow: string; title: string }) {
  return (
    <div className="border-b border-border pb-3">
      <div className="flex items-baseline gap-3">
        <span className="font-mono text-[10.5px] tracking-[0.14em] text-neutral-300">{index}</span>
        <span className="type-eyebrow">{eyebrow}</span>
      </div>
      <h2 className="type-title mt-2">{title}</h2>
    </div>
  );
}

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-10 md:pt-14">
      {/* 文件抬头 */}
      <header className="border-b-2 border-foreground/85 pb-7">
        <div className="type-eyebrow">项目说明与依据</div>
        <h1 className="type-display mt-3 max-w-[22ch]">关于反诈演练场</h1>
        <p className="type-lead mt-5 max-w-[64ch]">
          一款面向大学生的纯文字反诈演练器。AI 扮演诈骗分子，多轮诱导对话训练你识别 10
          种常见诈骗信号。结束后获得一张可解释的风险暴露报告卡——每条结论都能溯源到「你说了哪句话 → 命中哪个信号 → 为什么危险 → 你该怎么做」。
        </p>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[10.5px] tracking-wide text-neutral-500">
          <span>{SCENARIOS.length} 个场景</span>
          <span className="text-neutral-300">/</span>
          <span>{SIGNALS.length} 条信号</span>
          <span className="text-neutral-300">/</span>
          <span>纯文字 · 无需注册 · 数据不出浏览器</span>
          <span className="text-neutral-300">/</span>
          <span>2026</span>
        </div>
      </header>

      <div className="mt-12 grid gap-12 lg:grid-cols-[15rem_1fr] lg:gap-16">
        {/* 左侧：目录（长文档需要能定位）。移动端隐藏，不占篇幅。 */}
        <nav aria-label="目录" className="hidden lg:block">
          <div className="sticky top-24">
            <div className="type-eyebrow">目录</div>
            <ol className="mt-3 space-y-1 border-t border-border pt-3">
              {[
                ['01', '红线声明'],
                ['02', '素材来源与权威依据'],
                ['03', '方法论链路'],
                ['04', '为什么随机盲抽'],
                ['05', '两种运行模式'],
                ['06', '自检探针'],
                ['07', '诈骗信号与理论出处'],
              ].map(([n, label]) => (
                <li
                  key={n}
                  className="flex items-baseline gap-2.5 font-mono text-[10.5px] leading-relaxed tracking-wide text-neutral-500"
                >
                  <span className="text-neutral-300">{n}</span>
                  <span className="font-sans text-[12px]">{label}</span>
                </li>
              ))}
            </ol>
            <p className="mt-6 border-t border-border pt-3 text-[11px] leading-[1.7] text-neutral-500">
              正文宽度限制在 68 个字符左右，超过这个宽度中文长段会难以回行。
            </p>
          </div>
        </nav>

        {/* 右侧：正文列 */}
        <div className="min-w-0 space-y-12">
          {/* 01 红线声明 */}
          <section className="scroll-mt-24" id="red-line">
            <SectionHead index="01" eyebrow="边界" title="红线声明" />
            <div className="mt-5 border-l-2 border-danger bg-danger-soft/60 px-5 py-4">
              <p className="flex items-center gap-1.5 font-mono text-[10.5px] tracking-[0.14em] text-danger">
                <ShieldAlert className="h-3.5 w-3.5" />
                不可越过的底线
              </p>
              <p className="mt-2 max-w-[68ch] font-serif text-[15px] leading-[1.7] text-foreground">
                本产品不会教你诈骗。
              </p>
            </div>
            <ul className="mt-4 border-t border-border">
              {[
                '诈骗者话术绝不提供可迁移的操作细节（如具体 App 入口、精确账户操作步骤）。',
                '反转挑战的反馈只写防守视角——告诉你「对方为什么没上当」，不会教你「怎么骗得更狠」。',
                '我们不收集你的任何对话数据——所有内容只在你自己的浏览器中运行。',
                '所有诱导树话术、检测规则、反馈模板在上线前都经过红线条目自检。',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3 border-b border-border py-3">
                  <span className="mt-0.5 shrink-0 font-mono text-[10.5px] tracking-wider text-neutral-300">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="max-w-[68ch] text-[13.5px] leading-[1.85] text-foreground/85">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* 02 来源 */}
          <section className="scroll-mt-24" id="sources">
            <SectionHead index="02" eyebrow="依据" title="素材来源与权威依据" />
            <p className="mt-4 max-w-[68ch] text-[13.5px] leading-[1.85] text-muted-foreground">
              本产品的场景设计不是凭空编的，而是对齐官方公开通报的高发类型与真实案例。下面每一条都可以顺着机构与时间点自己核对。
            </p>
            {/* 定义列表 + 分隔线，替代原来的圆点列表 */}
            <dl className="mt-4 border-t border-border">
              {SOURCES.map(([label, body]) => (
                <div key={label} className="grid gap-1 border-b border-border py-3.5 md:grid-cols-[9rem_1fr] md:gap-6">
                  <dt className="font-mono text-[10.5px] leading-relaxed tracking-wide text-neutral-500">
                    {label}
                  </dt>
                  <dd className="max-w-[68ch] text-[13.5px] leading-[1.85] text-foreground/85">{body}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 max-w-[68ch] font-mono text-[10.5px] leading-relaxed tracking-wide text-neutral-500">
              每个场景对应的权威数据、真实案例与官方防范提示，会在演练结束后的报告中逐条展开并标注来源与发布时间。
            </p>
          </section>

          {/* 03 方法论 */}
          <section className="scroll-mt-24" id="method">
            <SectionHead index="03" eyebrow="方法论" title="从理论到验证的完整链路" />
            <p className="mt-4 max-w-[68ch] text-[13.5px] leading-[1.85] text-muted-foreground">
              产品的每个设计环节都挂接可追溯的理论或权威依据，而不是经验堆砌。
            </p>
            <ol className="mt-4 border-t border-border">
              {METHOD.map(([step, desc]) => (
                <li key={step} className="grid gap-1 border-b border-border py-3.5 md:grid-cols-[8.5rem_1fr] md:gap-6">
                  <div className="font-mono text-[10.5px] leading-relaxed tracking-wide text-neutral-500">
                    {step}
                  </div>
                  <div className="max-w-[68ch] text-[13.5px] leading-[1.85] text-foreground/85">{desc}</div>
                </li>
              ))}
            </ol>

            <h3 className="mt-8 flex items-center gap-2 text-[15px]">
              <BookOpen className="h-4 w-4 text-accent" />
              参考文献与权威出处
            </h3>
            <div className="mt-3 border-t border-border">
              {REFERENCES.map((ref, i) => (
                <div key={i} className="flex items-start gap-3 border-b border-border py-2.5">
                  <span className="mt-0.5 shrink-0 font-mono text-[10px] tracking-wider text-neutral-300">
                    [{i + 1}]
                  </span>
                  <span className="max-w-[68ch] font-mono text-[11.5px] leading-[1.75] text-muted-foreground">
                    {ref}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* 04 随机盲抽 */}
          <section className="scroll-mt-24" id="random">
            <SectionHead index="04" eyebrow="核心设定" title="为什么随机盲抽" />
            <div className="mt-5 border-l-2 border-accent/50 pl-5">
              <p className="max-w-[68ch] text-[14px] leading-[1.85] text-foreground/85">
                真实的诈骗不会提前告诉你「我是哪种类型」。如果让你先选场景，你的大脑会提前进入检查模式，训练测的就是知识记忆而非真实反应。因此演练入口不提供场景选择——系统随机分配，
                演练全程隐藏场景名称，直到报告揭晓。
                <strong className="font-semibold text-foreground">不确定性</strong>
                正是诈骗分子最依赖、也最该被训练的部分。
              </p>
            </div>
            <Link
              href="/scenarios"
              className="group mt-4 inline-flex h-11 items-center gap-1.5 text-[13px] font-medium text-foreground transition-colors hover:text-accent"
            >
              <Shuffle className="h-3.5 w-3.5" />
              看看场景库里有哪些场景
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </section>

          {/* 05 运行模式 */}
          <section className="scroll-mt-24" id="modes">
            <SectionHead index="05" eyebrow="架构" title="两种运行模式" />
            <dl className="mt-4 border-t border-border">
              {[
                [
                  '完整模式（LLM 驱动）',
                  '部署时设置服务端 API Key，诈骗者话术由 LLM 实时生成。更自然、更灵活。检测链路：规则层 + 模型层双层判定。',
                  '',
                ],
                [
                  '降级模式（本地句库）',
                  '无 Key 或 LLM 调用失败时自动切换。诈骗者话术从预置变体中选，检测链路走纯规则层。',
                  '永远可用——这是架构级兜底。',
                ],
              ].map(([name, body, note]) => (
                <div key={name} className="grid gap-1 border-b border-border py-3.5 md:grid-cols-[11rem_1fr] md:gap-6">
                  <dt className="flex items-start gap-1.5 font-mono text-[10.5px] leading-relaxed tracking-wide text-neutral-500">
                    <Cpu className="mt-0.5 h-3 w-3 shrink-0" />
                    {name}
                  </dt>
                  <dd className="max-w-[68ch] text-[13.5px] leading-[1.85] text-foreground/85">
                    {body}
                    {note && <strong className="ml-1 font-semibold text-safe">{note}</strong>}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* 06 自检。组件自带栏目名与标题，这里不再重复 SectionHead，
              否则同一个区块会出现两行大标题。 */}
          <section className="scroll-mt-24" id="audit">
            <AboutClient />
          </section>

          {/* 07 信号 */}
          <section className="scroll-mt-24" id="signals">
            <SectionHead index="07" eyebrow="识别清单" title="10 种诈骗信号与理论出处" />
            <p className="mt-4 max-w-[68ch] text-[13.5px] leading-[1.85] text-muted-foreground">
              十条信号分两层：情绪层影响你的判断，资产层直接指向钱。每条都标注它背后的理论出处，报告里会指出它出现在第几轮。
            </p>
            <div className="mt-4 border-t border-border">
              {SIGNALS.map((s, i) => (
                <div key={s.id} className="grid gap-1.5 border-b border-border py-3 md:grid-cols-[auto_7.5rem_1fr] md:items-baseline md:gap-4">
                  <span className="font-mono text-[10.5px] tracking-wider text-neutral-300">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-[13.5px] font-medium text-foreground">{s.label}</span>
                    <span
                      className={`rounded-tag px-1.5 py-px font-mono text-[10px] tracking-wide ${
                        s.layer === 'asset'
                          ? 'bg-danger-soft text-danger'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {s.layer === 'asset' ? '资产层' : '情绪层'}
                    </span>
                  </div>
                  <p className="max-w-[52ch] text-[12.5px] leading-[1.8] text-muted-foreground">
                    {s.theorySource}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 结尾 CTA */}
          <section className="border-t-2 border-foreground/85 pt-7">
            <div className="type-eyebrow">开始</div>
            <h2 className="type-title mt-2 max-w-[24ch]">知道了依据，剩下的只有练一次</h2>
            <p className="mt-3 max-w-[60ch] text-[13.5px] leading-[1.85] text-muted-foreground">
              读说明不需要很久，但读完之后你仍然不知道自己会不会踩进去。随机抽一个场景，五分钟就有答案。
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
              <Link
                href="/train"
                className="group inline-flex h-12 w-fit items-center justify-center gap-2.5 rounded-control bg-primary px-7 text-[15px] font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark active:translate-y-px"
              >
                开始随机演练
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/reverse"
                className="inline-flex h-12 w-fit items-center justify-center rounded-control border border-border px-6 text-[14px] font-medium text-foreground transition-colors hover:border-primary hover:bg-primary-soft"
              >
                试试反转挑战
              </Link>
              <span className="flex items-center gap-1.5 font-mono text-[10.5px] tracking-wide text-neutral-500">
                <GraduationCap className="h-3.5 w-3.5" />
                免费 · 无需注册 · 数据不出浏览器
              </span>
            </div>
          </section>

          <footer className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border pt-4 font-mono text-[10.5px] tracking-wide text-neutral-500">
            <Compass className="h-3.5 w-3.5" />
            <span>TRAE AI 全国大学生创造力大赛参赛作品</span>
            <span className="text-neutral-300">/</span>
            <span>2026</span>
          </footer>
        </div>
      </div>
    </main>
  );
}
