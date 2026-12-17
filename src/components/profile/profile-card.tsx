import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/components/ui/cn';

export interface ProfileCardProps {
  avatar: string;
  name: string;
  /** 一行身份/角色，如「被骗者画像」「大二学生」 */
  role?: string;
  /** 等宽小字元信息，如年龄、语气、难度 */
  meta?: string;
  /** 一句话人设描述 */
  story?: string;
  /** 语气色彩 */
  tone?: string;
  /** 口头禅 */
  catchphrases?: readonly string[];
  /** 防守弱点 / 提醒点（受害者、学习者画像用） */
  watchouts?: readonly string[];
  /** 是否已被选中，仅视觉强调 */
  selected?: boolean;
  /** 底部操作槽；传入按钮或说明 */
  footer?: ReactNode;
  /** 紧凑模式用于列表内 */
  dense?: boolean;
  className?: string;
}

/**
 * 人物/角色画像卡（纯 props 展示，server-component 友好）。
 * 统一诈骗者 Persona、AI 普通人 CivilianPersona、学员 LearnerPersona 的视觉语法：
 * 头像 + 名字 + 身份 + 人设 + 语气/口头禅 + 提醒点。
 * 桌面与手机同构：单列、min-w-0、长文本自动换行，不依赖固定宽高。
 */
export function ProfileCard({
  avatar,
  name,
  role,
  meta,
  story,
  tone,
  catchphrases,
  watchouts,
  selected = false,
  footer,
  dense = false,
  className,
}: ProfileCardProps) {
  return (
    <article
      className={cn(
        'night-card flex min-w-0 flex-col gap-3',
        dense ? 'p-4' : 'p-4 sm:p-5',
        selected && 'border-[var(--gold)] bg-[var(--gold-soft)]',
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <span
          aria-hidden
          className={cn(
            'flex shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--night-line)] bg-[var(--night-2)] leading-none',
            dense ? 'h-10 w-10 text-xl' : 'h-12 w-12 text-2xl',
          )}
        >
          {avatar}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="min-w-0 break-words text-base font-semibold leading-snug text-[var(--moon)]">
              {name}
            </h3>
            {role && (
              <Badge tone={selected ? 'gold' : 'neutral'} dot>
                {role}
              </Badge>
            )}
          </div>
          {meta && (
            <p className="mt-1 break-words font-mono text-xs leading-relaxed text-[var(--moon-faint)]">
              {meta}
            </p>
          )}
        </div>
      </div>

      {story && (
        <p
          className={cn(
            'break-words text-pretty text-sm leading-relaxed text-[var(--moon-dim)]',
            dense && 'line-clamp-3',
          )}
        >
          {story}
        </p>
      )}

      {tone && (
        <p className="break-words text-sm leading-relaxed text-[var(--moon-dim)]">
          <span className="mr-1 font-mono text-xs text-[var(--moon-faint)]">语气</span>
          {tone}
        </p>
      )}

      {catchphrases && catchphrases.length > 0 && (
        <ul className="flex min-w-0 flex-wrap gap-1.5" aria-label="口头禅">
          {catchphrases.slice(0, dense ? 2 : 4).map(c => (
            <li
              key={c}
              className="max-w-full break-words rounded-[var(--radius)] border border-[var(--night-line)] bg-[var(--night-2)] px-2 py-1 text-xs leading-snug text-[var(--moon-dim)]"
            >
              「{c}」
            </li>
          ))}
        </ul>
      )}

      {watchouts && watchouts.length > 0 && (
        <div className="min-w-0">
          <p className="type-eyebrow">这类人最该警惕</p>
          <ul className="mt-1.5 flex flex-col gap-1 text-sm leading-relaxed text-[var(--moon-dim)]">
            {watchouts.slice(0, dense ? 2 : 3).map(w => (
              <li key={w} className="flex min-w-0 gap-2 break-words">
                <span aria-hidden className="mt-[0.55em] h-1 w-1 shrink-0 rounded-full bg-[var(--warning)]" />
                <span className="min-w-0">{w}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {footer && <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">{footer}</div>}
    </article>
  );
}
