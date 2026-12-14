import Link from 'next/link';
import { ArrowRight, Lightbulb, Dices, EyeOff, Library } from 'lucide-react';
import { SCENARIOS } from '@/data/scenarios';

// 每个场景只给一行"你会接到什么"：用第一句接触方式，不写话术结构。
// 名字能看见 → 你知道库里有什么；内容不给 → 盲抽不被剧透。
const OPENING_HINT: Record<string, string> = {
  'advisor-emergency': '一个熟人先问你「最近忙不」，说有件小事想请托',
  'platform-refund': '一通自称电商客服的来电，说你有一笔退款要配合',
  'brushing-rebate': '一条「零门槛、日结」的兼职消息，说很适合学生',
  'concert-ticket': '一个陌生人私信你：票抢到了，原价转你',
  'fake-investment': '一条聊「最近行情」的搭讪，说普通人也能赚点',
  'police-impersonation': '一通自称市局刑侦支队的电话，先问你旁边有没有人',
  'campus-loan': '一通自称学生账户管理中心的电话，提到「征信会挂账」',
  'romance-scam': '一条深夜发来的消息：「还没睡吧，突然想跟你说句话」',
  'game-trade': '一个买家来问你的游戏号卖不卖，想聊两句',
  'flight-cancel': '一通自称航空公司客服的电话，说航班取消了要登记理赔',
  'fake-job': '一条招聘私信：海外岗位，门槛不高，待遇比国内好不少',
  'sextortion': '一条开门见山的威胁：「我这边有你手机里的东西」',
  'ai-voice': '一通声音像家里人的求救电话，让你别问他在哪儿',
  'scholarship': '一通自称学校资助中心的电话，说打款失败要核对信息',
};

/** 难度为编辑判断，依据话术轮次上限与通报中的单案损失规模，不是官方评级。 */
const DIFFICULTY: Record<string, '高' | '中' | '低'> = {
  'advisor-emergency': '中',
  'platform-refund': '低',
  'brushing-rebate': '低',
  'concert-ticket': '中',
  'fake-investment': '高',
  'police-impersonation': '高',
  'campus-loan': '中',
  'romance-scam': '高',
  'game-trade': '中',
  'flight-cancel': '中',
  'fake-job': '高',
  'sextortion': '高',
  'ai-voice': '高',
  'scholarship': '中',
};

/** 是否属于公安部通报的十大高发类型（依据场景自带 rank 字段措辞判定） */
function inTopTen(rank: string) {
  return !rank.includes('未被单列为十大高发类型');
}

