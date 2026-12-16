/**
 * Admin dashboard service.
 *
 * Builds the overview numbers and short lists for the dashboard in one call.
 * Requires an active row in `public.admin_users`. Row Level Security enforces
 * the same rule in the database.
 *
 * The live database does not have the new schema until the SQL files in
 * `supabase/migrations/` are applied. Until then, development builds show the
 * isolated sample data from `src/lib/fixtures/dashboardFixtures.ts` when the
 * schema is missing.
 */
import { fail, ok, toApiError, type ApiResult } from '@/lib/api';
import { createDashboardFixtures } from '@/lib/fixtures/dashboardFixtures';
import { getSupabaseClient } from '@/lib/supabase';
import type { AdjustmentType, StockStatusValue } from '@/types/database';
import { requireAdmin } from './guard';

/** A batch that expires within this many days counts as "near expiry". */
export const NEAR_EXPIRY_DAYS = 90;

/** Number of rows shown in each dashboard list. */
export const DASHBOARD_LIST_LIMIT = 5;

export interface DashboardSummary {
  totalProducts: number;
  /** Products that are not archived. */
  activeProducts: number;
  categories: number;
  /** Sum of available units in all non-archived batches. */
  availableStockUnits: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  nearExpiryBatches: number;
  expiredBatches: number;
}

export interface DashboardLowStockProduct {
  id: string;
  name: string;
  sku: string | null;
  brand: string;
  stockStatus: StockStatusValue;
  categoryName: string | null;
}

export interface DashboardExpiringBatch {
  id: string;
  productId: string;
  productName: string | null;
  batchNumber: string;
  /** Date string in `YYYY-MM-DD` form. */
  expiryDate: string;
  quantityAvailable: number;
}

export interface DashboardRecentProduct {
  id: string;
  slug: string;
  name: string;
  sku: string | null;
  stockStatus: StockStatusValue;
  updatedAt: string;
}

export interface DashboardRecentAdjustment {
  id: string;
  productName: string | null;
  batchNumber: string | null;
  adjustmentType: AdjustmentType;
  quantityChange: number;
  quantityAfter: number;
  reason: string;
  createdAt: string;
}

export interface DashboardOverview {
  summary: DashboardSummary;
  lowStockProducts: DashboardLowStockProduct[];
  upcomingExpiries: DashboardExpiringBatch[];
  recentlyModifiedProducts: DashboardRecentProduct[];
  recentAdjustments: DashboardRecentAdjustment[];
}

export interface DashboardData {
  overview: DashboardOverview;
  /** True when the data comes from development fixtures, not the database. */
  isSampleData: boolean;
}

const STOCK_STATUSES: StockStatusValue[] = ['in_stock', 'low_stock', 'out_of_stock', 'discontinued'];
const ADJUSTMENT_TYPES: AdjustmentType[] = [
  'opening',
  'purchase',
  'return',
  'correction',
  'damage',
  'expired',
  'write_off',
  'other',
];

type Joined<T> = T | T[] | null | undefined;

interface LowStockRow {
  id: string;
  name: string;
  sku: string | null;
  brand: string;
  stock_status: string;
  category: Joined<{ name: string | null }>;
}

interface BatchRow {
  id: string;
  product_id: string;
  batch_number: string;
  expiry_date: string;
  quantity_available: number;
  product: Joined<{ name: string | null }>;
}

interface RecentProductRow {
  id: string;
  slug: string;
  name: string;
  sku: string | null;
  stock_status: string;
  updated_at: string;
}

interface AdjustmentRow {
  id: string;
  adjustment_type: string;
  quantity_change: number;
  quantity_after: number;
  reason: string;
  created_at: string;
  product: Joined<{ name: string | null }>;
  batch: Joined<{ batch_number: string }>;
}

function one<T>(value: Joined<T>): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function toStockStatus(value: string): StockStatusValue {
  return STOCK_STATUSES.includes(value as StockStatusValue)
    ? (value as StockStatusValue)
    : 'out_of_stock';
}

function toAdjustmentType(value: string): AdjustmentType {
  return ADJUSTMENT_TYPES.includes(value as AdjustmentType) ? (value as AdjustmentType) : 'other';
}

