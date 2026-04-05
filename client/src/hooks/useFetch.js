// src/hooks/useFetch.js
import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';

export function useFetch(url, options = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const maxRetries = options.maxRetries || 0;
  const showToastOnError = options.showToastOnError !== false;
  const abortControllerRef = useRef(null);

  const fetchData = useCallback(async () => {
    if (!url) return;

    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new abort controller
    abortControllerRef.current = new AbortController();

    setLoading(true);
    setError(null);

    try {
      const response = await api.get(url, {
        signal: abortControllerRef.current.signal,
        ...options.config
      });
      setData(response.data);
      setRetryCount(0); // Reset retry count on success
      return response.data;
    } catch (err) {
      if (err.name === 'AbortError' || err.name === 'CanceledError') {
        // Request was cancelled, don't update state
        return;
      }

      const errorMessage = err.response?.data?.message || err.message || 'Failed to fetch data';
      setError(errorMessage);

      // Auto-retry logic
      if (retryCount < maxRetries && err.response?.status >= 500) {
        const retryDelay = Math.min(1000 * Math.pow(2, retryCount), 10000); // Exponential backoff, max 10s
        setTimeout(() => {
          setRetryCount(prev => prev + 1);
        }, retryDelay);
      } else if (showToastOnError) {
        toast.error(errorMessage);
      }

      throw err;
    } finally {
      setLoading(false);
    }
  }, [url, retryCount, maxRetries, showToastOnError, options.config]);

  useEffect(() => {
    if (!options.skip) {
      fetchData();
    }

    // Cleanup function
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchData, options.skip]);

  useEffect(() => {
    if (options.skip) return;

    const handleDataUpdated = () => {
      fetchData();
    };

    window.addEventListener('hostilerz:data-updated', handleDataUpdated);
    return () => {
      window.removeEventListener('hostilerz:data-updated', handleDataUpdated);
    };
  }, [fetchData, options.skip]);

  const refetch = useCallback(() => {
    setRetryCount(0);
    return fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch, isRetrying: retryCount > 0 };
}

export default useFetch;
