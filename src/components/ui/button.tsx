import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from './cn';

export type ButtonVariant = 'primary' | 'outline' | 'text' | 'stamp';
export type ButtonSize = 'sm' | 'md' | 'lg';
export type ButtonTone = 'default' | 'danger';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  tone?: ButtonTone;
  loading?: boolean;
  square?: boolean;
  icon?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

const SIZE: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-6 text-base',
};

const SQUARE: Record<ButtonSize, string> = {
  sm: 'h-9 w-9 p-0',
  md: 'h-11 w-11 p-0',
  lg: 'h-12 w-12 p-0',
};

const VARIANT: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--gold)] text-[var(--night-0)] hover:brightness-110 active:translate-y-px disabled:bg-[var(--night-2)] disabled:text-[var(--moon-faint)]',
  outline:
    'border border-[var(--moon-faint)] bg-transparent text-[var(--moon)] hover:border-[var(--moon-dim)] hover:bg-[var(--night-1)] active:translate-y-px disabled:border-[var(--night-line)] disabled:text-[var(--moon-faint)]',
  text: 'bg-transparent px-2 text-[var(--moon-dim)] underline-offset-4 hover:text-[var(--moon)] hover:underline disabled:text-[var(--moon-faint)]',
  stamp:
    'border border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--gold)] tracking-[0.08em] hover:brightness-110 active:translate-y-px disabled:border-[var(--night-line)] disabled:bg-transparent disabled:text-[var(--moon-faint)]',
};

const DANGER: Record<ButtonVariant, string> = {
  primary: 'bg-[var(--danger)] text-[var(--night-0)] hover:brightness-110',
  outline:
    'border border-[var(--danger)] bg-transparent text-[var(--danger)] hover:bg-[var(--danger-soft)]',
  text: 'text-[var(--danger)] hover:text-[var(--danger)]',
  stamp: 'border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]',
};

export function buttonClass({
  variant = 'primary',
  size = 'md',
  tone = 'default',
  square = false,
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  tone?: ButtonTone;
  square?: boolean;
  className?: string;
} = {}): string {
  const base =
    'relative inline-flex select-none items-center justify-center gap-2 rounded-[var(--radius)] font-medium leading-none whitespace-nowrap transition-[background-color,border-color,color,transform] duration-[var(--dur-tap)] ease-out focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-80';
  return cn(
    base,
    square ? SQUARE[size] : SIZE[size],
    tone === 'danger' ? DANGER[variant] : VARIANT[variant],
    className,
  );
}

/** 纯 props 展示组件，server-component 友好。 */
export function Button({
  variant = 'primary',
  size = 'md',
  tone = 'default',
  loading = false,
  square = false,
  icon,
  className,
  children,
  disabled,
  type = 'button',
  ref,
  ...rest
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass({ variant, size, tone, square, className })}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      ) : (
        icon
      )}
      {children}
    </button>
  );
}