export default function ScenariosPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-10 md:pt-14">
      <header className="border-b border-border pb-8">
        <div className="type-eyebrow">场景库 · 目录</div>
        <h1 className="type-title mt-2.5 max-w-[24ch]">这一页没有「选择场景」这个按钮</h1>
        <p className="type-lead mt-4 max-w-[62ch]">
          真实的诈骗从来不会提前告诉你「我是哪种类型」。所以我们不让你选场景——系统会从{' '}
          <strong className="font-semibold text-foreground">{SCENARIOS.length} 个高发场景</strong>
          中随机抽一个给你，演练全程不显示场景名称，直到报告揭晓。
        </p>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
        {/* 左：为什么不让选 + CTA */}
        <div>
          <div className="type-eyebrow">为什么不让选</div>
          <h2 className="type-title mt-2 max-w-[20ch]">选场景，测的就不是你了</h2>

          <div className="mt-5 border-l-2 border-accent/50 pl-5">
            <p className="max-w-[46ch] text-[14px] leading-[1.85] text-foreground/85">
              一旦你提前知道「这是刷单诈骗」，你的大脑就会自动进入检查模式，这次训练测的就不是你的真实反应，而是你的知识记忆。随机盲抽保留了
              <strong className="font-semibold text-foreground">不确定性</strong>
              ——这恰恰是诈骗分子最依赖、也最该被训练的部分。
            </p>
          </div>

          <dl className="mt-7 border-t border-border">
            {[
              ['场景库依据', '题库对齐公安部 2026 年 6 月通报的十大高发诈骗类型（该 10 类合计占全部电诈案件 85%）。每个场景的诱导结构、真实案例与官方防范提示都标注了来源，在演练结束后的报告中逐条展开。'],
              ['演练中不显示提示', '默认不显示信号徽章，让你真实感受「不知道哪句话有问题」的状态。你可以随时点击求助，求助轮不计独立识别率。'],
            ].map(([label, body]) => (
              <div key={label} className="border-b border-border py-3.5">
                <dt className="font-mono text-[10.5px] tracking-wide text-neutral-500">{label}</dt>
                <dd className="mt-1.5 max-w-[52ch] text-[13.5px] leading-[1.85] text-muted-foreground">
                  {body}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-8">
            <Link
              href="/train"
              className="group inline-flex h-12 w-fit items-center justify-center gap-2.5 rounded-control bg-primary px-7 text-[15px] font-medium text-primary-foreground shadow-primary transition hover:bg-primary-dark active:translate-y-px"
            >
              开始随机演练
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <p className="mt-3 font-mono text-[10.5px] tracking-wide text-neutral-500">
              每次点击都会重新随机分配 · 免费 · 无需注册
            </p>
          </div>

          <div className="mt-7 flex items-start gap-2 border border-border bg-warning-soft px-4 py-3">
            <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
            <p className="text-[12.5px] leading-[1.8] text-foreground/85">
              演练结束后，报告会一次性摊开所有信号与场景真实数据。中途不知道是哪个场景，是设计，不是缺失。
            </p>
          </div>
        </div>

        {/* 右：场景目录。同权重条目走分隔线网格，一条一行，不套卡片。 */}
        <div>
          <div className="flex items-baseline justify-between gap-3 border-b border-foreground/85 pb-2.5">
            <div>
              <div className="type-eyebrow">库存清单</div>
              <h2 className="mt-1.5 flex items-center gap-2 text-[15px]">
                <Library className="h-4 w-4 text-neutral-500" />
                题库里有这 {SCENARIOS.length} 个场景
              </h2>
            </div>
            <span className="tabular shrink-0 font-mono text-[10.5px] tracking-wide text-neutral-500">
              {SCENARIOS.length} 项
            </span>
          </div>

          {SCENARIOS.map((s, i) => {
            const level = DIFFICULTY[s.id] ?? '中';
            return (
              <div
                key={s.id}
                className="grid grid-cols-[2.25rem_1fr] gap-x-3 border-b border-border py-3 transition-colors hover:bg-muted/50 sm:grid-cols-[2.25rem_1fr_5.5rem]"
              >
                <span className="row-start-1 pt-0.5 font-mono text-[11px] tracking-wider text-neutral-300">
                  {String(i + 1).padStart(2, '0')}
                </span>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                    <span className="text-[13.5px] font-medium text-foreground">{s.title}</span>
                    <span
                      className={`rounded-tag px-1.5 py-px font-mono text-[9.5px] tracking-wide ${
                        inTopTen(s.evidence.rank)
                          ? 'bg-muted text-muted-foreground'
                          : 'bg-warning-soft text-warning'
                      }`}
                    >
                      {inTopTen(s.evidence.rank) ? '十大高发' : '专项预警'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12.5px] leading-[1.75] text-muted-foreground">
                    {OPENING_HINT[s.id] ?? '你会收到一条来路不明的第一条消息'}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] tracking-wide text-neutral-300">
                    {s.evidence.fraudType}
                  </p>
                </div>

                <div className="col-start-2 mt-1 flex items-center gap-2 font-mono text-[10px] tracking-wide text-neutral-500 sm:col-start-3 sm:mt-0 sm:flex-col sm:items-end sm:gap-0.5 sm:pt-0.5">
                  <span className="tabular">最多 {s.maxTurns} 轮</span>
                  <span
                    className={
                      level === '高' ? 'text-accent' : level === '中' ? 'text-foreground/70' : 'text-neutral-500'
                    }
                  >
                    难度 {level}
                  </span>
                </div>
              </div>
            );
          })}

          <p className="mt-3 max-w-[54ch] font-mono text-[10px] leading-relaxed tracking-wide text-neutral-500">
            只列名称与第一句接触方式，不列话术结构、不给诱导步骤。抽到哪一个、几轮、什么身份，都在按下「开始」之后才确定。难度为编辑判断，依据轮次上限与通报中的单案损失规模，不是官方评级。
          </p>

          <div className="mt-6 flex items-start gap-2.5 border border-border bg-card px-4 py-3.5">
            <Dices className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <p className="text-[12.5px] leading-[1.8] text-muted-foreground">
              想指定身份或轮数？在
              <Link href="/personas" className="mx-1 font-medium text-foreground underline-offset-2 hover:text-accent hover:underline">
                选择画像
              </Link>
              里可以设定骗子的姓名、语气与施压步数——但场景依然是随机分配的。
              <span className="mt-1 flex items-center gap-1 font-mono text-[10px] tracking-wide text-neutral-500">
                <EyeOff className="h-3 w-3" />
                演练全程不显示场景名称
              </span>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
