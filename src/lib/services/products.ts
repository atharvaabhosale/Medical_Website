/**
 * Admin product service.
 *
 * Every admin function requires an active row in `public.admin_users`. These
 * functions read internal columns (SKU, barcode, cost price, archive fields)
 * and are never called by public pages. Public pages use `publicProducts.ts`.
 *
 * Product changes are recorded in `public.audit_logs` by the database trigger
 * `products_audit` (see supabase/migrations/0005_product_crud_fields.sql).
 */
import { z } from 'zod';
import {
  ApiError,
  buildPage,
  fail,
  normalizePage,
  ok,
  toApiError,
  type ApiResult,
  type PageRequest,
  type PageResult,
} from '@/lib/api';
import { notifyCatalogueChanged } from '@/lib/cache';
import { getSampleCategories, querySampleProducts } from '@/lib/fixtures/productFixtures';
import { getSupabaseClient } from '@/lib/supabase';
import type { Database, ProductInsert, ProductRow, StockStatusValue } from '@/types/database';
import { listAdminCategories } from './categories';
import { requireAdmin } from './guard';
import type { ProductSort, PublicProduct } from './publicProducts';

export type AdminProductStatus = 'all' | 'active' | 'approved' | 'unapproved' | 'archived';
export type ProductStockStatus = StockStatusValue;

export interface AdminProduct extends PublicProduct {
  sku: string | null;
  /** Barcode (EAN/UPC). Null when the product has no barcode. */
  barcode: string | null;
  /** Units on hand that trigger a low-stock warning. */
  lowStockThreshold: number | null;
  costPrice: number | null;
  isApproved: boolean;
  isArchived: boolean;
  archivedAt: string | null;
}

export interface AdminCategoryOption {
  id: string;
  name: string;
}

export interface AdminProductListData {
  page: PageResult<AdminProduct>;
  /** True when the data comes from development fixtures, not the database. */
  isSampleData: boolean;
}

export interface AdminCategoryOptionsData {
  categories: AdminCategoryOption[];
  /** True when the data comes from development fixtures, not the database. */
  isSampleData: boolean;
}

export interface AdminProductQuery extends PageRequest {
  search?: string;
  categoryId?: string;
  status?: AdminProductStatus;
  sort?: ProductSort;
}

export interface AdminProductInput {
  /** Web address part. Generated from the name when left out. */
  slug?: string;
  sku?: string | null;
  name: string;
  brand: string;
  genericName?: string | null;
  barcode?: string | null;
  packSize: string;
  categoryId?: string | null;
  description?: string;
  price?: number | null;
  showPrice?: boolean;
  costPrice?: number | null;
  stockStatus?: ProductStockStatus;
  isApproved?: boolean;
  isFeatured?: boolean;
  imageUrl?: string | null;
  imageAlt?: string | null;
  lowStockThreshold?: number | null;
}

const ADMIN_PRODUCT_COLUMNS =
  'id, slug, sku, name, brand, generic_name, barcode, low_stock_threshold, pack_size, category_id, description, price, show_price, cost_price, stock_status, is_approved, is_featured, is_archived, archived_at, image_url, image_alt, created_at, updated_at, category:categories(slug, name)';

const STOCK_STATUSES: StockStatusValue[] = ['in_stock', 'low_stock', 'out_of_stock', 'discontinued'];
const FALLBACK_IMAGE = '/images/images.jpg';
const DEFAULT_LOW_STOCK_THRESHOLD = 5;

interface AdminProductRow extends ProductRow {
  category: { slug: string; name: string | null } | { slug: string; name: string | null }[] | null;
}

function toNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function mapAdminProductRow(row: AdminProductRow): AdminProduct {
  const category = Array.isArray(row.category) ? row.category[0] : row.category;
  const showPrice = Boolean(row.show_price);
  const price = showPrice ? toNumber(row.price) : null;
  const stockStatus = STOCK_STATUSES.includes(row.stock_status) ? row.stock_status : 'out_of_stock';

  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    barcode: row.barcode?.trim() || null,
    lowStockThreshold: toNumber(row.low_stock_threshold),
    name: row.name,
    brand: row.brand,
    genericName: row.generic_name?.trim() || null,
    packSize: row.pack_size,
    categoryId: row.category_id,
    categorySlug: category?.slug ?? null,
    categoryName: category?.name?.trim() || null,
    description: row.description ?? '',
    price,
    showPrice,
    stockStatus,
    isFeatured: row.is_featured,
    image: {
      src: row.image_url?.trim() || FALLBACK_IMAGE,
      alt: row.image_alt?.trim() || `${row.name} pack.`,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    costPrice: toNumber(row.cost_price),
    isApproved: row.is_approved,
    isArchived: row.is_archived,
    archivedAt: row.archived_at,
  };
}

