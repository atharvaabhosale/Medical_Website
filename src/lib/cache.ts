import type { ApiResult } from '@/lib/api';

/**
 * Wrap a read-only service function with a small in-memory cache.
 *
 * - A successful result is reused for `ttlMs` milliseconds.
 * - Calls made while a request is in flight share the same request.
 * - Errors are never cached, so a retry sends a new request.
 * - After an admin change, `notifyCatalogueChanged` marks the cache as stale
 *   in every open tab, so the customer catalogue loads fresh data.
 */
export type CachedApi<T> = (() => Promise<ApiResult<T>>) & {
  /** Drop the cached value in this tab. */
  invalidate: () => void;
};

const CHANGE_KEY = 'catalogue-changed-at';

/** Mark cached catalogue reads as stale in every open browser tab. */
export function notifyCatalogueChanged(): void {
  try {
    window.localStorage.setItem(CHANGE_KEY, String(Date.now()));
  } catch {
    // Storage can be blocked. The cache still refreshes after its time limit.
  }
}

function getCatalogueVersion(): number {
  try {
    const value = Number(window.localStorage.getItem(CHANGE_KEY));
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
}

export function cachedApi<T>(
  ttlMs: number,
  load: () => Promise<ApiResult<T>>,
): CachedApi<T> {
  let entry: { data: T; expiresAt: number; version: number } | null = null;
  let inflight: Promise<ApiResult<T>> | null = null;

  const call = (() => {
    const version = getCatalogueVersion();
    if (entry && entry.expiresAt > Date.now() && entry.version === version) {
      return Promise.resolve({ data: entry.data, error: null } as ApiResult<T>);
    }
    if (!inflight) {
      inflight = load().then(
        (result) => {
          inflight = null;
          if (!result.error) {
            entry = { data: result.data, expiresAt: Date.now() + ttlMs, version: getCatalogueVersion() };
          }
          return result;
        },
        (error: unknown) => {
          inflight = null;
          throw error;
        },
      );
    }
    return inflight;
  }) as CachedApi<T>;

  call.invalidate = () => {
    entry = null;
  };
  return call;
}
