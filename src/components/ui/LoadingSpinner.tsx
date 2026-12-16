import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  className?: string;
}

const sizeClasses = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-8 w-8' } as const;

export function LoadingSpinner({ size = 'md', label = 'Loading…', className }: LoadingSpinnerProps) {
  return (
    <span role="status" className={cn('inline-flex items-center gap-2 text-ink-muted', className)}>
      <Loader2 className={cn('animate-spin text-brand-600', sizeClasses[size])} aria-hidden="true" />
      <span className={size === 'sm' ? 'sr-only' : 'text-sm'}>{label}</span>
    </span>
  );
}
