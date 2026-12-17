'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { cn } from './cn';

// 移植自 lucian #435 Toast notifications (MIT)：同时最多 1 条、4s 自动退、
// hover/focus 暂停、aria-live polite、移动端避开底部操作区。

type ToastTone = 'info' | 'safe' | 'danger';

interface ToastState {
  message: string;
  tone: ToastTone;
  key: number;
}

const ToastContext = createContext<((message: string, tone?: ToastTone) => void) | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const remaining = useRef(4000);
  const startedAt = useRef(0);

  const dismiss = useCallback(() => {
    window.clearTimeout(timer.current);
    setToast(null);
  }, []);

  const show = useCallback((message: string, tone: ToastTone = 'info') => {
    window.clearTimeout(timer.current);
    remaining.current = 4000;
    setToast({ message, tone, key: Date.now() });
  }, []);

  const schedule = useCallback(() => {
    startedAt.current = Date.now();
    timer.current = window.setTimeout(() => setToast(null), remaining.current);
  }, []);

  const pause = useCallback(() => {
    if (!timer.current) return;
    window.clearTimeout(timer.current);
    timer.current = undefined;
    remaining.current = Math.max(500, remaining.current - (Date.now() - startedAt.current));
  }, []);

  useEffect(() => {
    if (!toast) return;
    schedule();
    return () => window.clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast?.key]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center px-4 md:bottom-8"
      >
        {toast && (
          <div
            key={toast.key}
            onMouseEnter={pause}
            onMouseLeave={schedule}
            onFocus={pause}
            onBlur={schedule}
            className={cn(
              'toast-in pointer-events-auto flex items-center gap-2 rounded-[var(--radius)] border px-4 py-2 text-sm',
              toast.tone === 'danger'
                ? 'border-[var(--danger)]/60 bg-[var(--night-2)] text-[var(--danger)]'
                : toast.tone === 'safe'
                  ? 'border-[var(--safe)]/60 bg-[var(--night-2)] text-[var(--moon)]'
                  : 'border-[var(--night-line)] bg-[var(--night-2)] text-[var(--moon)]',
            )}
          >
            {toast.tone === 'danger' ? (
              <Info className="h-4 w-4 shrink-0" aria-hidden />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--safe)]" aria-hidden />
            )}
            <span>{toast.message}</span>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast 必须在 ToastProvider 内使用');
  return ctx;
}
