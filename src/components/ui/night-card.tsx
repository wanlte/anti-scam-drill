import type { ElementType, ReactNode } from 'react';
import { cn } from './cn';

export interface NightCardProps {
  as?: ElementType;
  inset?: boolean;
  pad?: 16 | 24;
  accentRule?: boolean;
  eyebrow?: string;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** 玄弈三层表面卡：--night-1 底 + --night-line 1px + 顶缘微光，禁投影，6px 圆角。 */
export function NightCard({
  as: Tag = 'section',
  inset = false,
  pad = 24,
  accentRule = false,
  eyebrow,
  title,
  children,
  className,
}: NightCardProps) {
  return (
    <Tag
      className={cn(
        'night-card relative',
        inset && 'night-sunk',
        pad === 16 ? 'p-4' : 'p-6',
        accentRule && 'border-l-4 border-l-[var(--danger)]',
        className,
      )}
    >
      {eyebrow && <p className="type-eyebrow mb-2">{eyebrow}</p>}
      {title && <h2 className="type-h2 text-[var(--moon)]">{title}</h2>}
      {children}
    </Tag>
  );
}
