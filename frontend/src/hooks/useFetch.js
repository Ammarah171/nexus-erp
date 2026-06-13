import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Generic data-fetching hook.
 *
 * @param {() => Promise<any>} fetchFn   An api/* function to call
 * @param {any[]}              deps      Re-fetch when these change (like useEffect)
 *
 * Returns { data, loading, error, refetch }
 *
 * Usage:
 *   const { data: employees, loading, error, refetch } =
 *     useFetch(() => getEmployees({ dept: 'Engineering' }), []);
 *
 *   // Manually trigger a reload after a mutation:
 *   await createEmployee(payload);
 *   refetch();
 */
export function useFetch(fetchFn, deps = []) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  // Keep a stable ref to fetchFn so we don't need it in deps
  const fnRef = useRef(fetchFn);
  fnRef.current = fetchFn;

  const execute = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fnRef.current();
      setData(result);
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Unknown error');
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => { execute(); }, [execute]);

  return { data, loading, error, refetch: execute };
}