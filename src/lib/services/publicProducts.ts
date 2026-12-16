/**
 * Public product service.
 *
 * Reads only the `public_products` view: approved, non-archived products with
 * public columns. Internal columns (SKU, cost price, archive fields) are never
 * selected here.
 *
 * Temporary legacy read path: while the database still has the first schema
 * version (before `supabase/migrations/0002_rls.sql` is applied), the view does
 * not exist. In that case the service reads approved rows from `products` with
 * public columns only. After the migration the primary path is always used.
 */
import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js';
import type { StockStatus } from '@/components/ui';
import {
  ApiError,
  buildPage,
  fail,
  isMissingSchemaError,
  normalizePage,
  ok,
  toApiError,
  type ApiResult,
  type PageRequest,
  type PageResult,
} from '@/lib/api';
import { cachedApi } from '@/lib/cache';
import { getSupabaseClient } from '@/lib/supabase';
import type { Database, PublicProductRow } from '@/types/database';

export type ProductSort = 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc';

export interface PublicProductQuery extends PageRequest {
  /** Search text. Matches name, brand, pack size and description. */
  search?: string;
  /** Category slug. */
  categorySlug?: string;
  /** Exact brand name. */
  brand?: string;
  /** Show only featured products when true. */
  featured?: boolean;
  sort?: ProductSort;
}

export interface PublicProduct {
  id: string;
  /** URL-safe identifier. Used in `/products/:slug`. */
  slug: string;
  name: string;
  brand: string;
  /** Generic name, when the shop has recorded it. */
  genericName: string | null;
  /** Pack size as shown on the label, for example "10 x 10 tablets". */
  packSize: string;
  categoryId: string | null;
  categorySlug: string | null;
  categoryName: string | null;
  description: string;
  /** Price in Indian rupees. Null when the price is hidden or not set. */
  price: number | null;
  /** Show or hide the price on the public website. */
  showPrice: boolean;
  /** Indicative availability in the shop. */
  stockStatus: StockStatus;
  isFeatured: boolean;
  image: {
    src: string;
    alt: string;
  };
  createdAt: string;
  updatedAt: string;
}

/** Image used when a product has no image, or when its image fails to load. */
export const FALLBACK_PRODUCT_IMAGE = '/images/images.jpg';

const STOCK_STATUSES: StockStatus[] = ['in_stock', 'low_stock', 'out_of_stock', 'discontinued'];

const PUBLIC_PRODUCT_COLUMNS =
  'id, slug, name, brand, generic_name, pack_size, category_id, category_slug, category_name, description, price, show_price, stock_status, is_featured, image_url, image_alt, created_at, updated_at';

/** Public columns of the legacy `products` table. Its `category` embed gives slug and name. */
const LEGACY_PRODUCT_COLUMNS =
  'id, slug, name, brand, pack_size, category_id, description, price, show_price, stock_status, is_featured, image_url, image_alt, created_at, updated_at, category:categories(slug, name)';

interface LegacyProductRow {
  id: string;
  slug: string;
  name: string;
  brand: string;
  pack_size: string;
  category_id: string | null;
  description: string | null;
  price: number | string | null;
  show_price: boolean;
  stock_status: string;
  is_featured: boolean;
  image_url: string | null;
  image_alt: string | null;
  created_at: string;
  updated_at: string;
  category: { slug: string; name: string | null } | { slug: string; name: string | null }[] | null;
}

type Client = SupabaseClient<Database>;

/**
 * Set to true after the first "view not found" error. Avoids repeating the
 * failing request while the database still has the first schema version.
 * It resets on a page reload.
 */
let legacyProductsMode = false;

function toStockStatus(value: string): StockStatus {
  return STOCK_STATUSES.includes(value as StockStatus) ? (value as StockStatus) : 'out_of_stock';
}

