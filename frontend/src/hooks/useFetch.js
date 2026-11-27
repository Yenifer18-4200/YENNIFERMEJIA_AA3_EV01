/** Custom hook that loads data from the API and tracks the loading and error states. */
import { useCallback, useEffect, useState } from 'react';

/**
 * @param {() => Promise<any>} fetcher - Function that returns a promise with the data.
 * @param {Array} [dependencies] - Values that, when they change, load the data again.
 * @returns {{ data: any, loading: boolean, error: string | null, reload: () => void }}
 */
export default function useFetch(fetcher, dependencies = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    // "cancelled" avoids updating the state if the component was removed meanwhile.
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetcher()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencies, reloadCount]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  return { data, loading, error, reload };
}