function cleanSearchTerm(value: string): string {
  return value
    .trim()
    .replace(/[,()%_\\"]/g, ' ')
    .replace(/\s+/g, ' ');
}

/* ---------- Zod validation for service input ---------- */

const slugSchema = z
  .string()
  .trim()
  .min(1, 'Slug is required.')
  .max(80, 'Slug must have 80 characters or fewer.')
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Slug must use lowercase letters, numbers and single hyphens.');

const skuSchema = z
  .string()
  .trim()
  .refine((value) => value.length >= 2 && value.length <= 64, {
    error: 'SKU must have 2 to 64 characters.',
  })
  .refine((value) => /^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(value), {
    error: 'Use letters, numbers, hyphens, dots or slashes only.',
  });

const productFieldsSchema = z.object({
  slug: slugSchema.optional(),
  sku: skuSchema.nullable().optional(),
  name: z
    .string()
    .trim()
    .min(1, 'Product name is required.')
    .max(120, 'Use 120 characters or fewer.')
    .optional(),
  brand: z
    .string()
    .trim()
    .min(1, 'Brand is required.')
    .max(80, 'Use 80 characters or fewer.')
    .optional(),
  genericName: z.string().trim().max(120, 'Use 120 characters or fewer.').nullable().optional(),
  barcode: z
    .string()
    .trim()
    .regex(/^\d{8,14}$/, 'Barcode must have 8 to 14 digits.')
    .nullable()
    .optional(),
  packSize: z
    .string()
    .trim()
    .min(1, 'Pack size is required.')
    .max(60, 'Use 60 characters or fewer.')
    .optional(),
  categoryId: z.string().trim().nullable().optional(),
  description: z.string().trim().max(1000, 'Use 1000 characters or fewer.').optional(),
  price: z
    .number()
    .finite('Enter a price of 0 or more.')
    .min(0, 'Price must be zero or more.')
    .max(9_999_999.99, 'Price is too large.')
    .nullable()
    .optional(),
  showPrice: z.boolean().optional(),
  costPrice: z
    .number()
    .finite('Cost price must be zero or more.')
    .min(0, 'Cost price must be zero or more.')
    .nullable()
    .optional(),
  stockStatus: z
    .enum(['in_stock', 'low_stock', 'out_of_stock', 'discontinued'], {
      error: 'Choose a valid stock status.',
    })
    .optional(),
  isApproved: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  imageUrl: z.string().trim().nullable().optional(),
  imageAlt: z.string().trim().max(160, 'Use 160 characters or fewer.').nullable().optional(),
  lowStockThreshold: z
    .number()
    .int('Enter a whole number of 0 or more.')
    .min(0, 'Enter a whole number of 0 or more.')
    .max(100_000, 'Low-stock threshold is too large.')
    .nullable()
    .optional(),
});

const createProductInputSchema = productFieldsSchema.extend({
  name: z
    .string()
    .trim()
    .min(1, 'Product name is required.')
    .max(120, 'Use 120 characters or fewer.'),
  brand: z
    .string()
    .trim()
    .min(1, 'Brand is required.')
    .max(80, 'Use 80 characters or fewer.'),
  packSize: z
    .string()
    .trim()
    .min(1, 'Pack size is required.')
    .max(60, 'Use 60 characters or fewer.'),
});

const updateProductInputSchema = productFieldsSchema;

function firstIssue(result: { success: false; error: z.ZodError }): string {
  return result.error.issues[0]?.message ?? 'Check the product details and try again.';
}

/** Convert form input to a database insert or update patch. */
function toProductPatch(
  input: Partial<AdminProductInput>,
): Database['public']['Tables']['products']['Update'] {
  const patch: Database['public']['Tables']['products']['Update'] = {};
  if (input.slug !== undefined) patch.slug = input.slug.trim();
  if (input.sku !== undefined) patch.sku = input.sku?.trim() || null;
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.brand !== undefined) patch.brand = input.brand.trim();
  if (input.genericName !== undefined) patch.generic_name = input.genericName?.trim() || null;
  if (input.barcode !== undefined) patch.barcode = input.barcode?.trim() || null;
  if (input.packSize !== undefined) patch.pack_size = input.packSize.trim();
  if (input.categoryId !== undefined) patch.category_id = input.categoryId || null;
  if (input.description !== undefined) patch.description = input.description.trim();
  if (input.price !== undefined) patch.price = input.price;
  if (input.showPrice !== undefined) patch.show_price = input.showPrice;
  if (input.costPrice !== undefined) patch.cost_price = input.costPrice;
  if (input.stockStatus !== undefined) patch.stock_status = input.stockStatus;
  if (input.isApproved !== undefined) patch.is_approved = input.isApproved;
  if (input.isFeatured !== undefined) patch.is_featured = input.isFeatured;
  if (input.imageUrl !== undefined) patch.image_url = input.imageUrl?.trim() || null;
  if (input.imageAlt !== undefined) patch.image_alt = input.imageAlt?.trim() || null;
  if (input.lowStockThreshold !== undefined) {
    patch.low_stock_threshold = input.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;
  }
  return patch;
}

/* ---------- Write helpers ---------- */

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

function mapProductWriteError(error: unknown): ApiError {
  const api = toApiError(error);
  if (api.code === 'conflict') {
    const raw = error as { message?: string; details?: string } | null;
    const text = `${raw?.message ?? ''} ${raw?.details ?? ''}`;
    if (/sku/i.test(text)) {
      return new ApiError('conflict', 'This SKU is already used by another product. Enter a different SKU.');
    }
    if (/slug/i.test(text)) {
      return new ApiError('conflict', 'A product with the same web address already exists. Try again.');
    }
  }
  return api;
}

/** Turn a product name into a URL-safe slug. */
export function slugifyProductName(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
  return slug || 'product';
}

/** Check that a category exists and is not archived. Returns the clean id or null. */
async function checkCategory(
  client: ReturnType<typeof getSupabaseClient>,
  categoryId: string | null | undefined,
): Promise<ApiResult<string | null>> {
  const id = categoryId?.trim() || '';
  if (!id) return ok(null);

  const { data, error } = await client
    .from('categories')
    .select('id, is_archived')
    .eq('id', id)
    .maybeSingle();

  if (error) return fail(toApiError(error));
  if (!data) return fail(new ApiError('validation', 'Choose a category that exists.'));
  if (data.is_archived) {
    return fail(new ApiError('validation', 'This category is archived. Choose an active category.'));
  }
  return ok(id);
}

/** Check that no other product uses the same SKU (letter case is ignored). */
async function checkSkuAvailable(
  client: ReturnType<typeof getSupabaseClient>,
  sku: string | null | undefined,
  excludeId?: string,
): Promise<ApiResult<true>> {
  const clean = sku?.trim() || '';
  if (!clean) return ok(true);

  let request = client
    .from('products')
    .select('id')
    .ilike('sku', escapeLike(clean))
    .limit(1);
  if (excludeId) request = request.neq('id', excludeId);

  const { data, error } = await request;
  if (error) return fail(toApiError(error));
  if ((data?.length ?? 0) > 0) {
    return fail(
      new ApiError('conflict', 'This SKU is already used by another product. Enter a different SKU.'),
    );
  }
  return ok(true);
}

/** Build a slug from the product name that no other product uses. */
async function generateUniqueSlug(
  client: ReturnType<typeof getSupabaseClient>,
  name: string,
): Promise<ApiResult<string>> {
  const base = slugifyProductName(name);
  const { data, error } = await client
    .from('products')
    .select('slug')
    .like('slug', `${escapeLike(base)}%`);
  if (error) return fail(toApiError(error));

  const taken = new Set(((data ?? []) as { slug: string }[]).map((row) => row.slug));
  let slug = base;
  let suffix = 2;
  while (taken.has(slug)) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  return ok(slug);
}

/* ---------- Read functions ---------- */

/** Paginated list of products with internal columns. Requires admin access. */
export async function listAdminProducts(
  query: AdminProductQuery = {},
): Promise<ApiResult<PageResult<AdminProduct>>> {
  try {
    const client = getSupabaseClient();
    const admin = await requireAdmin(client);
    if (admin.error) return fail(admin.error);

    const { page, pageSize, from, to } = normalizePage(query);
    const sort: ProductSort = query.sort ?? 'name-asc';

    let request = client
      .from('products')
      .select(ADMIN_PRODUCT_COLUMNS, { count: 'exact' });

    switch (query.status ?? 'all') {
      case 'active':
        request = request.eq('is_archived', false);
        break;
      case 'approved':
        request = request.eq('is_archived', false).eq('is_approved', true);
        break;
      case 'unapproved':
        request = request.eq('is_archived', false).eq('is_approved', false);
        break;
      case 'archived':
        request = request.eq('is_archived', true);
        break;
      case 'all':
      default:
        break;
    }

    if (query.categoryId) request = request.eq('category_id', query.categoryId);

    const term = cleanSearchTerm(query.search ?? '');
    if (term) {
      request = request.or(
        `name.ilike.%${term}%,brand.ilike.%${term}%,sku.ilike.%${term}%,pack_size.ilike.%${term}%,barcode.ilike.%${term}%`,
      );
    }

    if (sort === 'name-desc') request = request.order('name', { ascending: false });
    else if (sort === 'name-asc') request = request.order('name', { ascending: true });
    else request = request.order('price', { ascending: sort === 'price-asc', nullsFirst: false });
    request = request.order('slug', { ascending: true }).range(from, to);

    const { data, error, count } = await request;
    if (error) return fail(toApiError(error));

    const items = ((data ?? []) as unknown as AdminProductRow[]).map(mapAdminProductRow);
    return ok(buildPage(items, count ?? items.length, page, pageSize));
  } catch (error) {
    return fail(toApiError(error));
  }
}

/** One product with internal columns. Requires admin access. */
export async function getAdminProductById(id: string): Promise<ApiResult<AdminProduct | null>> {
  try {
    const client = getSupabaseClient();
    const admin = await requireAdmin(client);
    if (admin.error) return fail(admin.error);

    const { data, error } = await client
      .from('products')
      .select(ADMIN_PRODUCT_COLUMNS)
      .eq('id', id)
      .maybeSingle();

    if (error) return fail(toApiError(error));
    return ok(data ? mapAdminProductRow(data as unknown as AdminProductRow) : null);
  } catch (error) {
    return fail(toApiError(error));
  }
}

/* ---------- Write functions ---------- */

/**
 * Create a product. Requires admin access.
 *
 * - A unique slug is generated from the name when `slug` is not given.
 * - A duplicate SKU returns a conflict error.
 * - The category must exist and must not be archived.
 * - New products are hidden from the public site until `isApproved` is true.
 */
export async function createAdminProduct(
  input: AdminProductInput,
): Promise<ApiResult<AdminProduct>> {
  const parsed = createProductInputSchema.safeParse(input);
  if (!parsed.success) return fail(new ApiError('validation', firstIssue(parsed)));
  const clean = parsed.data;

  try {
    const client = getSupabaseClient();
    const admin = await requireAdmin(client);
    if (admin.error) return fail(admin.error);

    const category = await checkCategory(client, clean.categoryId);
    if (category.error) return fail(category.error);

    const skuCheck = await checkSkuAvailable(client, clean.sku);
    if (skuCheck.error) return fail(skuCheck.error);

    let slug: string;
    if (clean.slug) {
      const { data: taken, error: slugError } = await client
        .from('products')
        .select('id')
        .eq('slug', clean.slug)
        .limit(1);
      if (slugError) return fail(toApiError(slugError));

      if ((taken?.length ?? 0) > 0) {
        const generated = await generateUniqueSlug(client, clean.name);
        if (generated.error) return fail(generated.error);
        slug = generated.data;
      } else {
        slug = clean.slug;
      }
    } else {
      const generated = await generateUniqueSlug(client, clean.name);
      if (generated.error) return fail(generated.error);
      slug = generated.data;
    }

    const patch = toProductPatch({ ...clean, slug, categoryId: category.data });
    if (patch.show_price === undefined) {
      patch.show_price = patch.price !== null && patch.price !== undefined;
    }
    if (patch.stock_status === undefined) patch.stock_status = 'in_stock';
    if (patch.is_approved === undefined) patch.is_approved = false;

    const { data, error } = await client
      .from('products')
      .insert(patch as ProductInsert)
      .select(ADMIN_PRODUCT_COLUMNS)
      .single();

    if (error) return fail(mapProductWriteError(error));
    notifyCatalogueChanged();
    return ok(mapAdminProductRow(data as unknown as AdminProductRow));
  } catch (error) {
    return fail(mapProductWriteError(error));
  }
}

/** Update a product. Requires admin access. */
export async function updateAdminProduct(
  id: string,
  input: Partial<AdminProductInput>,
): Promise<ApiResult<AdminProduct>> {
  const parsed = updateProductInputSchema.safeParse(input);
  if (!parsed.success) return fail(new ApiError('validation', firstIssue(parsed)));
  const clean = parsed.data;

  try {
    const client = getSupabaseClient();
    const admin = await requireAdmin(client);
    if (admin.error) return fail(admin.error);

    let categoryId: string | null | undefined = clean.categoryId;
    if (clean.categoryId !== undefined) {
      const category = await checkCategory(client, clean.categoryId);
      if (category.error) return fail(category.error);
      categoryId = category.data;
    }

    if (clean.sku !== undefined) {
      const skuCheck = await checkSkuAvailable(client, clean.sku, id);
      if (skuCheck.error) return fail(skuCheck.error);
    }

    let slug: string | undefined = clean.slug;
    if (clean.slug) {
      const { data: taken, error: slugError } = await client
        .from('products')
        .select('id')
        .eq('slug', clean.slug)
        .neq('id', id)
        .limit(1);
      if (slugError) return fail(toApiError(slugError));
      if ((taken?.length ?? 0) > 0) {
        const generated = await generateUniqueSlug(client, clean.name ?? clean.slug);
        if (generated.error) return fail(generated.error);
        slug = generated.data;
      }
    }

    const patch = toProductPatch({ ...clean, slug, categoryId });
    if (clean.price !== undefined && clean.showPrice === undefined) {
      patch.show_price = clean.price !== null;
    }

    if (Object.keys(patch).length === 0) {
      const current = await getAdminProductById(id);
      if (current.error) return current;
      if (!current.data) {
        return fail(new ApiError('not_found', 'The product was not found. It may have been removed.'));
      }
      return ok(current.data);
    }

    const { data, error } = await client
      .from('products')
      .update(patch)
      .eq('id', id)
      .select(ADMIN_PRODUCT_COLUMNS)
      .single();

    if (error) return fail(mapProductWriteError(error));
    notifyCatalogueChanged();
    return ok(mapAdminProductRow(data as unknown as AdminProductRow));
  } catch (error) {
    return fail(mapProductWriteError(error));
  }
}

/** Archive or restore a product. Archived products leave the public website. */
export async function setAdminProductArchived(
  id: string,
  archived: boolean,
): Promise<ApiResult<AdminProduct>> {
  try {
    const client = getSupabaseClient();
    const admin = await requireAdmin(client);
    if (admin.error) return fail(admin.error);

    const { data, error } = await client
      .from('products')
      .update({
        is_archived: archived,
        archived_at: archived ? new Date().toISOString() : null,
      })
      .eq('id', id)
      .select(ADMIN_PRODUCT_COLUMNS)
      .single();

    if (error) return fail(mapProductWriteError(error));
    notifyCatalogueChanged();
    return ok(mapAdminProductRow(data as unknown as AdminProductRow));
  } catch (error) {
    return fail(mapProductWriteError(error));
  }
}

/* ---------- Product management page loaders ---------- */

/**
 * Product list for the admin products page. Uses the live database first. In
 * development builds, when the new database schema is not applied yet, it
 * returns isolated sample data with `isSampleData: true` so the page can show
 * a clear notice.
 */
export async function loadAdminProductsList(
  query: AdminProductQuery = {},
): Promise<ApiResult<AdminProductListData>> {
  const result = await listAdminProducts(query);
  if (result.error) {
    if (import.meta.env.DEV && result.error.code === 'schema') {
      return ok({ page: querySampleProducts(query), isSampleData: true });
    }
    return result;
  }
  return ok({ page: result.data, isSampleData: false });
}

/**
 * Category options for the product filters and form. Uses the live database
 * first. In development builds, when the new database schema is not applied
 * yet, it returns isolated sample categories with `isSampleData: true`.
 */
export async function loadAdminCategoryOptions(): Promise<ApiResult<AdminCategoryOptionsData>> {
  const result = await listAdminCategories();
  if (result.error) {
    if (import.meta.env.DEV && result.error.code === 'schema') {
      return ok({ categories: getSampleCategories(), isSampleData: true });
    }
    return result;
  }
  return ok({
    categories: result.data.map((category) => ({
      id: category.id,
      name: category.isArchived ? `${category.name} (archived)` : category.name,
    })),
    isSampleData: false,
  });
}
