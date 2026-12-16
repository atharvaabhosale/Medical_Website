import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, History, PackageOpen, Pencil } from 'lucide-react';
import { StockStatusBadge, StatusBadge } from '@/components/ui';
import type {
  DashboardExpiringBatch,
  DashboardLowStockProduct,
  DashboardRecentAdjustment,
  DashboardRecentProduct,
} from '@/lib/services/dashboard';
import type { AdjustmentType } from '@/types/database';
import { daysFromToday, formatDateOnly, formatDateTime, formatNumber } from '@/lib/format';

interface PanelProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  to?: string;
  linkLabel?: string;
  children: ReactNode;
}

function Panel({ title, description, icon, to, linkLabel, children }: PanelProps) {
  return (
    <section className="flex flex-col rounded-lg border border-border bg-surface-raised shadow-soft">
      <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3.5">
        <div className="flex min-w-0 items-start gap-2.5">
          {icon && (
            <span
              aria-hidden="true"
              className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand-700 [&>svg]:h-4 [&>svg]:w-4"
            >
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-ink">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-ink-muted">{description}</p>}
          </div>
        </div>
        {to && linkLabel && (
          <Link
            to={to}
            className="inline-flex shrink-0 items-center gap-1 rounded-sm text-xs font-medium text-brand-700 transition-colors hover:text-brand-800"
          >
            {linkLabel}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </header>
      <div className="flex-1">{children}</div>
    </section>
  );
}

function PanelEmpty({ children }: { children: ReactNode }) {
  return <p className="px-4 py-8 text-center text-sm text-ink-muted">{children}</p>;
}

/* ---------- Low-stock products ---------- */

export function LowStockPanel({ items }: { items: DashboardLowStockProduct[] }) {
  return (
    <Panel
      title="Low-stock products"
      description="Products marked as low stock."
      icon={<PackageOpen />}
      to="/admin/products"
      linkLabel="Products"
    >
      {items.length === 0 ? (
        <PanelEmpty>No products are low on stock.</PanelEmpty>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{item.name}</p>
                <p className="mt-0.5 truncate text-xs text-ink-muted">
                  {item.brand}
                  {item.sku ? ` · ${item.sku}` : ''}
                  {item.categoryName ? ` · ${item.categoryName}` : ''}
                </p>
              </div>
              <StockStatusBadge status={item.stockStatus} className="mt-0.5 shrink-0" />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/* ---------- Upcoming expiries ---------- */

function expiryLabel(daysLeft: number | null): string {
  if (daysLeft === null) return 'Date unknown';
  if (daysLeft < 0) return 'Expired';
  if (daysLeft === 0) return 'Expires today';
  if (daysLeft === 1) return 'In 1 day';
  return `In ${daysLeft} days`;
}

export function UpcomingExpiriesPanel({ items }: { items: DashboardExpiringBatch[] }) {
  return (
    <Panel
      title="Upcoming expiries"
      description="Batches that expire soon with stock on hand."
      icon={<CalendarClock />}
      to="/admin/expiry"
      linkLabel="Expiry"
    >
      {items.length === 0 ? (
        <PanelEmpty>No batches are close to expiry.</PanelEmpty>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((batch) => {
            const daysLeft = daysFromToday(batch.expiryDate);
            return (
              <li key={batch.id} className="flex items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {batch.productName ?? 'Unknown product'}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-ink-muted">
                    Batch {batch.batchNumber} · {formatNumber(batch.quantityAvailable)} units
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <StatusBadge tone={daysLeft !== null && daysLeft <= 30 ? 'danger' : 'warning'}>
                    {expiryLabel(daysLeft)}
                  </StatusBadge>
                  <p className="mt-1 text-xs text-ink-muted">{formatDateOnly(batch.expiryDate)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

/* ---------- Recently modified products ---------- */

export function RecentlyModifiedPanel({ items }: { items: DashboardRecentProduct[] }) {
  return (
    <Panel
      title="Recently modified products"
      description="Last product records that changed."
      icon={<Pencil />}
      to="/admin/products"
      linkLabel="Products"
    >
      {items.length === 0 ? (
        <PanelEmpty>No product changes yet.</PanelEmpty>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((product) => (
            <li key={product.id} className="flex items-start justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{product.name}</p>
                <p className="mt-0.5 truncate text-xs text-ink-muted">
                  {product.sku ? `${product.sku} · ` : ''}
                  Updated {formatDateTime(product.updatedAt)}
                </p>
              </div>
              <StockStatusBadge status={product.stockStatus} className="mt-0.5 shrink-0" />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/* ---------- Recent stock adjustments ---------- */

const ADJUSTMENT_LABELS: Record<AdjustmentType, string> = {
  opening: 'Opening',
  purchase: 'Purchase',
  return: 'Return',
  correction: 'Correction',
  damage: 'Damage',
  expired: 'Expired',
  write_off: 'Write-off',
  other: 'Other',
};

export function RecentAdjustmentsPanel({ items }: { items: DashboardRecentAdjustment[] }) {
  return (
    <Panel
      title="Recent stock adjustments"
      description="Latest changes to stock quantities."
      icon={<History />}
      to="/admin/inventory"
      linkLabel="Inventory"
    >
      {items.length === 0 ? (
        <PanelEmpty>No stock adjustments yet.</PanelEmpty>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => {
            const added = item.quantityChange > 0;
            const removed = item.quantityChange < 0;
            return (
              <li key={item.id} className="flex items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {item.productName ?? 'Unknown product'}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-ink-muted">
                    {ADJUSTMENT_LABELS[item.adjustmentType]}
                    {item.batchNumber ? ` · ${item.batchNumber}` : ''} ·{' '}
                    {formatDateTime(item.createdAt)}
                  </p>
                  {item.reason && (
                    <p className="mt-0.5 truncate text-xs text-ink-soft" title={item.reason}>
                      {item.reason}
                    </p>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <p
                    className={
                      added
                        ? 'text-sm font-semibold text-success-700'
                        : removed
                          ? 'text-sm font-semibold text-danger-600'
                          : 'text-sm font-semibold text-ink-soft'
                    }
                  >
                    {item.quantityChange > 0 ? '+' : ''}
                    {formatNumber(item.quantityChange)}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Now {formatNumber(item.quantityAfter)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
