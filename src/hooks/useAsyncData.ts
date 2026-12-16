import { useCallback, useEffect, useRef, useState } from 'react';
import type { DependencyList } from 'react';
import { toApiError, type ApiError, type ApiResult } from '@/lib/api';

export type AsyncDataState<T> =
  | { status: 'loading' }
  | { status: 'error'; error: ApiError }
  | { status: 'success'; data: T };

export interface AsyncDataResult<T> {
  state: AsyncDataState<T>;
  /** Run the service function again, for example from a retry button. */
  reload: () => void;
}

/**
 * Run a data service function from a component and expose loading, error and
 * success states. Late results from an earlier call are ignored.
 */
export function useAsyncData<T>(
  load: () => Promise<ApiResult<T>>,
  deps: DependencyList,
): AsyncDataResult<T> {
  const [state, setState] = useState<AsyncDataState<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    let active = true;
    setState({ status: 'loading' });

    loadRef
      .current()
      .then((result) => {
        if (!active) return;
        setState(
          result.error
            ? { status: 'error', error: result.error }
            : { status: 'success', data: result.data },
        );
      })
      .catch((error: unknown) => {
        if (active) setState({ status: 'error', error: toApiError(error) });
      });

    return () => {
      active = false;
    };
    // The caller passes the values that should trigger a reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  return { state, reload };
}
