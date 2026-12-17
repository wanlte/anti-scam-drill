import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { cn } from './cn';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  size?: 'sm' | 'md';
  tone?: 'default' | 'danger';
  children: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

/** 图标键：label 必填并落到 aria-label；触控目标 ≥44×44（md）。server-component 友好。 */
export function IconButton({
  label,
  size = 'md',
  tone = 'default',
  className,
  children,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-[var(--radius)] border transition-[background-color,border-color,color] duration-[var(--dur-tap)] ease-out',
        size === 'md' ? 'h-11 w-11' : 'h-9 w-9',
        tone === 'danger'
          ? 'border-[var(--danger)]/60 text-[var(--danger)] hover:bg-[var(--danger-soft)]'
          : 'border-transparent text-[var(--moon-dim)] hover:border-[var(--night-line)] hover:bg-[var(--night-2)] hover:text-[var(--moon)]',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
