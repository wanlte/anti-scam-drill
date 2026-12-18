'use client';

import type { PhoneMessage } from '@/lib/phone/types';
import { TypingDots, StreamingText, useAutoScroll, type ChatSkinProps } from './shared';
import { MessageBody } from './WeChatSkin';

/**
 * 伪造的"投资/贷款 App"内部界面。
 *
 * 这是骗局里最阴的一层：受害者被引导下载一个 App，里面有自己的"账户余额"和"收益"，
 * 数字每天在涨，于是他把这当成真实资产——直到提现时才发现那只是一个网页套壳。
 *
 * 设计上必须"像正经金融 App"：深色财富感（黑金/深红），而不是浅色工具风。
 * 余额数字要放在最显眼的位置，因为那才是钩子。
 */

export function FakeAppSkin({ config, messages, typing, streamText = '', notice, composer }: ChatSkinProps) {
  const scroller = useAutoScroll(`${messages.length}:${typing ? 1 : 0}:${streamText.length}`);
  const theme = config.appTheme || '#c0392b';
  const appName = config.appName || '环球优选';

  /**
   * 从消息里推算"账户余额"：转账/红包金额累加，乘以一个漂亮的收益率。
   * 不做真实账务，只为了让屏幕上的数字随剧情增长——
   * 用户看到余额变大时的兴奋，就是他后来亏钱时痛苦的来源。
   */
  const injected = messages.reduce((sum, m) => {
    if (m.payload.kind === 'transfer' || m.payload.kind === 'redpacket') return sum + m.payload.amount;
    return sum;
  }, 0);
  const balance = 12_800 + Math.round(injected * 1.3862);

  const renderMsg = (msg: PhoneMessage) => {
    if (msg.payload.kind === 'system' || msg.payload.kind === 'recalled') {
      const text = msg.payload.kind === 'recalled' ? msg.payload.text || '对方撤回了一条消息' : msg.payload.text;
      return (
        <div key={msg.id} className="py-2 text-center">
          <span className="text-[11px] text-white/40">{text}</span>
        </div>
      );
    }
    const mine = msg.from === 'me';
    return (
      <div key={msg.id} className={`mb-3 flex ${mine ? 'justify-end' : 'justify-start'}`}>
        <div
          className="max-w-[240px] px-3 py-2"
          style={{
            borderRadius: mine ? '14px 14px 3px 14px' : '14px 14px 14px 3px',
            background: mine ? theme : 'rgba(255,255,255,0.08)',
            color: '#fff',
          }}
        >
          <div style={{ color: '#fff' }}>
            {msg.payload.kind === 'text' ? (
              <span className="block whitespace-pre-wrap break-words text-[14px] leading-snug text-white">
                {msg.payload.text}
              </span>
            ) : (
              <div className="text-[13px] text-white/85">
                <MessageBody payload={msg.payload} onDark />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="flex min-h-0 flex-1 flex-col"
      style={{ background: 'linear-gradient(180deg,#1b1b1f 0%,#141416 55%,#0d0d0f 100%)' }}
    >
      {/* App 顶栏。名字可配，因为不同剧本伪造的平台名不一样 */}
      <header className="relative z-10 flex h-[50px] shrink-0 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-[8px] text-[13px] font-bold text-white"
            style={{ background: theme }}
          >
            {appName.slice(0, 1)}
          </span>
          <span className="text-[14px] font-medium tracking-wide text-white">{appName}</span>
        </div>
        <span className="text-[12px] text-white/40">在线客服</span>
      </header>

      {notice && <div className="relative z-10 shrink-0 px-3 pt-1">{notice}</div>}

      {/* 资产卡。金色描边 + 大数字，国内金融 App 的标准做法 */}
      <div className="shrink-0 px-4 pb-3 pt-1">
        <div
          className="relative overflow-hidden rounded-[14px] px-4 py-4"
          style={{
            background: 'linear-gradient(135deg,#3a2f1c 0%,#241d12 60%,#1a150e 100%)',
            border: '1px solid rgba(212,175,55,0.28)',
          }}
        >
          <div className="text-[11px] tracking-wide text-[#d4af37]/80">账户总资产（元）</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-[29px] font-semibold leading-none text-white tabular-nums">
              {balance.toLocaleString('zh-CN')}
            </span>
            <span className="text-[11px] text-[#4ade80]">+38.62%</span>
          </div>
          <div className="mt-3 flex gap-2">
            <span
              className="flex-1 rounded-[8px] py-1.5 text-center text-[12px] font-medium text-white"
              style={{ background: theme }}
            >
              立即充值
            </span>
            <span className="flex-1 rounded-[8px] border border-white/15 py-1.5 text-center text-[12px] text-white/75">
              申请提现
            </span>
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full opacity-20 blur-2xl"
            style={{ background: '#d4af37' }}
          />
        </div>
      </div>

      {/* 客服对话区 */}
      <div ref={scroller} className="wb-phone-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-2">
        <div className="mb-2 text-center text-[10px] text-white/30">专属客服 · 全程一对一指导</div>
        {messages.map(renderMsg)}
        {typing && (
          <div className="mb-3 flex justify-start">
            <div className="px-3 py-2.5" style={{ borderRadius: '14px 14px 14px 3px', background: 'rgba(255,255,255,0.08)' }}>
              {streamText
                ? <StreamingText text={streamText} className="text-[14px] leading-[1.5] text-white/90" />
                : <TypingDots color="#c9c9cf" />}
            </div>
          </div>
        )}
      </div>

      {composer && <div className="shrink-0 border-t border-white/10 bg-[#141416]">{composer}</div>}
    </div>
  );
}
