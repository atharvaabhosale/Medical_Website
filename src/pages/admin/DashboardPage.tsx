import {
  Boxes,
  CalendarClock,
  CalendarX,
  Layers,
  Package,
  PackageCheck,
  PackageX,
  RefreshCw,
  TriangleAlert,
  Info,
} from 'lucide-react';
import { StatCard } from '@/components/admin/dashboard/StatCard';
import { DashboardSkeleton } from '@/components/admin/dashboard/DashboardSkeleton';
import {
  LowStockPanel,
  RecentAdjustmentsPanel,
  RecentlyModifiedPanel,
  UpcomingExpiriesPanel,
} from '@/components/admin/dashboard/DashboardPanels';
import { Button, ErrorState, PageHeader } from '@/components/ui';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import {
  NEAR_EXPIRY_DAYS,
  loadDashboardData,
  type DashboardOverview,
} from '@/lib/services/dashboard';

export default function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { state, reload } = useAsyncData(loadDashboardData, []);

  const refreshButton =
    state.status === 'success' ? (
      <Button
        variant="outline"
        size="sm"
        className="h-9"
        leftIcon={<RefreshCw className="h-4 w-4" />}
        onClick={reload}
      >
        Refresh
      </Button>
    ) : undefined;

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="Overview of stock health, low-stock items and expiring batches."
        actions={refreshButton}
      />

      {state.status === 'loading' && <DashboardSkeleton />}

      {state.status === 'error' && (
        <ErrorState
          title="Could not load the dashboard"
          description={state.error.message}
          onRetry={reload}
        />
      )}

      {state.status === 'success' && (
        <DashboardOverviewView
          overview={state.data.overview}
          isSampleData={state.data.isSampleData}
        />
      )}
    </>
  );
}

function DashboardOverviewView({
  overview,
  isSampleData,
}: {
  overview: DashboardOverview;
  isSampleData: boolean;
}) {
  const { summary } = overview;

  return (
    <div className="space-y-6">
      {isSampleData && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-info-500/20 bg-info-50 px-4 py-3 text-sm text-info-700"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <span className="font-semibold">Sample data.</span> The new database tables are not
            applied yet. This page shows development fixtures until the SQL files in{' '}
            <code className="rounded bg-white/60 px-1 py-0.5 text-xs">supabase/migrations/</code>{' '}
            are applied.
          </p>
        </div>
      )}

      {/* Statistic cards */}
      <div className="grid grid-cols-1 gap-4 min-[380px]:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total products"
          value={summary.totalProducts}
          icon={<Package />}
          tone="neutral"
        />
        <StatCard
          label="Active products"
          value={summary.activeProducts}
          icon={<PackageCheck />}
          tone="brand"
          hint="Not archived"
        />
        <StatCard label="Categories" value={summary.categories} icon={<Layers />} tone="brand" />
        <StatCard
          label="Available stock units"
          value={summary.availableStockUnits}
          icon={<Boxes />}
          tone="brand"
          hint="All active batches"
        />
        <StatCard
          label="Low-stock products"
          value={summary.lowStockProducts}
          icon={<TriangleAlert />}
          tone="warning"
        />
        <StatCard
          label="Out-of-stock products"
          value={summary.outOfStockProducts}
          icon={<PackageX />}
          tone="danger"
        />
        <StatCard
          label="Near-expiry batches"
          value={summary.nearExpiryBatches}
          icon={<CalendarClock />}
          tone="warning"
          hint={`Expires within ${NEAR_EXPIRY_DAYS} days`}
        />
        <StatCard
          label="Expired batches"
          value={summary.expiredBatches}
          icon={<CalendarX />}
          tone="danger"
          hint="With stock on hand"
        />
      </div>

      {/* Lists */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
        <LowStockPanel items={overview.lowStockProducts} />
        <UpcomingExpiriesPanel items={overview.upcomingExpiries} />
        <RecentlyModifiedPanel items={overview.recentlyModifiedProducts} />
        <RecentAdjustmentsPanel items={overview.recentAdjustments} />
      </div>
    </div>
  );
}
