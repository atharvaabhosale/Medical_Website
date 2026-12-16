/**
 * Category service.
 *
 * Public functions read active (non-archived) categories only.
 * Admin functions require an active row in `public.admin_users`.
 */
import type { PostgrestError } from '@supabase/supabase-js';
import {
  ApiError,
  fail,
  isMissingSchemaError,
  ok,
  toApiError,
  type ApiResult,
} from '@/lib/api';
import { cachedApi } from '@/lib/cache';
import { getSampleCategoryList } from '@/lib/fixtures/categoryFixtures';
import { getSupabaseClient } from '@/lib/supabase';
import type { Database, CategoryRow } from '@/types/database';
import { requireAdmin } from './guard';

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  /** Icon key used by the website, for example "medicines". */
  icon: string;
  sortOrder: number;
}

export interface AdminCategory extends Category {
  isArchived: boolean;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryInput {
  slug: string;
  name: string;
  description?: string;
  icon?: string;
  sortOrder?: number;
}


const PUBLIC_CATEGORY_COLUMNS = 'id, slug, name, description, icon, sort_order';
const ADMIN_CATEGORY_COLUMNS =
  'id, slug, name, description, icon, sort_order, is_archived, archived_at, created_at, updated_at';

function mapCategoryRow(row: CategoryRow | (Omit<CategoryRow, 'is_archived' | 'archived_at' | 'updated_at'> & Partial<Pick<CategoryRow, 'is_archived' | 'archived_at' | 'updated_at'>>)): Category {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description ?? '',
    icon: row.icon || 'healthcare',
    sortOrder: row.sort_order ?? 0,
  };
}

function mapAdminCategoryRow(row: CategoryRow): AdminCategory {
  return {
    ...mapCategoryRow(row),
    isArchived: Boolean(row.is_archived),
    archivedAt: row.archived_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? row.created_at,
  };
}

function isLegacyFallback(error: PostgrestError | null): boolean {
  return error !== null && isMissingSchemaError(error);
}

/**
 * Set after the first "column not found" error so the legacy path runs
 * directly until the page is reloaded.
 */
let legacyCategoriesMode = false;

/* ---------- Public functions ---------- */

/** Active categories in display order. Cached for 60 seconds. */
async function loadPublicCategories(): Promise<ApiResult<Category[]>> {
  try {
    const client = getSupabaseClient();

    if (!legacyCategoriesMode) {
      const { data, error } = await client
        .from('categories')
        .select(PUBLIC_CATEGORY_COLUMNS)
        .eq('is_archived', false)
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true });

      if (!error) {
        return ok(((data ?? []) as unknown as CategoryRow[]).map(mapCategoryRow));
      }

      if (!isLegacyFallback(error)) return fail(toApiError(error));
      legacyCategoriesMode = true;
    }

    // Temporary legacy path: the categories table has no is_archived column yet.
    const { data: legacyData, error: legacyError } = await client
      .from('categories')
      .select(PUBLIC_CATEGORY_COLUMNS)
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true });

    if (legacyError) return fail(toApiError(legacyError));
    return ok(((legacyData ?? []) as unknown as CategoryRow[]).map(mapCategoryRow));
  } catch (error) {
    return fail(toApiError(error));
  }
}

export const listPublicCategories = cachedApi<Category[]>(60_000, loadPublicCategories);

/** One active category by slug. Returns null when it is archived or not found. */
export async function getPublicCategoryBySlug(slug: string): Promise<ApiResult<Category | null>> {
  const cleanSlug = slug.trim();
  if (!cleanSlug) return ok(null);

  const result = await listPublicCategories();
  if (result.error) return result;
  return ok(result.data.find((category) => category.slug === cleanSlug) ?? null);
}

/* ---------- Admin functions ---------- */

/** All categories, including archived ones. Requires admin access. */
export async function listAdminCategories(): Promise<ApiResult<AdminCategory[]>> {
  try {
    const client = getSupabaseClient();
    const admin = await requireAdmin(client);
    if (admin.error) return fail(admin.error);

    const { data, error } = await client
      .from('categories')
      .select(ADMIN_CATEGORY_COLUMNS)
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true });

    if (error) return fail(toApiError(error));
    return ok(((data ?? []) as unknown as CategoryRow[]).map(mapAdminCategoryRow));
  } catch (error) {
    return fail(toApiError(error));
  }
}

function validateCategoryInput(input: CategoryInput): string | null {
  const slug = input.slug.trim();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    return 'Slug must use lowercase letters, numbers and single hyphens.';
  }
  if (!input.name.trim()) return 'Category name is required.';
  if (input.sortOrder !== undefined && !Number.isInteger(input.sortOrder)) {
    return 'Sort order must be a whole number.';
  }
  return null;
}

