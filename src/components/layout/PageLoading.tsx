import { LoadingSpinner } from '@/components/ui';
import { cn } from '@/lib/cn';

export interface PageLoadingProps {
  label?: string;
  /** Fill the viewport. Use for standalone screens such as the login page. */
  fullScreen?: boolean;
  className?: string;
}

/** Loading state for lazy routes and guarded screens. */
export function PageLoading({ label = 'Loading page…', fullScreen = false, className }: PageLoadingProps) {
  return (
    <div
      className={cn(
        'flex w-full items-center justify-center',
        fullScreen ? 'min-h-screen bg-surface' : 'min-h-[50vh]',
        className,
      )}
    >
      <LoadingSpinner size="lg" label={label} />
    </div>
  );
}
