import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';

export type StatCardTone = 'neutral' | 'brand' | 'warning' | 'danger';

export interface StatCardProps {
  label: string;
  value: number;
  icon: ReactNode;
  tone?: StatCardTone;
  hint?: string;
  className?: string;
}

const toneClasses: Record<StatCardTone, string> = {
  neutral: 'bg-surface-muted text-ink-soft',
  brand: 'bg-brand-50 text-brand-700',
  warning: 'bg-warning-50 text-warning-700',
  danger: 'bg-danger-50 text-danger-600',
};

/** One statistic card on the admin dashboard. Pure display: pass real data later. */
export function StatCard({ label, value, icon, tone = 'neutral', hint, className }: StatCardProps) {
  return (
    <article
      className={cn(
        'flex items-start justify-between gap-3 rounded-lg border border-border bg-surface-raised p-4 shadow-soft',
        className,
      )}
    >
      <div className="min-w-0">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{label}</h3>
        <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{formatNumber(value)}</p>
        {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
      </div>
      <span
        aria-hidden="true"
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg [&>svg]:h-[18px] [&>svg]:w-[18px]',
          toneClasses[tone],
        )}
      >
        {icon}
      </span>
    </article>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-border bg-surface-raised p-4 shadow-soft">
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-7 w-14" />
      </div>
      <Skeleton className="h-9 w-9 rounded-lg" />
    </div>
  );
}
