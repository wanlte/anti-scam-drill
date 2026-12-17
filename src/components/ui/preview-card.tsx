'use client';

// 改写自 lucian #049 分层编辑卡 + #441 (MIT) + NightCard：
// 保留静态三层表面，仅叠加悬停预览态（摘要层绝对定位不占高度，防布局抖动）。
// 触屏点按展开；键盘 focus-within 等价；Esc 收起；摘要层 pointer-events:none。

import { useState, type ReactNode } from 'react';
import { cn } from './cn';

export interface PreviewCardProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  summary?: ReactNode;
  meta?: ReactNode;
  children?: ReactNode;
  className?: string;
  onOpen?: () => void;
}

export function PreviewCard({
  eyebrow,
  title,
  summary,
  meta,
  children,
  className,
  onOpen,
}: PreviewCardProps) {
  const [open, setOpen] = useState(false);

  return (
    <article
      className={cn('preview-card night-card relative overflow-hidden p-4', className)}
      tabIndex={0}
      data-open={open}
      onClick={(e) => {
        const target = e.target as HTMLElement;
        if (target.closest('a,button,input,select,textarea')) return;
        setOpen((v) => !v);
        onOpen?.();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false);
      }}
    >
      {eyebrow && <p className="type-eyebrow mb-2">{eyebrow}</p>}
      <h3 className="font-serif text-base leading-snug font-semibold text-[var(--moon)]">{title}</h3>
      {children}
      {meta && <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--moon-dim)]">{meta}</div>}
      {summary && <div className="preview-summary">{summary}</div>}
    </article>
  );
}