/** Local date as `YYYY-MM-DD`. */
function toDateOnly(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** Load the dashboard overview from Supabase. Requires admin access. */
export async function getAdminDashboard(): Promise<ApiResult<DashboardOverview>> {
  try {
    const client = getSupabaseClient();
    const admin = await requireAdmin(client);
    if (admin.error) return fail(admin.error);

    const now = new Date();
    const today = toDateOnly(now);
    const nearExpiryCutoff = toDateOnly(addDays(now, NEAR_EXPIRY_DAYS));

    const [
      totalProductsRes,
      activeProductsRes,
      categoriesRes,
      stockBatchesRes,
      lowStockCountRes,
      outOfStockCountRes,
      lowStockRes,
      nearExpiryCountRes,
      expiredCountRes,
      upcomingRes,
      recentProductsRes,
      adjustmentsRes,
    ] = await Promise.all([
      client.from('products').select('id', { count: 'exact', head: true }),
      client.from('products').select('id', { count: 'exact', head: true }).eq('is_archived', false),
      client.from('categories').select('id', { count: 'exact', head: true }).eq('is_archived', false),
      client
        .from('inventory_batches')
        .select('quantity_available')
        .eq('is_archived', false)
        .gt('quantity_available', 0),
      client
        .from('products')
        .select('id', { count: 'exact', head: true })
        .eq('is_archived', false)
        .eq('stock_status', 'low_stock'),
      client
        .from('products')
        .select('id', { count: 'exact', head: true })
        .eq('is_archived', false)
        .eq('stock_status', 'out_of_stock'),
      client
        .from('products')
        .select('id, name, sku, brand, stock_status, category:categories(name)')
        .eq('is_archived', false)
        .eq('stock_status', 'low_stock')
        .order('name', { ascending: true })
        .limit(DASHBOARD_LIST_LIMIT),
      client
        .from('inventory_batches')
        .select('id', { count: 'exact', head: true })
        .eq('is_archived', false)
        .gt('quantity_available', 0)
        .gte('expiry_date', today)
        .lte('expiry_date', nearExpiryCutoff),
      client
        .from('inventory_batches')
        .select('id', { count: 'exact', head: true })
        .eq('is_archived', false)
        .gt('quantity_available', 0)
        .lt('expiry_date', today),
      client
        .from('inventory_batches')
        .select('id, product_id, batch_number, expiry_date, quantity_available, product:products(name)')
        .eq('is_archived', false)
        .gt('quantity_available', 0)
        .gte('expiry_date', today)
        .order('expiry_date', { ascending: true })
        .order('batch_number', { ascending: true })
        .limit(DASHBOARD_LIST_LIMIT),
      client
        .from('products')
        .select('id, slug, name, sku, stock_status, updated_at')
        .order('updated_at', { ascending: false })
        .limit(DASHBOARD_LIST_LIMIT),
      client
        .from('stock_adjustments')
        .select(
          'id, adjustment_type, quantity_change, quantity_after, reason, created_at, product:products(name), batch:inventory_batches(batch_number)',
        )
        .order('created_at', { ascending: false })
        .limit(DASHBOARD_LIST_LIMIT),
    ]);

    const firstError =
      totalProductsRes.error ||
      activeProductsRes.error ||
      categoriesRes.error ||
      stockBatchesRes.error ||
      lowStockCountRes.error ||
      outOfStockCountRes.error ||
      lowStockRes.error ||
      nearExpiryCountRes.error ||
      expiredCountRes.error ||
      upcomingRes.error ||
      recentProductsRes.error ||
      adjustmentsRes.error;

    if (firstError) return fail(toApiError(firstError));

    const stockBatches = (stockBatchesRes.data ?? []) as unknown as { quantity_available: number }[];
    const availableStockUnits = stockBatches.reduce(
      (sum, row) => sum + (Number(row.quantity_available) || 0),
      0,
    );

    const lowStockProducts = ((lowStockRes.data ?? []) as unknown as LowStockRow[]).map((row) => ({
      id: row.id,
      name: row.name,
      sku: row.sku,
      brand: row.brand,
      stockStatus: toStockStatus(row.stock_status),
      categoryName: one(row.category)?.name ?? null,
    }));

    const upcomingExpiries = ((upcomingRes.data ?? []) as unknown as BatchRow[]).map((row) => ({
      id: row.id,
      productId: row.product_id,
      productName: one(row.product)?.name ?? null,
      batchNumber: row.batch_number,
      expiryDate: row.expiry_date,
      quantityAvailable: row.quantity_available,
    }));

    const recentlyModifiedProducts = (
      (recentProductsRes.data ?? []) as unknown as RecentProductRow[]
    ).map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      sku: row.sku,
      stockStatus: toStockStatus(row.stock_status),
      updatedAt: row.updated_at,
    }));

    const recentAdjustments = ((adjustmentsRes.data ?? []) as unknown as AdjustmentRow[]).map(
      (row) => ({
        id: row.id,
        productName: one(row.product)?.name ?? null,
        batchNumber: one(row.batch)?.batch_number ?? null,
        adjustmentType: toAdjustmentType(row.adjustment_type),
        quantityChange: row.quantity_change,
        quantityAfter: row.quantity_after,
        reason: row.reason ?? '',
        createdAt: row.created_at,
      }),
    );

    return ok({
      summary: {
        totalProducts: totalProductsRes.count ?? 0,
        activeProducts: activeProductsRes.count ?? 0,
        categories: categoriesRes.count ?? 0,
        availableStockUnits,
        lowStockProducts: lowStockCountRes.count ?? 0,
        outOfStockProducts: outOfStockCountRes.count ?? 0,
        nearExpiryBatches: nearExpiryCountRes.count ?? 0,
        expiredBatches: expiredCountRes.count ?? 0,
      },
      lowStockProducts,
      upcomingExpiries,
      recentlyModifiedProducts,
      recentAdjustments,
    });
  } catch (error) {
    return fail(toApiError(error));
  }
}

/**
 * Dashboard data for the page. Uses the live database first. In development
 * builds, when the new database schema is not applied yet, it returns the
 * sample data with `isSampleData: true` so the page can show a clear notice.
 */
export async function loadDashboardData(): Promise<ApiResult<DashboardData>> {
  const result = await getAdminDashboard();
  if (result.error && import.meta.env.DEV && result.error.code === 'schema') {
    return ok({ overview: createDashboardFixtures(), isSampleData: true });
  }
  if (result.error) return result;
  return ok({ overview: result.data, isSampleData: false });
}
