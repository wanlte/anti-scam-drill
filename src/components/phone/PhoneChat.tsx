'use client';

import type { ReactNode } from 'react';
import type { ChannelConfig, PhoneMessage } from '@/lib/phone/types';
import { PhoneFrame } from './PhoneFrame';
import { PhoneStyleSheet } from './PhoneStyle';
import { WeChatSkin } from './WeChatSkin';
import { SmsSkin } from './SmsSkin';
import { CallSkin, CallButton } from './CallSkin';
import { MarketplaceSkin } from './MarketplaceSkin';
import { FakeAppSkin } from './FakeAppSkin';

/**
 * 手机外壳的对外入口。
 *
 * 设计原则：ChatStream 只负责"剧本与状态"，不该知道微信气泡长什么样。
 * 所以这里用一个受控组件的接口把介质细节全部收进去——
 * 上层传 config + messages，这里决定画成微信、短信还是来电。
 * 将来新增介质（比如"伪基站短信列表""仿冒银行 App"）只要加一个 Skin，上层一行不用改。
 */

export interface PhoneChatProps {
  config: ChannelConfig;
  /** 消息列表。来电界面（incoming_call）不需要，所以可选 */
  messages?: PhoneMessage[];
  /** 用户正在输入中 */
  typing?: boolean;
  /** 逐字打字机当前已显示的文字，非空时替换三点气泡 */
  streamText?: string;
  /** 阶段提示（替换掉现在顶部的 StageTransitionNotice） */
  notice?: ReactNode;
  /** 底部输入区。短信/微信/群聊需要，来电界面不需要 */
  composer?: ReactNode;
  /** 通话界面专用：接听/挂断按钮 */
  callActions?: ReactNode;
  /** 通话时长，connected 状态下由上层计时后传入 */
  callDuration?: string;
  /** 外壳高度。桌面端建议固定一个高度让"手机"成形；移动端可传 100dvh */
  height?: number | string;
  className?: string;
}

export function PhoneChat({
  config,
  messages = [],
  typing = false,
  streamText = '',
  notice,
  composer,
  callActions,
  callDuration,
  height = 760,
  className = '',
}: PhoneChatProps) {
  // 来电与伪造 App 是深色界面，状态栏必须反白、底色跟随；其余是浅色底
  const isCall = config.kind === 'incoming_call';
  const isDark = isCall || config.kind === 'fake_app';

  /**
   * 状态栏底色逐介质对齐：微信 #ededed、短信白、二手平台黄、来电近黑。
   * 如果统一成黑色，微信顶栏上方会横一条黑带——这是最容易被一眼看穿的错误。
   */
  const statusBarBg =
    config.kind === 'wechat_dm' || config.kind === 'wechat_group'
      ? '#ededed'
      : config.kind === 'marketplace'
        ? '#ffc233'
        : isDark
          ? '#1b1b1f'
          : '#ffffff';

  const screenBg = isDark ? '#0d0d0f' : '#ffffff';

  const body = (() => {
    switch (config.kind) {
      case 'wechat_dm':
      case 'wechat_group':
        return (
          <WeChatSkin
            config={config}
            messages={messages}
            typing={typing}
            streamText={streamText}
            notice={notice}
            composer={composer}
          />
        );

      case 'sms':
        return (
          <SmsSkin config={config} messages={messages} typing={typing} streamText={streamText} notice={notice} composer={composer} />
        );

      case 'incoming_call':
        return (
          <CallSkin
            title={config.title}
            subtitle={config.subtitle}
            avatar={config.avatar}
            callState={config.callState ?? 'ringing'}
            duration={callDuration}
            notice={notice}
            callActions={
              callActions ?? (
                // 上层没给按钮时给一套"纯展示"的默认组合，避免演练页出现空白底栏
                <>
                  <CallButton label="拒绝" variant="decline" />
                  <CallButton label="接听" variant="accept" />
                </>
              )
            }
          />
        );

      case 'marketplace':
        return (
          <MarketplaceSkin config={config} messages={messages} typing={typing} streamText={streamText} notice={notice} composer={composer} />
        );

      case 'fake_app':
        return (
          <FakeAppSkin config={config} messages={messages} typing={typing} streamText={streamText} notice={notice} composer={composer} />
        );

      default:
        return null;
    }
  })();

  return (
    <div className={`wb-phone-stage ${className}`} style={{ height }}>
      <PhoneStyleSheet />
      <PhoneFrame
        tone={isDark ? 'dark' : 'light'}
        statusBarBg={statusBarBg}
        screenBg={screenBg}
        className="h-full"
      >
        {body}
      </PhoneFrame>
    </div>
  );
}

/** 页面级容器：桌面端把"手机"居中，移动端铺满。放进任何页面都不需要额外调布局 */
export function PhoneStage({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`flex w-full justify-center ${className}`}>
      <div className="w-full max-w-[390px] sm:py-2">{children}</div>
    </div>
  );
}
