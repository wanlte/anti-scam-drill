'use client';

import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';
import { cn } from './cn';

// 移植自 lucian #434 Input states + #025 floating label (MIT)。
// 玄弈化：边框 --moon-faint、error --danger、圆角 6px、抖动 140ms（2px×2）。

export interface FieldProps {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: ReactNode;
  mono?: boolean;
  size?: 'md' | 'sm';
  multiline?: boolean;
  className?: string;
  value?: string;
  onChange?: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  name?: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
  inputProps?: Partial<InputHTMLAttributes<HTMLInputElement>>;
  textareaProps?: Partial<TextareaHTMLAttributes<HTMLTextAreaElement>>;
}

export function Field({
  id,
  label,
  hint,
  error,
  mono,
  size = 'md',
  multiline = false,
  className,
  value,
  onChange,
  onBlur,
  placeholder,
  name,
  type = 'text',
  autoComplete,
  required,
  disabled,
  inputProps,
  textareaProps,
}: FieldProps) {
  const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null]
    .filter(Boolean)
    .join(' ');
  const controlClass = cn(
    'w-full rounded-[var(--radius)] border bg-[var(--night-0)] px-3 text-[var(--moon)] placeholder:text-[var(--moon-faint)] transition-[border-color] duration-[var(--dur-tap)] ease-out focus-visible:outline-2 focus-visible:outline-offset-2',
    size === 'md' ? 'h-11 text-base' : 'h-9 text-sm',
    mono && 'font-mono text-sm',
    error
      ? 'border-[var(--danger)]'
      : 'border-[var(--moon-faint)] hover:border-[var(--moon-dim)] focus:border-[var(--moon-dim)]',
    disabled && 'cursor-not-allowed opacity-60',
    multiline && 'h-auto min-h-24 py-2',
  );

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className="text-sm font-medium text-[var(--moon)]">
        {label}
        {required && <span className="ml-1 text-[var(--danger)]">*</span>}
      </label>
      {multiline ? (
        <textarea
          id={id}
          name={name}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={controlClass}
          {...textareaProps}
        />
      ) : (
        <input
          id={id}
          name={name}
          type={type}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={controlClass}
          {...inputProps}
        />
      )}
      {hint && (
        <p id={`${id}-hint`} className="text-xs leading-relaxed text-[var(--moon-dim)]">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="field-shake text-xs leading-relaxed text-[var(--danger)]"
        >
          {error}
        </p>
      )}
    </div>
  );
}
