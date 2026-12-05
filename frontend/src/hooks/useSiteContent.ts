import { useEffect, useState } from 'react';
import { CivicApi, formatApiError } from '../services/api';

interface SiteContentState<T> {
  content: T | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

export const useSiteContent = <T,>(key: string): SiteContentState<T> => {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<Omit<SiteContentState<T>, 'retry'>>({
    content: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;
    setState({ content: null, loading: true, error: null });

    CivicApi.getSiteContent<T>(key)
      .then((content) => {
        if (active) setState({ content, loading: false, error: null });
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error(`Failed to load site content '${key}':`, err);
        setState({ content: null, loading: false, error: formatApiError(err) });
      });

    return () => {
      active = false;
    };
  }, [key, attempt]);

  return { ...state, retry: () => setAttempt((current) => current + 1) };
};
