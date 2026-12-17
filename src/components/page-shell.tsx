import type { ReactNode } from 'react';
import { cn } from '@/components/ui/cn';

export interface PageShellProps {
  children: ReactNode;
  className?: string;
}

/** 统一阅读宽度：与页头、页脚保持 max-w-5xl + px-5，避免页面内容贴边。 */
export function PageShell({ children, className }: PageShellProps) {
  return (
    <div className={cn('mx-auto w-full max-w-5xl min-w-0 px-5 py-6 md:py-8', className)}>
      {children}
    </div>
  );
}

/** 仅保留语义化 main 包裹的最小壳，供不需要宽度约束的子场景复用。 */
export function PageSection({ children, className }: PageShellProps) {
  return <section className={cn('min-w-0', className)}>{children}</section>;
}
