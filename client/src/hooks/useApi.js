import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';

export function useApi(path, { enabled = true } = {}) {
  const [state, setState] = useState({
    data: null,
    loading: enabled,
    error: null,
  });
  const [reloadKey, setReloadKey] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    if (!enabled) {
      setState((current) => ({ ...current, loading: false }));
      return undefined;
    }

    const controller = new AbortController();
    const currentRequest = ++requestId.current;

    setState((current) => ({ ...current, loading: true, error: null }));

    api
      .get(path, { signal: controller.signal })
      .then((data) => {
        if (currentRequest !== requestId.current) return;
        setState({ data, loading: false, error: null });
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return;
        if (currentRequest !== requestId.current) return;
        setState({ data: null, loading: false, error });
      });

    return () => controller.abort();
  }, [path, enabled, reloadKey]);

  const refetch = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  return { ...state, refetch };
}
