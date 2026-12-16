/**
 * Shop settings service.
 *
 * Settings are internal: every function requires an active row in
 * `public.admin_users`. The public website reads shop details from
 * `src/config/shop.ts`, not from this table.
 */
import {
  ApiError,
  fail,
  ok,
  toApiError,
  type ApiResult,
} from '@/lib/api';
import { getSupabaseClient } from '@/lib/supabase';
import type { JsonValue, ShopSettingRow } from '@/types/database';
import { requireAdmin } from './guard';

export interface ShopSetting {
  id: string;
  key: string;
  value: JsonValue;
  description: string;
  /** True when the public website can read this setting. */
  isPublic: boolean;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

const SETTING_COLUMNS = 'id, key, value, description, is_public, updated_by, created_at, updated_at';
const SETTING_KEY_PATTERN = /^[a-z0-9]+(_[a-z0-9]+)*$/;

function mapSettingRow(row: ShopSettingRow): ShopSetting {
  return {
    id: row.id,
    key: row.key,
    value: row.value,
    description: row.description ?? '',
    isPublic: Boolean(row.is_public),
    updatedBy: row.updated_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** All shop settings. Requires admin access. */
export async function listShopSettings(): Promise<ApiResult<ShopSetting[]>> {
  try {
    const client = getSupabaseClient();
    const admin = await requireAdmin(client);
    if (admin.error) return fail(admin.error);

    const { data, error } = await client
      .from('shop_settings')
      .select(SETTING_COLUMNS)
      .order('key', { ascending: true });

    if (error) return fail(toApiError(error));
    return ok(((data ?? []) as unknown as ShopSettingRow[]).map(mapSettingRow));
  } catch (error) {
    return fail(toApiError(error));
  }
}

/** One shop setting by key. Returns null when the key is not set. Requires admin access. */
export async function getShopSetting(key: string): Promise<ApiResult<ShopSetting | null>> {
  const cleanKey = key.trim();
  if (!cleanKey) return fail(new ApiError('validation', 'Setting key is required.'));

  try {
    const client = getSupabaseClient();
    const admin = await requireAdmin(client);
    if (admin.error) return fail(admin.error);

    const { data, error } = await client
      .from('shop_settings')
      .select(SETTING_COLUMNS)
      .eq('key', cleanKey)
      .maybeSingle();

    if (error) return fail(toApiError(error));
    return ok(data ? mapSettingRow(data as unknown as ShopSettingRow) : null);
  } catch (error) {
    return fail(toApiError(error));
  }
}

/** Create or replace a shop setting. Requires admin access. */
export async function saveShopSetting(
  key: string,
  value: JsonValue,
  description?: string,
  isPublic?: boolean,
): Promise<ApiResult<ShopSetting>> {
  const cleanKey = key.trim();
  if (!SETTING_KEY_PATTERN.test(cleanKey)) {
    return fail(
      new ApiError('validation', 'Setting key must use lowercase letters, numbers and single underscores.'),
    );
  }

  try {
    const client = getSupabaseClient();
    const admin = await requireAdmin(client);
    if (admin.error) return fail(admin.error);

    const row: { key: string; value: JsonValue; description?: string; is_public?: boolean } = {
      key: cleanKey,
      value,
    };
    if (description !== undefined) row.description = description.trim();
    if (isPublic !== undefined) row.is_public = isPublic;

    const { data, error } = await client
      .from('shop_settings')
      .upsert(row, { onConflict: 'key' })
      .select(SETTING_COLUMNS)
      .single();

    if (error) return fail(toApiError(error));
    return ok(mapSettingRow(data as unknown as ShopSettingRow));
  } catch (error) {
    return fail(toApiError(error));
  }
}