function toPrice(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function mapPublicProductRow(row: PublicProductRow): PublicProduct {
  const showPrice = Boolean(row.show_price);
  const price = showPrice ? toPrice(row.price) : null;
  const imageSrc = row.image_url?.trim() || FALLBACK_PRODUCT_IMAGE;

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    genericName: row.generic_name?.trim() || null,
    packSize: row.pack_size,
    categoryId: row.category_id,
    categorySlug: row.category_slug,
    categoryName: row.category_name?.trim() || null,
    description: row.description ?? '',
    price,
    showPrice,
    stockStatus: toStockStatus(row.stock_status),
    isFeatured: row.is_featured,
    image: {
      src: imageSrc,
      alt: row.image_alt?.trim() || `${row.name} pack.`,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapLegacyProductRow(row: LegacyProductRow): PublicProduct {
  const category = Array.isArray(row.category) ? row.category[0] : row.category;
  const showPrice = Boolean(row.show_price);
  const price = showPrice ? toPrice(row.price) : null;
  const imageSrc = row.image_url?.trim() || FALLBACK_PRODUCT_IMAGE;

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    genericName: null,
    packSize: row.pack_size,
    categoryId: row.category_id,
    categorySlug: category?.slug ?? null,
    categoryName: category?.name?.trim() || null,
    description: row.description ?? '',
    price,
    showPrice,
    stockStatus: toStockStatus(row.stock_status),
    isFeatured: row.is_featured,
    image: {
      src: imageSrc,
      alt: row.image_alt?.trim() || `${row.name} pack.`,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Remove characters that break a PostgREST `or` filter or LIKE pattern. */
function cleanSearchTerm(value: string): string {
  return value
    .trim()
    .replace(/[,()%_\\"]/g, ' ')
    .replace(/\s+/g, ' ');
}

function isLegacyFallback(error: PostgrestError | null): boolean {
  return error !== null && isMissingSchemaError(error);
}

/* ---------- Legacy helpers (temporary, before migrations are applied) ---------- */

function filterSortLegacyProducts(products: PublicProduct[], query: PublicProductQuery): PublicProduct[] {
  const term = cleanSearchTerm(query.search ?? '').toLowerCase();
  const sort: ProductSort = query.sort ?? 'name-asc';

  const result = products.filter((product) => {
    if (query.featured !== undefined && product.isFeatured !== query.featured) return false;
    if (query.categorySlug && product.categorySlug !== query.categorySlug) return false;
    if (query.brand && product.brand !== query.brand) return false;
    if (!term) return true;
    const haystack = `${product.name} ${product.brand} ${product.packSize} ${product.description}`.toLowerCase();
    return haystack.includes(term);
  });

  const byName = (a: PublicProduct, b: PublicProduct) => a.name.localeCompare(b.name);

  result.sort((a, b) => {
    switch (sort) {
      case 'name-desc':
        return byName(b, a);
      case 'price-asc':
      case 'price-desc': {
        if (a.price === null && b.price === null) return byName(a, b);
        if (a.price === null) return 1;
        if (b.price === null) return -1;
        if (a.price === b.price) return byName(a, b);
        return sort === 'price-asc' ? a.price - b.price : b.price - a.price;
      }
      case 'name-asc':
      default:
        return byName(a, b);
    }
  });

  return result;
}

async function fetchLegacyApprovedProducts(client: Client): Promise<{ rows: PublicProduct[]; error: PostgrestError | null }> {
  const { data, error } = await client
    .from('products')
    .select(LEGACY_PRODUCT_COLUMNS)
    .eq('is_approved', true)
    .order('name', { ascending: true });

  if (error) return { rows: [], error };
  const rows = ((data ?? []) as unknown as LegacyProductRow[]).map(mapLegacyProductRow);
  return { rows, error: null };
}

/* ---------- Public service functions ---------- */

/** List approved public products with server-side filtering, sorting and pagination. */
export async function listPublicProducts(
  query: PublicProductQuery = {},
): Promise<ApiResult<PageResult<PublicProduct>>> {
  try {
    const client = getSupabaseClient();
    const { page, pageSize, from, to } = normalizePage(query);
    const sort: ProductSort = query.sort ?? 'name-asc';

    if (!legacyProductsMode) {
      let request = client
        .from('public_products')
        .select(PUBLIC_PRODUCT_COLUMNS, { count: 'exact' });

      if (query.featured !== undefined) request = request.eq('is_featured', query.featured);
      if (query.categorySlug) request = request.eq('category_slug', query.categorySlug);
      if (query.brand) request = request.eq('brand', query.brand);

      const term = cleanSearchTerm(query.search ?? '');
      if (term) {
        request = request.or(
          `name.ilike.%${term}%,brand.ilike.%${term}%,pack_size.ilike.%${term}%,description.ilike.%${term}%`,
        );
      }

      if (sort === 'name-desc') request = request.order('name', { ascending: false });
      else if (sort === 'name-asc') request = request.order('name', { ascending: true });
      else request = request.order('price', { ascending: sort === 'price-asc', nullsFirst: false });
      request = request.order('slug', { ascending: true }).range(from, to);

      const { data, error, count } = await request;

      if (!error) {
        const items = ((data ?? []) as unknown as PublicProductRow[]).map(mapPublicProductRow);
        return ok(buildPage(items, count ?? items.length, page, pageSize));
      }

      if (!isLegacyFallback(error)) return fail(toApiError(error));
      legacyProductsMode = true;
    }

    // Temporary legacy path: the public_products view does not exist yet.
    const legacy = await fetchLegacyApprovedProducts(client);
    if (legacy.error) return fail(toApiError(legacy.error));
    const filtered = filterSortLegacyProducts(legacy.rows, query);
    const items = filtered.slice(from, to + 1);
    return ok(buildPage(items, filtered.length, page, pageSize));
  } catch (error) {
    return fail(toApiError(error));
  }
}

/** One approved public product by slug. Returns null when it is not public or not found. */
export async function getPublicProductBySlug(slug: string): Promise<ApiResult<PublicProduct | null>> {
  const cleanSlug = slug.trim();
  if (!cleanSlug) return ok(null);

  try {
    const client = getSupabaseClient();

    if (!legacyProductsMode) {
      const { data, error } = await client
        .from('public_products')
        .select(PUBLIC_PRODUCT_COLUMNS)
        .eq('slug', cleanSlug)
        .maybeSingle();

      if (!error) {
        return ok(data ? mapPublicProductRow(data as unknown as PublicProductRow) : null);
      }

      if (!isLegacyFallback(error)) return fail(toApiError(error));
      legacyProductsMode = true;
    }

    const { data: legacyData, error: legacyError } = await client
      .from('products')
      .select(LEGACY_PRODUCT_COLUMNS)
      .eq('slug', cleanSlug)
      .eq('is_approved', true)
      .maybeSingle();

    if (legacyError) return fail(toApiError(legacyError));
    return ok(legacyData ? mapLegacyProductRow(legacyData as unknown as LegacyProductRow) : null);
  } catch (error) {
    return fail(toApiError(error));
  }
}

/** Approved products in the same category, excluding the current product. */
export async function listRelatedPublicProducts(
  productId: string,
  categorySlug: string | null,
  limit = 4,
): Promise<ApiResult<PublicProduct[]>> {
  if (!categorySlug) return ok([]);
  const safeLimit = Math.min(Math.max(1, Math.floor(limit)), 12);

  try {
    const client = getSupabaseClient();

    if (!legacyProductsMode) {
      const { data, error } = await client
        .from('public_products')
        .select(PUBLIC_PRODUCT_COLUMNS)
        .eq('category_slug', categorySlug)
        .neq('id', productId)
        .order('name', { ascending: true })
        .limit(safeLimit);

      if (!error) {
        return ok(((data ?? []) as unknown as PublicProductRow[]).map(mapPublicProductRow));
      }

      if (!isLegacyFallback(error)) return fail(toApiError(error));
      legacyProductsMode = true;
    }

    // Temporary legacy path: the category slug lives in the embedded category row.
    const legacy = await fetchLegacyApprovedProducts(client);
    if (legacy.error) return fail(toApiError(legacy.error));
    const items = legacy.rows
      .filter((item) => item.id !== productId && item.categorySlug === categorySlug)
      .slice(0, safeLimit);
    return ok(items);
  } catch (error) {
    return fail(toApiError(error));
  }
}

/* ---------- Catalogue facets ---------- */

export interface PublicProductFacets {
  categories: { slug: string; label: string; count: number }[];
  brands: { name: string; count: number }[];
  /** Total number of public products. */
  total: number;
}

const FACET_COLUMNS = 'category_slug, category_name, brand';

interface FacetRow {
  slug: string | null;
  label: string | null;
  brand: string;
}

async function loadPublicProductFacets(): Promise<ApiResult<PublicProductFacets>> {
  try {
    const client = getSupabaseClient();
    let rows: FacetRow[] | null = null;

    if (!legacyProductsMode) {
      const { data, error } = await client.from('public_products').select(FACET_COLUMNS);
      if (!error) {
        rows = (
          (data ?? []) as unknown as {
            category_slug: string | null;
            category_name: string | null;
            brand: string;
          }[]
        ).map((row) => ({ slug: row.category_slug, label: row.category_name, brand: row.brand }));
      } else {
        if (!isLegacyFallback(error)) return fail(toApiError(error));
        legacyProductsMode = true;
      }
    }

    if (rows === null) {
      // Temporary legacy path: the public_products view does not exist yet.
      const legacy = await fetchLegacyApprovedProducts(client);
      if (legacy.error) return fail(toApiError(legacy.error));
      rows = legacy.rows.map((product) => ({
        slug: product.categorySlug,
        label: product.categoryName,
        brand: product.brand,
      }));
    }

    const categoryMap = new Map<string, { slug: string; label: string; count: number }>();
    const brandMap = new Map<string, { name: string; count: number }>();

    for (const row of rows) {
      if (row.slug) {
        const existing = categoryMap.get(row.slug);
        if (existing) existing.count += 1;
        else categoryMap.set(row.slug, { slug: row.slug, label: row.label?.trim() || row.slug, count: 1 });
      }
      const existingBrand = brandMap.get(row.brand);
      if (existingBrand) existingBrand.count += 1;
      else brandMap.set(row.brand, { name: row.brand, count: 1 });
    }

    return ok({
      categories: [...categoryMap.values()].sort((a, b) => a.label.localeCompare(b.label)),
      brands: [...brandMap.values()].sort((a, b) => a.name.localeCompare(b.name)),
      total: rows.length,
    });
  } catch (error) {
    return fail(toApiError(error));
  }
}

/** Category and brand options for the catalogue filters. Cached for 30 seconds. */
export const listPublicProductFacets = cachedApi<PublicProductFacets>(30_000, loadPublicProductFacets);

/** Throw an ApiError when a result holds an error. For callers that use try/catch. */
export function unwrap<T>(result: ApiResult<T>): T {
  if (result.error) throw result.error;
  return result.data;
}

export { ApiError };
