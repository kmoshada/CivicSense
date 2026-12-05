import { useEffect, useState } from 'react';
import { CivicApi, formatApiError } from '../services/api';

interface SiteContentState<T> {
  content: T | null;
  loading: boolean;
  error: string | null;
}

export const useSiteContent = <T,>(key: string): SiteContentState<T> => {
  const [state, setState] = useState<SiteContentState<T>>({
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
  }, [key]);

  return state;
};
