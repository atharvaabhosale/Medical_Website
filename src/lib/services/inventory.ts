/**
 * Inventory read service.
 *
 * Reads stock batches and stock adjustments. Every function requires an
 * active row in `public.admin_users`. Row Level Security blocks other users
 * in the database as well.
 */
import {
  buildPage,
  fail,
  normalizePage,
  ok,
  toApiError,
  type ApiResult,
  type PageRequest,
  type PageResult,
} from '@/lib/api';
import { getSupabaseClient } from '@/lib/supabase';
import type {
  AdjustmentType,
  InventoryBatchRow,
  StockAdjustmentRow,
} from '@/types/database';
import { requireAdmin } from './guard';

export interface InventoryBatch {
  id: string;
  productId: string;
  productName: string | null;
  productSlug: string | null;
  batchNumber: string;
  /** Date string in `YYYY-MM-DD` form. */
  expiryDate: string;
  /** Date string in `YYYY-MM-DD` form, or null. */
  manufacturingDate: string | null;
  quantityReceived: number;
  quantityAvailable: number;
  purchasePrice: number | null;
  mrp: number | null;
  supplier: string;
  notes: string;
  isArchived: boolean;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryBatchQuery extends PageRequest {
  productId?: string;
  /** Search text. Matches batch number and supplier. */
  search?: string;
  includeArchived?: boolean;
  /** Only batches with stock above zero. */
  inStockOnly?: boolean;
  /** Batches with expiry on or before this date (`YYYY-MM-DD`). */
  expiringBefore?: string;
}

export interface StockAdjustment {
  id: string;
  batchId: string;
  productId: string;
  adjustmentType: AdjustmentType;
  quantityChange: number;
  quantityAfter: number;
  reason: string;
  createdBy: string | null;
  createdAt: string;
}

export interface StockAdjustmentQuery extends PageRequest {
  batchId?: string;
  productId?: string;
}

const BATCH_COLUMNS =
  'id, product_id, batch_number, expiry_date, manufacturing_date, quantity_received, quantity_available, purchase_price, mrp, supplier, notes, is_archived, archived_at, created_at, updated_at, product:products(name, slug)';

const ADJUSTMENT_COLUMNS =
  'id, batch_id, product_id, adjustment_type, quantity_change, quantity_after, reason, created_by, created_at';

interface BatchRowWithProduct extends InventoryBatchRow {
  product: { name: string; slug: string } | { name: string; slug: string }[] | null;
}

function toNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function mapBatchRow(row: BatchRowWithProduct): InventoryBatch {
  const product = Array.isArray(row.product) ? row.product[0] : row.product;
  return {
    id: row.id,
    productId: row.product_id,
    productName: product?.name ?? null,
    productSlug: product?.slug ?? null,
    batchNumber: row.batch_number,
    expiryDate: row.expiry_date,
    manufacturingDate: row.manufacturing_date,
    quantityReceived: row.quantity_received,
    quantityAvailable: row.quantity_available,
    purchasePrice: toNumber(row.purchase_price),
    mrp: toNumber(row.mrp),
    supplier: row.supplier ?? '',
    notes: row.notes ?? '',
    isArchived: row.is_archived,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAdjustmentRow(row: StockAdjustmentRow): StockAdjustment {
  return {
    id: row.id,
    batchId: row.batch_id,
    productId: row.product_id,
    adjustmentType: row.adjustment_type,
    quantityChange: row.quantity_change,
    quantityAfter: row.quantity_after,
    reason: row.reason,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

function cleanSearchTerm(value: string): string {
  return value
    .trim()
    .replace(/[,()%_\\"]/g, ' ')
    .replace(/\s+/g, ' ');
}

/** Paginated stock batches. Requires admin access. */
export async function listInventoryBatches(
  query: InventoryBatchQuery = {},
): Promise<ApiResult<PageResult<InventoryBatch>>> {
  try {
    const client = getSupabaseClient();
    const admin = await requireAdmin(client);
    if (admin.error) return fail(admin.error);

    const { page, pageSize, from, to } = normalizePage(query);

    let request = client
      .from('inventory_batches')
      .select(BATCH_COLUMNS, { count: 'exact' });

    if (!query.includeArchived) request = request.eq('is_archived', false);
    if (query.productId) request = request.eq('product_id', query.productId);
    if (query.inStockOnly) request = request.gt('quantity_available', 0);
    if (query.expiringBefore) request = request.lte('expiry_date', query.expiringBefore);

    const term = cleanSearchTerm(query.search ?? '');
    if (term) {
      request = request.or(`batch_number.ilike.%${term}%,supplier.ilike.%${term}%`);
    }

    request = request
      .order('expiry_date', { ascending: true })
      .order('batch_number', { ascending: true })
      .range(from, to);

    const { data, error, count } = await request;
    if (error) return fail(toApiError(error));

    const items = ((data ?? []) as unknown as BatchRowWithProduct[]).map(mapBatchRow);
    return ok(buildPage(items, count ?? items.length, page, pageSize));
  } catch (error) {
    return fail(toApiError(error));
  }
}

/** One stock batch. Requires admin access. */
export async function getInventoryBatchById(id: string): Promise<ApiResult<InventoryBatch | null>> {
  try {
    const client = getSupabaseClient();
    const admin = await requireAdmin(client);
    if (admin.error) return fail(admin.error);

    const { data, error } = await client
      .from('inventory_batches')
      .select(BATCH_COLUMNS)
      .eq('id', id)
      .maybeSingle();

    if (error) return fail(toApiError(error));
    return ok(data ? mapBatchRow(data as unknown as BatchRowWithProduct) : null);
  } catch (error) {
    return fail(toApiError(error));
  }
}

/** Paginated stock adjustment history, newest first. Requires admin access. */
export async function listStockAdjustments(
  query: StockAdjustmentQuery = {},
): Promise<ApiResult<PageResult<StockAdjustment>>> {
  try {
    const client = getSupabaseClient();
    const admin = await requireAdmin(client);
    if (admin.error) return fail(admin.error);

    const { page, pageSize, from, to } = normalizePage(query);

    let request = client
      .from('stock_adjustments')
      .select(ADJUSTMENT_COLUMNS, { count: 'exact' });

    if (query.batchId) request = request.eq('batch_id', query.batchId);
    if (query.productId) request = request.eq('product_id', query.productId);

    request = request.order('created_at', { ascending: false }).range(from, to);

    const { data, error, count } = await request;
    if (error) return fail(toApiError(error));

    const items = ((data ?? []) as unknown as StockAdjustmentRow[]).map(mapAdjustmentRow);
    return ok(buildPage(items, count ?? items.length, page, pageSize));
  } catch (error) {
    return fail(toApiError(error));
  }
}