/** Create a category. Requires admin access. */
export async function createAdminCategory(input: CategoryInput): Promise<ApiResult<AdminCategory>> {
  const problem = validateCategoryInput(input);
  if (problem) return fail(new ApiError('validation', problem));

  try {
    const client = getSupabaseClient();
    const admin = await requireAdmin(client);
    if (admin.error) return fail(admin.error);

    const { data, error } = await client
      .from('categories')
      .insert({
        slug: input.slug.trim(),
        name: input.name.trim(),
        description: input.description?.trim() ?? '',
        icon: input.icon?.trim() || 'healthcare',
        sort_order: input.sortOrder ?? 0,
      })
      .select(ADMIN_CATEGORY_COLUMNS)
      .single();

    if (error) return fail(toApiError(error));
    return ok(mapAdminCategoryRow(data as unknown as CategoryRow));
  } catch (error) {
    return fail(toApiError(error));
  }
}

/** Update a category. Requires admin access. */
export async function updateAdminCategory(
  id: string,
  input: Partial<CategoryInput>,
): Promise<ApiResult<AdminCategory>> {
  if (input.slug !== undefined || input.name !== undefined || input.sortOrder !== undefined) {
    const problem = validateCategoryInput({
      slug: input.slug ?? 'valid-slug',
      name: input.name ?? 'name',
      sortOrder: input.sortOrder,
    });
    if (problem) return fail(new ApiError('validation', problem));
  }

  try {
    const client = getSupabaseClient();
    const admin = await requireAdmin(client);
    if (admin.error) return fail(admin.error);

    const patch: Database['public']['Tables']['categories']['Update'] = {};
    if (input.slug !== undefined) patch.slug = input.slug.trim();
    if (input.name !== undefined) patch.name = input.name.trim();
    if (input.description !== undefined) patch.description = input.description.trim();
    if (input.icon !== undefined) patch.icon = input.icon.trim() || 'healthcare';
    if (input.sortOrder !== undefined) patch.sort_order = input.sortOrder;

    const { data, error } = await client
      .from('categories')
      .update(patch)
      .eq('id', id)
      .select(ADMIN_CATEGORY_COLUMNS)
      .single();

    if (error) return fail(toApiError(error));
    return ok(mapAdminCategoryRow(data as unknown as CategoryRow));
  } catch (error) {
    return fail(toApiError(error));
  }
}

/** Archive or restore a category. Archived categories leave the public website. */
export async function setAdminCategoryArchived(
  id: string,
  archived: boolean,
): Promise<ApiResult<AdminCategory>> {
  try {
    const client = getSupabaseClient();
    const admin = await requireAdmin(client);
    if (admin.error) return fail(admin.error);

    const { data, error } = await client
      .from('categories')
      .update({
        is_archived: archived,
        archived_at: archived ? new Date().toISOString() : null,
      })
      .eq('id', id)
      .select(ADMIN_CATEGORY_COLUMNS)
      .single();

    if (error) return fail(toApiError(error));
    return ok(mapAdminCategoryRow(data as unknown as CategoryRow));
  } catch (error) {
    return fail(toApiError(error));
  }
}

/* ---------- Category management page loader ---------- */

export interface AdminCategoryWithCount extends AdminCategory {
  /** Number of products linked to this category, including archived products. */
  productCount: number;
}

export interface AdminCategoryListData {
  categories: AdminCategoryWithCount[];
  /** True when the data comes from development fixtures, not the database. */
  isSampleData: boolean;
}

/**
 * Categories with their product counts. Uses the live database first. In
 * development builds, when the new database schema is not applied yet, it
 * returns isolated sample data with `isSampleData: true` so the page can show
 * a clear notice.
 */
export async function loadAdminCategoriesWithCounts(): Promise<ApiResult<AdminCategoryListData>> {
  const categoriesResult = await listAdminCategories();
  if (categoriesResult.error) {
    if (import.meta.env.DEV && categoriesResult.error.code === 'schema') {
      return ok({ categories: getSampleCategoryList(), isSampleData: true });
    }
    return categoriesResult;
  }

  try {
    const client = getSupabaseClient();
    const { data, error } = await client.from('products').select('category_id');
    if (error) {
      if (import.meta.env.DEV && isMissingSchemaError(error)) {
        return ok({ categories: getSampleCategoryList(), isSampleData: true });
      }
      return fail(toApiError(error));
    }

    const counts = new Map<string, number>();
    for (const row of (data ?? []) as { category_id: string | null }[]) {
      if (!row.category_id) continue;
      counts.set(row.category_id, (counts.get(row.category_id) ?? 0) + 1);
    }

    return ok({
      categories: categoriesResult.data.map((category) => ({
        ...category,
        productCount: counts.get(category.id) ?? 0,
      })),
      isSampleData: false,
    });
  } catch (error) {
    return fail(toApiError(error));
  }
}
