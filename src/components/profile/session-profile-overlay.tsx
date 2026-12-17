'use client';

import { ProfileCard, type ProfileCardProps } from '@/components/profile/profile-card';
import { ScenarioProfileCard, type ScenarioFact } from '@/components/profile/scenario-profile-card';
import { Button } from '@/components/ui/button';
import { Disclosure } from '@/components/ui/disclosure';
import { Notice } from '@/components/ui/notice';
import { Overlay } from '@/components/ui/overlay';

export type ProfileCardView = Pick<
  ProfileCardProps,
  'avatar' | 'name' | 'role' | 'meta' | 'story' | 'tone' | 'catchphrases' | 'watchouts'
>;

export interface ScenarioView {
  title: string;
  badge?: string;
  summary?: string;
  facts?: readonly ScenarioFact[];
  opening?: string;
  danger?: boolean;
}

export interface SessionProfileOverlayProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  /** 盲抽模式隐藏对方与场景信息 */
  blind?: boolean;
  subject?: ProfileCardView | null;
  learner?: ProfileCardView | null;
  scenario?: ScenarioView | null;
}

/** 对话中的画像抽屉：人物 + 你的身份 + 场景画像，桌面侧栏 / 手机全屏。 */
export function SessionProfileOverlay({
  open,
  onClose,
  title = '本局画像',
  blind = false,
  subject,
  learner,
  scenario,
}: SessionProfileOverlayProps) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <Button variant="outline" size="sm" onClick={onClose}>
          关闭
        </Button>
      }
    >
      <div className="flex min-w-0 flex-col gap-4">
        {blind ? (
          <Notice tone="info" title="盲抽模式">
            对方的身份与场景会在演练结束后揭晓。
          </Notice>
        ) : (
          subject && <ProfileCard {...subject} />
        )}
        {learner && <ProfileCard {...learner} />}
        {!blind && scenario && (
          <ScenarioProfileCard
            eyebrow="场景画像"
            title={scenario.title}
            badge={scenario.badge}
            summary={scenario.summary}
            facts={scenario.facts}
            danger={scenario.danger}
            footer={
              scenario.opening ? (
                <Disclosure
                  items={[
                    {
                      id: 'session-opening',
                      title: '看开场白',
                      content: <span className="break-words">{scenario.opening}</span>,
                    },
                  ]}
                />
              ) : undefined
            }
          />
        )}
        {!blind && !scenario && !subject && !learner && (
          <Notice tone="info">本局没有可展示的画像。</Notice>
        )}
      </div>
    </Overlay>
  );
}
