import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type BadgeTone = 'brand' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export interface StatusBadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  icon?: ReactNode;
  dot?: boolean;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  brand: 'bg-brand-50 text-brand-800 ring-brand-200',
  success: 'bg-success-50 text-success-700 ring-success-500/20',
  warning: 'bg-warning-50 text-warning-700 ring-warning-500/20',
  danger: 'bg-danger-50 text-danger-700 ring-danger-500/20',
  info: 'bg-info-50 text-info-700 ring-info-500/20',
  neutral: 'bg-surface-muted text-ink-soft ring-border-strong',
};

const dotClasses: Record<BadgeTone, string> = {
  brand: 'bg-brand-500',
  success: 'bg-success-500',
  warning: 'bg-warning-500',
  danger: 'bg-danger-500',
  info: 'bg-info-500',
  neutral: 'bg-ink-muted',
};

export function StatusBadge({ tone = 'neutral', children, icon, dot = false, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        toneClasses[tone],
        className,
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', dotClasses[tone])} aria-hidden="true" />}
      {icon && <span className="inline-flex" aria-hidden="true">{icon}</span>}
      {children}
    </span>
  );
}

/** Common pharmacy stock labels mapped to sensible tones. */
export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock' | 'discontinued';

const stockMap: Record<StockStatus, { label: string; tone: BadgeTone }> = {
  in_stock: { label: 'In stock', tone: 'success' },
  low_stock: { label: 'Low stock', tone: 'warning' },
  out_of_stock: { label: 'Out of stock', tone: 'danger' },
  discontinued: { label: 'Discontinued', tone: 'neutral' },
};

export function StockStatusBadge({ status, className }: { status: StockStatus; className?: string }) {
  const { label, tone } = stockMap[status];
  return (
    <StatusBadge tone={tone} dot className={className}>
      {label}
    </StatusBadge>
  );
}
