import { Skeleton } from '@/components/ui';
import { StatCardSkeleton } from './StatCard';

function PanelSkeleton() {
  return (
    <div className="rounded-lg border border-border bg-surface-raised shadow-soft">
      <div className="flex items-center gap-2.5 border-b border-border px-4 py-3.5">
        <Skeleton className="h-7 w-7 rounded-md" />
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-3 w-44" />
        </div>
      </div>
      <div className="divide-y divide-border">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="flex items-start justify-between gap-3 px-4 py-3">
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-48 max-w-full" />
              <Skeleton className="h-3 w-64 max-w-full" />
            </div>
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Loading state for the dashboard overview. */
export function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-1 gap-4 min-[380px]:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((card) => (
          <StatCardSkeleton key={card} />
        ))}
      </div>
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
        {[0, 1, 2, 3].map((panel) => (
          <PanelSkeleton key={panel} />
        ))}
      </div>
    </div>
  );
}
