'use client';

import type { ReactNode } from 'react';
import type { MessagePayload, PhoneMessage } from '@/lib/phone/types';
import {
  ChatAvatar,
  TypingDots,
  StreamingText,
  formatSeparator,
  shouldShowTime,
  useAutoScroll,
  type ChatSkinProps,
} from './shared';
import { FakeAsset } from './FakeAssets';

/**
 * 微信对话皮肤。
 *
 * 这里的每一个颜色和像素都在承担"可信度"：用户见过几万次微信聊天截图，
 * 任何一处不对（气泡圆角太大、用户气泡是蓝的、顶栏纯白）都会让他瞬间出戏，
 * 一旦出戏他就开始"答考题"而不是"被诈骗"，整个训练失效。
 */

/* ── 微信的四个死规定色值 ── */
const WX = {
  /** 顶栏：微信是浅灰不是白。纯白会立刻像"网页 header" */
  header: '#ededed',
  /** 消息区底：比顶栏更浅的灰，层次靠这点差异撑起来 */
  canvas: '#f5f5f5',
  /** 用户气泡：微信绿。蓝色一眼就暴露这是网页 */
  mine: '#95ec69',
  /** 对方气泡：纯白 */
  theirs: '#ffffff',
  /** 引用/次要文字 */
  sub: '#9a9a9a',
} as const;

