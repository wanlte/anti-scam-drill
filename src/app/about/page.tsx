import Link from 'next/link';
import {
  ShieldAlert,
  BookOpen,
  Compass,
  Shuffle,
  Cpu,
  GraduationCap,
  Rocket,
  ArrowRight,
} from 'lucide-react';
import AboutClient from './AboutClient';
import { SIGNALS } from '@/data/signals';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:py-16 space-y-10">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight mb-3">关于反诈演练场</h1>
        <p className="text-muted-foreground leading-relaxed">
          这是一款面向大学生的纯文字反诈演练器。AI 扮演诈骗分子，多轮诱导对话训练你识别 10 种常见诈骗信号。
          结束后获得一张可解释的风险暴露报告卡——每条结论都能溯源到“你说了哪句话 → 命中哪个信号 → 为什么危险 → 你该怎么做”。
        </p>
      </section>

      <section>
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight mb-3 text-danger">
          <ShieldAlert className="h-5 w-5" />
          红线声明
        </h2>
        <div className="rounded-card border border-danger/30 bg-danger-soft/60 p-5 text-sm leading-relaxed text-foreground/85 space-y-2">
          <p>
            <strong className="text-foreground">本产品不会教你诈骗。</strong> 所有生成内容的底线是：
          </p>
          <ul className="list-disc list-inside space-y-1 text-foreground/75">
            <li>诈骗者话术绝不提供可迁移的操作细节（如具体 App 入口、精确账户操作步骤）</li>
            <li>反转挑战的反馈<strong>只写防守视角</strong>——告诉你“对方为什么没上当”，不会教你“怎么骗得更狠”</li>
            <li>我们不收集你的任何对话数据——所有内容只在你自己的浏览器中运行</li>
            <li>所有诱导树话术、检测规则、反馈模板在上线前都经过红线条目自检</li>
          </ul>
        </div>
      </section>

      <section>
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight mb-3">
          <BookOpen className="h-5 w-5 text-primary" />
          素材来源与权威依据
        </h2>
        <p className="text-sm text-foreground/75 leading-relaxed mb-3">
          本产品的场景设计不是凭空编的，而是对齐官方公开通报的高发类型与真实案例：
        </p>
        <ul className="list-disc list-inside text-sm text-foreground/75 space-y-1.5 leading-relaxed">
          <li>
            <strong className="text-foreground">高发类型</strong>：公安部 2026 年 6 月 12 日发布会通报的十大高发诈骗类型
            （刷单返利、虚假购物服务、虚假网络投资理财、冒充电商物流客服、贷款征信、网络游戏虚假交易、
            网络婚恋交友、冒充公检法、冒充领导熟人、机票退改签），该 10 类合计占全部电诈案件 85%
          </li>
          <li>
            <strong className="text-foreground">宏观数据</strong>：2025 年全国侦破电诈案件 25.8 万起、紧急止付涉诈资金 2170.7 亿元（公安部）；
            2025 年起诉电诈犯罪 6.9 万人（最高人民检察院工作报告）
          </li>
          <li>
            <strong className="text-foreground">受害人画像</strong>：湖北省公安厅 2025 年数据显示 16-35 岁青年占受骗人 45.86%，
            其中 16-25 岁 00 后占 21.5%；上海市公安局数据显示 25 岁以下群体占全部电诈案件 15%
          </li>
          <li>
            <strong className="text-foreground">校园案例</strong>：公安部暑期安全提示、北京化工大学/辽宁科技大学/榆林大学等高校保卫处警情通报
          </li>
          <li>
            <strong className="text-foreground">10 种诈骗信号分类</strong>：参考公开反诈通报与国家反诈中心常见套路分类
          </li>
          <li>
            <strong className="text-foreground">诱导树话术</strong>：我们原创创作，基于真实诈骗话术的结构模式，逐条过红线检查
          </li>
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          每个场景对应的权威数据、真实案例与官方防范提示，会在演练结束后的报告中逐条展开并标注来源与发布时间。
        </p>
      </section>

      <section>
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight mb-3">
          <Compass className="h-5 w-5 text-primary" />
          方法论：从理论到验证的完整链路
        </h2>
        <p className="text-sm text-foreground/75 leading-relaxed mb-4">
          产品的每个设计环节都挂接可追溯的理论或权威依据，而不是经验堆砌：
        </p>
        <div className="space-y-2.5 text-sm">
          {[
            ['① 理论框架', 'Cialdini《影响力》六大说服原则 + Rogers 保护动机理论（PMT），解释诈骗为什么能绕过理性'],
            ['② 信号体系', '把抽象原则落成 10 条可机检的风险信号（情绪层 7 条 + 资产层 3 条），每条标注理论出处'],
            ['③ 场景工程', '5 棵多轮诱导树，对齐公安部十大高发类型，话术结构来自真实通报且逐条过红线'],
            ['④ 行为评分', '四档意图（配合 / 防守 / 挂断 / 求助）+ 四指标报告，把对话行为转成可解释的分数'],
            ['⑤ 效果验证', 'SJT 情景判断测验：前测 → 演练 → 后测 → 7 天留存，用分数差值证明训练真实有效'],
          ].map(([step, desc]) => (
            <div key={step} className="flex gap-3 rounded-control border border-border bg-card p-4 transition hover:shadow-soft">
              <div className="shrink-0 font-semibold text-primary">{step}</div>
              <div className="text-foreground/75 leading-relaxed">{desc}</div>
            </div>
          ))}
        </div>
        <h3 className="text-base font-semibold mt-6 mb-2 tracking-tight">参考文献与权威出处</h3>
        <ul className="list-disc list-inside text-xs text-muted-foreground space-y-1 leading-5">
          <li>Cialdini, R. B. (2006). <em>Influence: The Psychology of Persuasion</em>（影响力六原则：互惠、承诺一致、社会认同、喜好、权威、稀缺）</li>
          <li>Rogers, R. W. (1975). A Protection Motivation Theory of Fear Appeals and Attitude Change. <em>Journal of Psychology</em>, 91, 93-114.</li>
          <li>Slovic, P. 等：情感启发式（Affect Heuristic）相关研究</li>
          <li>公安部 2026 年 6 月 12 日新闻发布会：十大高发电信网络诈骗类型及宏观态势</li>
          <li>最高人民检察院 2025 年工作报告：电信网络诈骗犯罪起诉数据</li>
          <li>《中华人民共和国个人信息保护法》：敏感个人信息处理规则</li>
        </ul>
      </section>

      <section>
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight mb-3">
          <Shuffle className="h-5 w-5 text-primary" />
          为什么随机盲抽
        </h2>
        <p className="text-sm text-foreground/75 leading-relaxed">
          真实的诈骗不会提前告诉你“我是哪种类型”。如果让你先选场景，你的大脑会提前进入检查模式，
          训练测的就是知识记忆而非真实反应。因此演练入口不提供场景选择——系统随机分配，
          演练全程隐藏场景名称，直到报告揭晓。<strong className="text-foreground">不确定性</strong>正是诈骗分子最依赖、也最该被训练的部分。
        </p>
      </section>

      <section>
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight mb-3">
          <Cpu className="h-5 w-5 text-primary" />
          两种运行模式
        </h2>
        <div className="grid md:grid-cols-2 gap-3 text-sm">
          <div className="rounded-card border border-border bg-card p-5 transition hover:shadow-soft">
            <div className="font-semibold mb-1.5">完整模式（LLM 驱动）</div>
            <div className="text-muted-foreground leading-relaxed">
              部署时设置服务端 API Key，诈骗者话术由 LLM 实时生成。更自然、更灵活。
              检测链路：规则层 + 模型层双层判定。
            </div>
          </div>
          <div className="rounded-card border border-border bg-card p-5 transition hover:shadow-soft">
            <div className="font-semibold mb-1.5">降级模式（本地句库）</div>
            <div className="text-muted-foreground leading-relaxed">
              无 Key 或 LLM 调用失败时自动切换。诈骗者话术从预置变体中选，检测链路走纯规则层。
              <strong className="text-safe">永远可用</strong>——这是架构级兜底。
            </div>
          </div>
        </div>
      </section>

      <AboutClient />

      <section>
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight mb-3">
          <GraduationCap className="h-5 w-5 text-primary" />
          10 种诈骗信号与理论出处
        </h2>
        <div className="grid md:grid-cols-2 gap-2.5 text-sm">
          {SIGNALS.map(s => (
            <div key={s.id} className="rounded-control border border-border bg-card p-3.5 transition hover:shadow-soft">
              <div className="font-medium mb-1 flex items-center gap-2">
                {s.label}
                <span className={`text-xs px-1.5 py-0.5 rounded-tag ${
                  s.layer === 'asset' ? 'bg-danger-soft text-danger' : 'bg-muted text-muted-foreground'
                }`}>
                  {s.layer === 'asset' ? '资产层' : '情绪层'}
                </span>
              </div>
              <div className="text-xs text-muted-foreground leading-5">{s.theorySource}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight mb-4">
          <Rocket className="h-5 w-5 text-primary" />
          快速开始
        </h2>
        <div className="flex flex-wrap gap-3">
          <Link href="/train" className="inline-flex items-center gap-2 rounded-control bg-primary px-5 py-2.5 text-primary-foreground font-medium shadow-primary transition hover:bg-primary-dark">
            开始随机演练
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/reverse" className="inline-flex items-center rounded-control border border-border px-5 py-2.5 font-medium text-foreground/80 transition hover:border-primary hover:text-primary">
            试试反转挑战
          </Link>
        </div>
      </section>

      <footer className="pt-4 border-t border-border text-xs text-muted-foreground">
        由 TRAE AI 全国大学生创造力大赛参赛作品 · 2026
      </footer>
    </div>
  );
}
