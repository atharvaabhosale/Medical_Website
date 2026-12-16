/**
 * Supabase client and environment validation.
 *
 * The browser uses only VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
 * A service-role key or secret key is rejected and never sent to the client.
 */
import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ApiError } from '@/lib/api';
import type { Database } from '@/types/database';

export interface SupabaseEnv {
  url: string;
  anonKey: string;
}

export interface SupabaseConfig {
  configured: boolean;
  env: SupabaseEnv | null;
  /** Setup problems to show to the developer. Empty when configured. */
  errors: string[];
}

const PLACEHOLDER_KEY = /^(your[-_]|replace|changeme|example|<)/i;

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const decoded = Array.from(atob(padded))
      .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`)
      .join('');
    const payload: unknown = JSON.parse(decodeURIComponent(decoded));
    return typeof payload === 'object' && payload !== null ? (payload as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Validate the Supabase environment variables without creating a client. */
export function validateSupabaseEnv(source: Record<string, string | undefined>): SupabaseConfig {
  const errors: string[] = [];
  const rawUrl = source.VITE_SUPABASE_URL?.trim() ?? '';
  const rawKey = source.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

  let url = '';
  if (!rawUrl) {
    errors.push('VITE_SUPABASE_URL is missing.');
  } else {
    try {
      const parsed = new URL(rawUrl);
      const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
      if (!(parsed.protocol === 'https:' || (isLocal && parsed.protocol === 'http:'))) {
        errors.push('VITE_SUPABASE_URL must be an https:// address.');
      } else {
        url = `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
      }
    } catch {
      errors.push('VITE_SUPABASE_URL is not a valid URL.');
    }
  }

  let anonKey = '';
  if (!rawKey) {
    errors.push('VITE_SUPABASE_ANON_KEY is missing.');
  } else if (PLACEHOLDER_KEY.test(rawKey)) {
    errors.push('VITE_SUPABASE_ANON_KEY still holds a placeholder value.');
  } else if (rawKey.startsWith('sb_secret_')) {
    errors.push('VITE_SUPABASE_ANON_KEY holds a secret key. Use the anon or publishable key only.');
  } else if (rawKey.startsWith('sb_publishable_')) {
    anonKey = rawKey;
  } else {
    const payload = decodeJwtPayload(rawKey);
    if (!payload) {
      errors.push('VITE_SUPABASE_ANON_KEY is not a valid Supabase anon key.');
    } else if (payload.role === 'service_role') {
      errors.push(
        'VITE_SUPABASE_ANON_KEY holds a service-role key. Remove it from the app and use the anon key.',
      );
    } else if (payload.role !== 'anon') {
      errors.push('VITE_SUPABASE_ANON_KEY must be the anon (public) key.');
    } else {
      anonKey = rawKey;
    }
  }

  if (errors.length > 0 || !url || !anonKey) {
    return { configured: false, env: null, errors };
  }
  return { configured: true, env: { url, anonKey }, errors: [] };
}

const env = import.meta.env as Record<string, string | undefined>;

/** Result of checking the environment variables at startup. */
export const supabaseConfig: SupabaseConfig = validateSupabaseEnv(env);

/** True when the URL and anon key are present and valid. */
export const isSupabaseConfigured = supabaseConfig.configured;

/**
 * Shared typed Supabase client. It is null when the environment variables are
 * missing or invalid, so the app can show a clear setup message.
 */
export const supabase: SupabaseClient<Database> | null = supabaseConfig.env
  ? createClient<Database>(supabaseConfig.env.url, supabaseConfig.env.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/** Return the client, or throw an ApiError when Supabase is not configured. */
export function getSupabaseClient(): SupabaseClient<Database> {
  if (!supabase) {
    throw new ApiError(
      'config',
      supabaseConfig.errors[0] ?? 'Supabase is not configured. Add the environment variables first.',
    );
  }
  return supabase;
}