/** 声波图标：三道弧线，微信语音条左侧那个东西 */
function VoiceWave({ color = '#1c1c1e' }: { color?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M3 6.5a3.5 3.5 0 000 3" stroke={color} strokeWidth="1.4" strokeLinecap="round" opacity="0.45" />
      <path d="M6 4.5a6 6 0 000 7" stroke={color} strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <path d="M9 2.6a8.6 8.6 0 000 10.8" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 消息内容渲染。抽出来是因为短信皮肤要复用同一套 payload 语义，
 * 只有气泡外壳的样式不同。
 */
export function MessageBody({
  payload,
  onDark = false,
}: {
  payload: MessagePayload;
  onDark?: boolean;
}) {
  switch (payload.kind) {
    case 'text':
      return (
        <span
          className="block whitespace-pre-wrap break-words text-[15px] leading-[1.42] text-[#1c1c1e]"
          style={{ wordBreak: 'break-word' }}
        >
          {payload.text}
        </span>
      );

    case 'voice':
      // 微信语音条宽度随秒数变长，这是真实行为；固定宽度会显得像假按钮
      return (
        <span className="flex items-center gap-2" style={{ minWidth: 38 + Math.min(payload.seconds, 40) * 1.6 }}>
          <VoiceWave />
          <span className="text-[14px] text-[#1c1c1e] tabular-nums">{payload.seconds}&quot;</span>
          {/* 未播放的小红点，微信的未读语音一定有 */}
          <span className="ml-auto h-[7px] w-[7px] rounded-full bg-[#fa5151]" />
        </span>
      );

    case 'image':
      return (
        <span className="block overflow-hidden rounded-[3px] bg-white">
          <span className="block w-[186px]">
            <FakeAsset asset={payload.asset} />
          </span>
          {payload.caption && (
            <span className="block px-2 py-1.5 text-[12px] text-[#8a8a8e]">{payload.caption}</span>
          )}
        </span>
      );

    case 'redpacket':
      // 红包：橙金渐变 + 上面的"恭喜发财，大吉大利"。这是骗局里最有效的钩子
      return (
        <span className="block w-[210px] overflow-hidden rounded-[3px]">
          <span
            className="flex items-center gap-2.5 px-3 py-3"
            style={{ background: 'linear-gradient(180deg,#f8a04a 0%,#f07d2c 100%)' }}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] bg-[#f6c56a]">
              <span className="text-[15px] text-[#a5480f]">¥</span>
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[14px] text-white">{payload.note || '恭喜发财，大吉大利'}</span>
              <span className="mt-0.5 block text-[11px] text-white/75">领取红包</span>
            </span>
          </span>
          <span className="flex items-center justify-between bg-white px-3 py-1.5">
            <span className="text-[11px] text-[#9a9a9a]">微信红包</span>
            <span className="text-[12px] font-medium text-[#1c1c1e] tabular-nums">¥{payload.amount.toFixed(2)}</span>
          </span>
        </span>
      );

    case 'transfer':
      // 转账卡：金额是主角，所以字号最大；"转账给你"是微信原文案
      return (
        <span className="block w-[210px] overflow-hidden rounded-[3px]">
          <span
            className="flex items-center gap-2.5 px-3 py-3"
            style={{ background: 'linear-gradient(180deg,#f8a04a 0%,#f07d2c 100%)' }}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/25">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
                <path d="M2 5.5h14M6 2l-3 3.5L6 9M12 16l3-3.5L12 9" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="min-w-0">
              <span className="block text-[19px] font-medium leading-tight text-white tabular-nums">
                ¥{payload.amount.toFixed(2)}
              </span>
              <span className="mt-0.5 block text-[11px] text-white/75">转账给你</span>
            </span>
          </span>
          <span className="flex items-center justify-between bg-white px-3 py-1.5">
            <span className="text-[11px] text-[#9a9a9a]">微信转账</span>
            <span className="text-[11px] text-[#9a9a9a]">{payload.note || '待收款'}</span>
          </span>
        </span>
      );

    case 'link':
      // 链接卡：白底 + 标题 + 灰色域名。域名一定要显眼地灰，
      // 真实钓鱼链接的破绽就藏在这行小字里，将来做"识别可疑域名"教学也靠它
      return (
        <span className="block w-[228px]">
          <span className="block text-[15px] leading-snug text-[#1c1c1e]">{payload.title}</span>
          <span className="mt-1.5 flex items-start gap-2">
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 block text-[12px] leading-snug text-[#8a8a8e]">{payload.desc}</span>
              <span className="mt-1 block truncate text-[10px] text-[#b0b0b6]">{payload.host}</span>
            </span>
            <span className="h-10 w-10 shrink-0 rounded-[2px] bg-[#eceef1]" />
          </span>
        </span>
      );

    case 'system':
    case 'recalled':
      return (
        <span className={`text-center text-[12px] ${onDark ? 'text-white/50' : 'text-[#999]'}`}>
          {payload.kind === 'recalled' ? payload.text || '对方撤回了一条消息' : payload.text}
        </span>
      );

    default:
      return null;
  }
}

/** 气泡外壳：白色左/绿色右 + 小三角 + 4px 圆角 */
function Bubble({
  mine,
  children,
  tail = true,
}: {
  mine: boolean;
  children: ReactNode;
  tail?: boolean;
}) {
  return (
    <div
      className="relative max-w-[236px] px-[10px] py-[9px] text-[15px] leading-[1.42]"
      style={{
        // 4px 而不是 12px：微信气泡是接近方角的，大圆角是 iMessage/网页聊天的特征
        borderRadius: 4,
        background: mine ? WX.mine : WX.theirs,
        // 微信对方气泡没有描边，靠底色差异区分；加边框会像工单卡片
      }}
    >
      {tail && (
        <span
          aria-hidden
          className="absolute top-[11px] h-0 w-0"
          style={
            mine
              ? { right: -5, borderTop: '5px solid transparent', borderBottom: '5px solid transparent', borderLeft: `5px solid ${WX.mine}` }
              : { left: -5, borderTop: '5px solid transparent', borderBottom: '5px solid transparent', borderRight: `5px solid ${WX.theirs}` }
          }
        />
      )}
      {children}
    </div>
  );
}

export function WeChatSkin({ config, messages, typing, streamText = '', notice, composer }: ChatSkinProps) {
  const isGroup = config.kind === 'wechat_group';
  // 空列表时用一个固定时间即可：服务端与客户端必须算出同一结果，绝不能在渲染里读 Date.now()
  const lastAt = messages.length ? messages[messages.length - 1].at : 0;
  // streamText 长度也进 signal：逐字吐字时每多一个字就滚到底，跟真人聊天视线一致
  const scroller = useAutoScroll(`${messages.length}:${typing ? 1 : 0}:${streamText.length}`);

  /** 群成员名 → 头像字。托儿也用真实名字，不能标"shill"，那等于给答案 */
  const memberOf = (msg: PhoneMessage) => {
    if (msg.from === 'me') return { name: '我', avatar: '我' };
    if (config.groupMembers?.length) {
      // 用消息 id 稳定映射到某个成员：保证同一条消息重渲染时名字不变
      let h = 0;
      for (let i = 0; i < msg.id.length; i += 1) h = (h * 17 + msg.id.charCodeAt(i)) % 100003;
      const m = config.groupMembers[h % config.groupMembers.length];
      return { name: m.name, avatar: m.avatar };
    }
    return { name: config.title, avatar: config.avatar ?? config.title };
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col" style={{ background: WX.canvas }}>
      {/* 顶栏 45px + 细分隔线，微信的高度就是这个值 */}
      <header
        className="relative z-10 flex h-[45px] shrink-0 items-center border-b border-black/[0.07] px-2"
        style={{ background: WX.header }}
      >
        <button
          type="button"
          className="flex h-9 w-8 items-center justify-start text-[#1c1c1e]"
          aria-label="返回"
          tabIndex={-1}
        >
          <svg width="11" height="18" viewBox="0 0 11 18" fill="none" aria-hidden>
            <path d="M9.5 1.5L2 9l7.5 7.5" stroke="#1c1c1e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div className="flex min-w-0 flex-1 flex-col items-center">
          <span className="max-w-[190px] truncate text-[16px] font-medium leading-tight text-[#1c1c1e]">
            {typing ? '对方正在输入…' : config.title}
          </span>
          {!typing && config.subtitle && (
            <span className="text-[10px] leading-tight text-[#9a9a9a]">{config.subtitle}</span>
          )}
        </div>

        <button type="button" className="flex h-9 w-8 items-center justify-end" aria-label="更多" tabIndex={-1}>
          <svg width="18" height="4" viewBox="0 0 18 4" fill="none" aria-hidden>
            {[0, 7, 14].map((x) => (
              <circle key={x} cx={x + 2} cy="2" r="1.9" fill="#1c1c1e" />
            ))}
          </svg>
        </button>
      </header>

      {notice && <div className="relative z-10 shrink-0 px-3 pt-2">{notice}</div>}

      {/* 消息流。overscroll-contain 防止在手机上滑到底把整页带走 */}
      <div ref={scroller} className="wb-phone-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-[12px] py-3">
        {messages.map((msg, i) => {
          const showTime = shouldShowTime(messages[i - 1], msg);
          const prev = messages[i - 1];
          const member = memberOf(msg);
          // 连续同一人：不重复头像、不重复昵称，微信就是这样省的
          const sameSender = prev && prev.from === msg.from && prev.from !== 'system' && !showTime;
          const isCentered = msg.payload.kind === 'system' || msg.payload.kind === 'recalled';

          return (
            <div key={msg.id}>
              {showTime && (
                <div className="py-2 text-center">
                  <span className="text-[12px]" style={{ color: '#999' }}>
                    {formatSeparator(msg.at, lastAt)}
                  </span>
                </div>
              )}

              {isCentered ? (
                <div className="py-1">
                  <MessageBody payload={msg.payload} />
                </div>
              ) : (
                <div className={`flex gap-[8px] ${msg.from === 'me' ? 'flex-row-reverse' : ''}`}>
                  {/* 头像：40x40 圆角 4px。圆形是 Telegram，不是微信 */}
                  <div className="w-10 shrink-0">
                    {!sameSender && <ChatAvatar label={member.avatar} size={40} radius={4} />}
                  </div>

                  <div className={`flex min-w-0 flex-col ${msg.from === 'me' ? 'items-end' : 'items-start'}`}>
                    {/* 群聊才显示昵称，单聊显示昵称就假了 */}
                    {isGroup && !sameSender && msg.from !== 'me' && (
                      <span className="mb-[3px] max-w-full truncate text-[11px] text-[#9a9a9a]">
                        {member.name}
                      </span>
                    )}
                    <Bubble mine={msg.from === 'me'} tail={!sameSender}>
                      <MessageBody payload={msg.payload} />
                    </Bubble>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {typing && (
          <div className="mt-3 flex gap-[8px]">
            <div className="w-10 shrink-0">
              <ChatAvatar label={config.avatar ?? config.title} size={40} radius={4} />
            </div>
            <div
              className="flex items-center px-[14px] py-[11px]"
              style={{ borderRadius: 4, background: WX.theirs }}
            >
              {streamText
                ? <StreamingText text={streamText} className="text-[15px] leading-[1.42] text-[#1c1c1e]" />
                : <TypingDots />}
            </div>
          </div>
        )}
      </div>

      {composer && (
        <div className="shrink-0 border-t border-black/[0.07]" style={{ background: WX.header }}>
          {composer}
        </div>
      )}
    </div>
  );
}
