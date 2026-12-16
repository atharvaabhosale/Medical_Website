/**
 * Admin authorisation check for service functions.
 *
 * A signed-in Supabase user is not enough. The user needs an active row in
 * `public.admin_users`. Row Level Security enforces the same rule in the
 * database, so this check gives a clear error before a request is sent.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { ApiError, fail, ok, toApiError, type ApiResult } from '@/lib/api';
import type { AdminRole, Database } from '@/types/database';

export interface AdminIdentity {
  userId: string;
  email: string;
  fullName: string;
  role: AdminRole;
}

type Client = SupabaseClient<Database>;

/** Return the signed-in admin, or an ApiError when access is not allowed. */
export async function requireAdmin(client: Client): Promise<ApiResult<AdminIdentity>> {
  try {
    const {
      data: { user },
      error: userError,
    } = await client.auth.getUser();

    if (userError || !user) {
      return fail(new ApiError('auth', 'Sign in with your admin account to continue.'));
    }

    const { data, error } = await client
      .from('admin_users')
      .select('user_id, email, full_name, role, is_active')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) return fail(toApiError(error));

    const row = data as { user_id: string; email: string; full_name: string; role: AdminRole; is_active: boolean } | null;
    if (!row || !row.is_active) {
      return fail(
        new ApiError(
          'forbidden',
          'This account does not have admin access. Add the account to public.admin_users in Supabase (see supabase/README.md) or ask the shop owner.',
        ),
      );
    }

    return ok({
      userId: row.user_id,
      email: row.email || user.email || '',
      fullName: row.full_name,
      role: row.role,
    });
  } catch (error) {
    return fail(toApiError(error));
  }
}
