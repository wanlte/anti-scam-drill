import { cn } from './cn';

// 轻量形变图标：同 SVG 内线条 transform（不做路径插值），180ms ease-out。
// 参考 lucian #044 plus↔minus / #412 hamburger↔close (MIT)。

export function PlusMinus({
  open,
  className,
  size = 16,
}: {
  open: boolean;
  className?: string;
  size?: number;
}) {
  return (
    <svg
      className={cn('plus-minus', className)}
      data-open={open}
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden
    >
      <path d="M8 2v12" />
      <path d="M2 8h12" />
    </svg>
  );
}

export function Chevron({
  open,
  className,
  size = 16,
}: {
  open: boolean;
  className?: string;
  size?: number;
}) {
  return (
    <svg
      className={cn('chevron', className)}
      data-open={open}
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

export function MenuClose({
  open,
  className,
  size = 20,
}: {
  open: boolean;
  className?: string;
  size?: number;
}) {
  return (
    <svg
      className={cn('menu-close', className)}
      data-open={open}
      viewBox="0 0 20 20"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden
    >
      <path d="M3 6h14" />
      <path d="M3 14h14" />
    </svg>
  );
}
