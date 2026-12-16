/**
 * Shared result types, error mapping and pagination helpers for data services.
 *
 * Service functions never throw. They return an `ApiResult`: either
 * `{ data, error: null }` or `{ data: null, error: ApiError }`.
 */

export type ApiErrorCode =
  | 'config'
  | 'schema'
  | 'auth'
  | 'forbidden'
  | 'not_found'
  | 'validation'
  | 'conflict'
  | 'network'
  | 'server'
  | 'unknown';

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status?: number;

  constructor(code: ApiErrorCode, message: string, options?: { status?: number; cause?: unknown }) {
    super(message, { cause: options?.cause });
    this.name = 'ApiError';
    this.code = code;
    this.status = options?.status;
  }
}

export type ApiResult<T> = { data: T; error: null } | { data: null; error: ApiError };

export function ok<T>(data: T): ApiResult<T> {
  return { data, error: null };
}

export function fail<T = never>(error: ApiError): ApiResult<T> {
  return { data: null, error };
}

/** Human-readable message for an unknown error value. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string' && error) return error;
  return 'Something went wrong. Please try again.';
}

interface DatabaseErrorLike {
  code?: string | null;
  message?: string | null;
  details?: string | null;
  hint?: string | null;
  status?: number | null;
}

function isDatabaseErrorLike(value: unknown): value is DatabaseErrorLike {
  return typeof value === 'object' && value !== null && 'message' in value;
}

function isNetworkMessage(message: string): boolean {
  return /failed to fetch|fetch failed|networkerror|network request failed|load failed/i.test(message);
}

/**
 * Map a Supabase, network or unknown error to an ApiError with a clear message.
 * Raw database details are not shown to visitors.
 */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (isDatabaseErrorLike(error)) {
    const code = error.code ?? '';
    const message = error.message ?? '';
    const status = error.status ?? undefined;

    if (status === 401) return new ApiError('auth', 'Your session has expired. Sign in again.', { status });
    if (status === 403) return new ApiError('forbidden', 'You do not have access to this data.', { status });

    switch (code) {
      case '23505':
        return new ApiError('conflict', 'A record with the same unique value already exists.', { status });
      case '23503':
        return new ApiError('validation', 'This change refers to a record that does not exist.', { status });
      case '23514':
        return new ApiError('validation', 'The value breaks a data rule. Check the form and try again.', {
          status,
        });
      case '42501':
        return new ApiError('forbidden', 'You do not have permission to do this.', { status });
      case 'PGRST116':
        return new ApiError('not_found', 'The record was not found.', { status });
      case 'PGRST301':
      case 'PGRST302':
        return new ApiError('auth', 'Your session has expired. Sign in again.', { status });
      case '42P01':
      case '42703':
      case 'PGRST204':
      case 'PGRST205':
        return new ApiError(
          'schema',
          'The database setup is not complete. Apply the SQL files in supabase/migrations/.',
          { status },
        );
    }

    if (isNetworkMessage(message)) {
      return new ApiError('network', 'Could not reach the server. Check your connection and try again.', {
        status,
      });
    }
    if (status !== undefined && status >= 500) {
      return new ApiError('server', 'The server could not complete the request. Try again later.', { status });
    }
    return new ApiError('server', message || 'The database request failed.', { status });
  }

  if (error instanceof Error) {
    if (isNetworkMessage(error.message)) {
      return new ApiError('network', 'Could not reach the server. Check your connection and try again.', {
        cause: error,
      });
    }
    return new ApiError('unknown', error.message || 'Something went wrong. Please try again.', { cause: error });
  }

  return new ApiError('unknown', 'Something went wrong. Please try again.');
}

/**
 * True when the error means the database is missing a table or a column.
 * Used only by the temporary legacy read path for the public catalogue.
 */
export function isMissingSchemaError(error: unknown): boolean {
  if (!isDatabaseErrorLike(error)) return false;
  const code = error.code ?? '';
  const message = error.message ?? '';
  return (
    ['42P01', '42703', 'PGRST204', 'PGRST205'].includes(code) ||
    /schema cache|does not exist/i.test(message)
  );
}

/* ---------- Pagination ---------- */

export interface PageRequest {
  /** 1-based page number. Defaults to 1. */
  page?: number;
  /** Items per page. Defaults to DEFAULT_PAGE_SIZE. */
  pageSize?: number;
}

export interface PageParams {
  page: number;
  pageSize: number;
  /** First row index, inclusive. */
  from: number;
  /** Last row index, inclusive. */
  to: number;
}

export interface PageResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 50;

/** Clean a page request and calculate the Supabase `.range(from, to)` bounds. */
export function normalizePage(request: PageRequest = {}): PageParams {
  const rawPage = Number(request.page);
  const rawSize = Number(request.pageSize);
  const page = Number.isFinite(rawPage) ? Math.max(1, Math.floor(rawPage)) : 1;
  const pageSize = Number.isFinite(rawSize)
    ? Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(rawSize)))
    : DEFAULT_PAGE_SIZE;
  const from = (page - 1) * pageSize;
  return { page, pageSize, from, to: from + pageSize - 1 };
}

/** Build a page result from the items of one page and the total row count. */
export function buildPage<T>(items: T[], totalItems: number, page: number, pageSize: number): PageResult<T> {
  const total = Math.max(0, totalItems);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return {
    items,
    page,
    pageSize,
    totalItems: total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}
