/**
 * Public shop settings service.
 *
 * Reads only the `public_shop_settings` view (settings with is_public = true).
 * Values are cached in memory so the homepage and catalogue share one request
 * per visit. Unknown or invalid values fall back to safe defaults.
 *
 * Until `supabase/migrations/0004_public_shop_settings.sql` is applied, the
 * view does not exist. The service then returns the defaults.
 */
import {
  fail,
  isMissingSchemaError,
  ok,
  toApiError,
  type ApiResult,
} from '@/lib/api';
import { cachedApi } from '@/lib/cache';
import { getSupabaseClient } from '@/lib/supabase';
import type { PublicShopSettingRow } from '@/types/database';

export interface PublicShopSettings {
  /** Products shown on one catalogue page (4 to 24). */
  cataloguePageSize: number;
  /** Products shown in the homepage featured section (1 to 12). */
  featuredProductsLimit: number;
}

export const DEFAULT_PUBLIC_SHOP_SETTINGS: PublicShopSettings = {
  cataloguePageSize: 8,
  featuredProductsLimit: 8,
};

const CATALOGUE_PAGE_SIZE_MIN = 4;
const CATALOGUE_PAGE_SIZE_MAX = 24;
const FEATURED_LIMIT_MIN = 1;
const FEATURED_LIMIT_MAX = 12;

function readInteger(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = typeof value === 'string' ? Number(value) : value;
  if (typeof parsed !== 'number' || !Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(parsed)));
}

/** Convert view rows to typed settings, using defaults for missing or bad values. */
export function parsePublicShopSettings(rows: { key: string; value: unknown }[]): PublicShopSettings {
  const byKey = new Map<string, unknown>();
  for (const row of rows) byKey.set(row.key, row.value);

  return {
    cataloguePageSize: readInteger(
      byKey.get('catalogue_page_size'),
      DEFAULT_PUBLIC_SHOP_SETTINGS.cataloguePageSize,
      CATALOGUE_PAGE_SIZE_MIN,
      CATALOGUE_PAGE_SIZE_MAX,
    ),
    featuredProductsLimit: readInteger(
      byKey.get('featured_products_limit'),
      DEFAULT_PUBLIC_SHOP_SETTINGS.featuredProductsLimit,
      FEATURED_LIMIT_MIN,
      FEATURED_LIMIT_MAX,
    ),
  };
}

async function loadPublicShopSettings(): Promise<ApiResult<PublicShopSettings>> {
  try {
    const client = getSupabaseClient();

    const { data, error } = await client.from('public_shop_settings').select('key, value');

    if (error) {
      if (isMissingSchemaError(error)) return ok({ ...DEFAULT_PUBLIC_SHOP_SETTINGS });
      return fail(toApiError(error));
    }

    return ok(parsePublicShopSettings((data ?? []) as unknown as PublicShopSettingRow[]));
  } catch (error) {
    return fail(toApiError(error));
  }
}

/** Public shop settings, cached for 60 seconds. Never throws. */
export const getPublicShopSettings = cachedApi<PublicShopSettings>(60_000, loadPublicShopSettings);
