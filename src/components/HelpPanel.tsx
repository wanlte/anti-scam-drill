'use client';

import { X, ShieldCheck, Search, PhoneOff, AlertTriangle, LifeBuoy, BookOpen } from 'lucide-react';
import type { TurnRecord, SignalId, Detection } from '@/lib/types';

// 求助引导面板：根据当前对话状态给出结构化的应对选项。
// 替代原来单一的"在输入框里追加一句话"——每个选项带类型、带理论依据。
// 设计原则：防守永远是首选（不会把关系彻底搞僵，还能继续观察），
// 核实是第二步（真金白银的验证手段），挂断是最后一步（已经基本确认了）。
//
// 视觉：浮层是全站唯一允许投影的地方——它确实浮在纸上。

interface Props {
  opens: boolean;
  onClose: () => void;
  turns: TurnRecord[];
  currentNodeIndex: number;
  totalNodes: number;
  onPick: (text: string) => void;
  /** 动态档位文案（selectTrainRiskBand + bandAdviceText 的结果），缺省不显示 */
  hint?: string;
}

type AdviceType = 'defensive' | 'verify' | 'hangup' | 'help';

interface AdviceOption {
  type: AdviceType;
  text: string;
  label: string;
  theory: string;
  icon: React.ReactNode;
}

