import Link from 'next/link';
import AboutClient from './AboutClient';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 space-y-8">
      <section>
        <h1 className="text-2xl font-bold mb-3">关于反诈演练场</h1>
        <p className="text-neutral-600 leading-relaxed">
          这是一款面向大学生的纯文字反诈演练器。AI 扮演诈骗分子，多轮诱导对话训练你识别 10 种常见诈骗信号。
          结束后获得一张可解释的风险暴露报告卡——每条结论都能溯源到"你说了哪句话 → 命中哪个信号 → 为什么危险 → 你该怎么做"。
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3 text-danger">🔒 红线声明</h2>
        <div className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm leading-relaxed text-neutral-800 space-y-2">
          <p>
            <strong>本产品不会教你诈骗。</strong> 所有生成内容的底线是：
          </p>
          <ul className="list-disc list-inside space-y-1 text-neutral-700">
            <li>诈骗者话术绝不提供可迁移的操作细节（如具体 App 入口、精确账户操作步骤）</li>
            <li>反转挑战的反馈<strong>只写防守视角</strong>——告诉你"对方为什么没上当"，不会教你"怎么骗得更狠"</li>
            <li>我们不收集你的任何对话数据——所有内容只在你自己的浏览器中运行</li>
            <li>所有诱导树话术、检测规则、反馈模板在上线前都经过红线条目自检</li>
          </ul>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">📚 素材来源与权威依据</h2>
        <p className="text-sm text-neutral-700 leading-relaxed mb-3">
          本产品的场景设计不是凭空编的，而是对齐官方公开通报的高发类型与真实案例：
        </p>
        <ul className="list-disc list-inside text-sm text-neutral-700 space-y-1">
          <li>
            <strong>高发类型</strong>：公安部 2026 年 6 月 12 日发布会通报的十大高发诈骗类型
            （刷单返利、虚假购物服务、虚假网络投资理财、冒充电商物流客服、贷款征信、网络游戏虚假交易、
            网络婚恋交友、冒充公检法、冒充领导熟人、机票退改签），该 10 类合计占全部电诈案件 85%
          </li>
          <li>
            <strong>宏观数据</strong>：2025 年全国侦破电诈案件 25.8 万起、紧急止付涉诈资金 2170.7 亿元（公安部）；
            2025 年起诉电诈犯罪 6.9 万人（最高人民检察院工作报告）
          </li>
          <li>
            <strong>受害人画像</strong>：湖北省公安厅 2025 年数据显示 16-35 岁青年占受骗人 45.86%，
            其中 16-25 岁 00 后占 21.5%；上海市公安局数据显示 25 岁以下群体占全部电诈案件 15%
          </li>
          <li>
            <strong>校园案例</strong>：公安部暑期安全提示、北京化工大学/辽宁科技大学/榆林大学等高校保卫处警情通报
          </li>
          <li>
            <strong>10 种诈骗信号分类</strong>：参考公开反诈通报与国家反诈中心常见套路分类
          </li>
          <li>
            <strong>诱导树话术</strong>：我们原创创作，基于真实诈骗话术的结构模式，逐条过红线检查
          </li>
        </ul>
        <p className="mt-3 text-xs text-neutral-500">
          每个场景对应的权威数据、真实案例与官方防范提示，会在演练结束后的报告中逐条展开并标注来源与发布时间。
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">🎲 为什么随机盲抽</h2>
        <p className="text-sm text-neutral-700 leading-relaxed">
          真实的诈骗不会提前告诉你"我是哪种类型"。如果让你先选场景，你的大脑会提前进入检查模式，
          训练测的就是知识记忆而非真实反应。因此演练入口不提供场景选择——系统随机分配，
          演练全程隐藏场景名称，直到报告揭晓。<strong>不确定性</strong>正是诈骗分子最依赖、也最该被训练的部分。
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">⚙️ 两种运行模式</h2>
        <div className="grid md:grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="font-semibold mb-1">完整模式（LLM 驱动）</div>
            <div className="text-neutral-600 leading-relaxed">
              部署时设置服务端 API Key，诈骗者话术由 LLM 实时生成。更自然、更灵活。
              检测链路：规则层 + 模型层双层判定。
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="font-semibold mb-1">降级模式（本地句库）</div>
            <div className="text-neutral-600 leading-relaxed">
              无 Key 或 LLM 调用失败时自动切换。诈骗者话术从预置变体中选，检测链路走纯规则层。
              <strong className="text-safe">永远可用</strong>——这是架构级兜底。
            </div>
          </div>
        </div>
      </section>

      <AboutClient />

      <section>
        <h2 className="text-lg font-semibold mb-3">🎓 10 种诈骗信号</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
          {[
            ['制造紧迫感', 'urgency'],
            ['冒用权威', 'authority'],
            ['引导转账', 'fund_transfer'],
            ['索要验证码', 'otp_or_remote'],
            ['跳出官方', 'channel_switch'],
            ['套取信息', 'info_harvest'],
            ['要求保密', 'secrecy'],
            ['情感绑架', 'emotional'],
            ['承诺高回报', 'reward_promise'],
            ['退款理赔', 'refund_bait'],
          ].map(([label, id]) => (
            <div key={id} className="rounded-lg border border-border bg-card p-2 text-center">
              {label}
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">🚀 快速开始</h2>
        <div className="flex gap-3">
          <Link href="/train" className="rounded-full bg-primary px-5 py-2 text-primary-foreground font-medium">
            开始随机演练
          </Link>
          <Link href="/reverse" className="rounded-full border border-border px-5 py-2 font-medium hover:border-primary">
            试试反转挑战
          </Link>
        </div>
      </section>

      <footer className="pt-4 border-t border-border text-xs text-neutral-500">
        由 TRAE AI 全国大学生创造力大赛参赛作品 · 2026
      </footer>
    </div>
  );
}
