import { cn } from '@/lib/cn';

export interface SkeletonProps {
  className?: string;
  /** Set to false on decorative siblings so screen readers hear one message. */
  'aria-hidden'?: boolean;
  label?: string;
}

export function Skeleton({ className, label = 'Loading content', ...rest }: SkeletonProps) {
  return (
    <div
      role="status"
      aria-label={label}
      aria-busy="true"
      className={cn('animate-pulse rounded-md bg-surface-muted', className)}
      {...rest}
    />
  );
}
