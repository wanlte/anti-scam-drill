'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from './cn';
import { IconButton } from './icon-button';

// 移植自 lucian #273 Detail side panel + #436 confirm dialog (MIT)：
// 遮罩、焦点陷阱、Escape 关闭、滚动锁、焦点归还。z-40，--night-2 面。

export interface OverlayProps {
  open: boolean;
  onClose: () => void;
  side?: 'right' | 'center';
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function Overlay({
  open,
  onClose,
  side = 'right',
  title,
  children,
  footer,
  className,
}: OverlayProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    restoreRef.current = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const focusables = panel?.querySelectorAll<HTMLElement>(
      'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])',
    );
    focusables?.[0]?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !panel) return;
      const list = panel.querySelectorAll<HTMLElement>(
        'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])',
      );
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      restoreRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-40" role="presentation">
      <div
        className="overlay-backdrop absolute inset-0 bg-[var(--night-0)]/70"
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          'overlay-panel absolute flex flex-col border border-[var(--night-line)] bg-[var(--night-2)]',
          side === 'right'
            ? 'top-0 right-0 h-full w-full max-w-md'
            : 'top-1/2 left-1/2 max-h-[85vh] w-[min(92vw,32rem)] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius)]',
          className,
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--night-line)] px-4 py-3">
          <h2 id={titleId} className="type-h2 min-w-0 flex-1 text-[var(--moon)]">
            {title}
          </h2>
          <IconButton label="关闭" onClick={onClose} size="sm">
            <X className="h-4 w-4" aria-hidden />
          </IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">{children}</div>
        {footer && (
          <div className="flex justify-end gap-3 border-t border-[var(--night-line)] px-4 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