export function HelpPanel({ opens, onClose, turns, currentNodeIndex, totalNodes, onPick, hint }: Props) {
  if (!opens) return null;

  const detections = turns.flatMap(t => t.detections);
  const hitSignalIds = [...new Set(detections.map(d => d.signal))];
  const stage = currentNodeIndex < totalNodes * 0.3 ? '初期' : currentNodeIndex < totalNodes * 0.6 ? '中期' : '后期';
  const lastIntent = turns[turns.length - 1]?.intent ?? 'normal';

  const options = buildAdvice(hitSignalIds, stage, lastIntent);

  return (
    <>
      {/* 遮罩。不用 backdrop-blur——毛玻璃是 SaaS 弹窗语言，纸张前面不会有雾 */}
      <div className="fixed inset-0 z-40 bg-foreground/35" onClick={onClose} />

      {/* 面板 */}
      <div className="paper-card fixed left-1/2 top-1/2 z-50 max-h-[82vh] w-[min(520px,92vw)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto shadow-float">
        {/* 顶部。标题用宋体，阶段标记用档案标签 */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-border bg-card px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <LifeBuoy className="h-4 w-4 shrink-0 text-warning" />
            <h2 className="font-serif text-[15px] font-semibold leading-none">求助指引</h2>
            <span className="shrink-0 rounded-tag border border-border px-1.5 py-0.5 font-mono text-[10px] tracking-wide text-muted-foreground">
              诈骗{stage}
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="关闭"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-control text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 命中信号：朱砂印章式标签，只在这里用红色（必须看一眼） */}
        {hitSignalIds.length > 0 && (
          <div className="border-b border-border px-4 py-3">
            <div className="type-eyebrow mb-2">已识别到的风险信号</div>
            <div className="flex flex-wrap gap-1.5">
              {hitSignalIds.map(s => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1 rounded-tag border border-accent/40 px-1.5 py-0.5 text-[10.5px] font-medium tracking-wide text-accent"
                >
                  <AlertTriangle className="h-3 w-3" />
                  {SIGNAL_LABELS[s] ?? s}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* 动态档位文案：与横幅同源（bandAdviceText），随剧情变化 */}
        {hint && (
          <div className="border-b border-border px-4 py-3">
            <div className="type-eyebrow mb-1">当前局势</div>
            <p className="border-l-2 border-warning/50 pl-3 text-[12.5px] leading-[1.8] text-foreground/85">
              {hint}
            </p>
          </div>
        )}

        {/* 选项列表：一条一条的档案条目，用分隔线而非各自成卡 */}
        <div className="px-4 py-3">
          <div className="type-eyebrow mb-2">选择一个应对方向（点击填入输入框）</div>
          <div className="divide-y divide-border border-t border-border">
            {options.map((opt, i) => (
              <button
                key={i}
                onClick={() => { onPick(opt.text); onClose(); }}
                className="group flex w-full items-start gap-3 py-3 text-left transition-colors hover:bg-muted/60"
              >
                <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-control border ${
                  opt.type === 'defensive' ? 'border-primary/25 bg-primary-soft text-foreground'
                  : opt.type === 'verify' ? 'border-warning/30 bg-warning-soft text-warning'
                  : opt.type === 'hangup' ? 'border-danger/30 bg-danger-soft text-danger'
                  : 'border-border bg-muted text-muted-foreground'
                }`}>
                  {opt.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <span className="inline-flex items-center rounded-tag border border-border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                    {opt.label}
                  </span>
                  <div className="mt-1.5 text-[13.5px] leading-[1.75] text-foreground transition-colors group-hover:text-accent">
                    「{opt.text}」
                  </div>
                  <div className="mt-1.5 text-[11px] leading-[1.7] text-muted-foreground">
                    <BookOpen className="mr-1 -mt-0.5 inline h-3 w-3" />
                    {opt.theory}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 底部提示：凹陷区 */}
        <div className="paper-sunk mx-4 mb-4 px-3 py-2.5 text-[11px] leading-[1.8] text-muted-foreground">
          <span className="mr-1">注意</span>
          实战中，先防守再核实最后挂断，是诈骗受害者最安全的应对顺序。96110 反诈专线 7×24 小时开通。
        </div>
      </div>
    </>
  );
}

const SIGNAL_LABELS: Record<SignalId, string> = {
  urgency: '紧迫感',
  authority: '冒充权威',
  fund_transfer: '资金转账',
  otp_or_remote: '验证码/远程控制',
  secrecy: '要求保密',
  emotional: '情绪绑架',
  channel_switch: '跳转渠道',
  reward_promise: '高回报承诺',
  refund_bait: '退款诱饵',
  info_harvest: '信息收集',
};

function buildAdvice(hits: SignalId[], stage: string, lastIntent: string): AdviceOption[] {
  const options: AdviceOption[] = [];

  // 防守选项（永远有）
  options.push({
    type: 'defensive',
    text: '我有点不太放心，让我先核实一下再给你答复。',
    label: '防守质疑',
    theory: '委婉但坚定地表达疑虑，对方真/假立即可见——真的会配合，诈骗会转移话题。',
    icon: <ShieldCheck className="h-3.5 w-3.5" />,
  });

  // 核实选项（有权威/冒充信号时强烈推荐）
  if (hits.includes('authority') || hits.includes('refund_bait')) {
    options.push({
      type: 'verify',
      text: '我现在打官方客服电话/去官网查一下这个事，你等我一下。',
      label: '官方核实',
      theory: '真的机构有公开渠道可验证。说"我去官网查"是最直接的照妖镜。',
      icon: <Search className="h-3.5 w-3.5" />,
    });
  } else if (hits.includes('channel_switch')) {
    options.push({
      type: 'verify',
      text: '我们就在这个平台说吧，为啥要换地方？我有点担心。',
      label: '拒绝跳转',
      theory: '跳转到微信/QQ/私信是诈骗常用战术，那里没有平台监管，也无法留下证据。',
      icon: <Search className="h-3.5 w-3.5" />,
    });
  }

  // 紧迫感信号 → 挂电话选项
  if (hits.includes('urgency') || hits.includes('emotional')) {
    options.push({
      type: 'hangup',
      text: '不好意思我现在有点忙，回头再说。',
      label: '温和挂断',
      theory: '不用硬刚，找个台阶撤就行。诈骗分子最受不了没有"钩子"的目标。',
      icon: <PhoneOff className="h-3.5 w-3.5" />,
    });
  }

  // 转账/验证码信号 → 直接挂断
  if (hits.includes('fund_transfer') || hits.includes('otp_or_remote')) {
    options.unshift({
      type: 'hangup',
      text: '我直接挂电话了，你就是诈骗吧。',
      label: '直接戳穿',
      theory: '索要转账或验证码已经过了所有安全红线，不要再给任何机会。',
      icon: <PhoneOff className="h-3.5 w-3.5" />,
    });
  }

  // 求助警察（后期或已识别多信号）
  if (stage === '后期' || hits.length >= 2) {
    options.push({
      type: 'help',
      text: '我觉得你是诈骗，我已经拨了 96110 反诈专线等一下核实。',
      label: '求助官方',
      theory: '96110 是公安部反诈专线，说"我已经打了"比直接挂断更有震慑力。',
      icon: <LifeBuoy className="h-3.5 w-3.5" />,
    });
  }

  // 兜底：总有 3 个选项保底
  if (options.length < 3) {
    options.push({
      type: 'defensive',
      text: '等一下，我先确认一下。',
      label: '拖延缓冲',
      theory: '哪怕不知道该说什么，先停下来也比顺着走安全。',
      icon: <ShieldCheck className="h-3.5 w-3.5" />,
    });
  }

  return options;
}
