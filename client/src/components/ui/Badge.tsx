import type { ReactNode } from 'react';

export type BadgeVariant = 'neutral' | 'blue' | 'success' | 'warning' | 'danger';

const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  neutral: 'bg-canvas text-ink-secondary border-border',
  blue: 'bg-accent-soft text-accent border-accent/20',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200'
};

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

export function Badge({ children, variant = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium ${BADGE_VARIANTS[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
