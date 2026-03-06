import { useSearchParams } from 'react-router-dom';
import { useCallback, useMemo } from 'react';

const SCALAR_KEYS = ['search', 'city', 'minPrice', 'maxPrice', 'minRating'];
const ARRAY_KEYS = ['equipments'];

const DEFAULT_FILTERS = {
  search: '',
  city: '',
  minPrice: '',
  maxPrice: '',
  equipments: [],
  minRating: '',
};

/**
 * Syncs filter state with URL search params.
 * @param {string[]} preserveKeys - Non-filter URL params to preserve (e.g., ['studio'])
 */
export function useFilterParams(preserveKeys = []) {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => {
    const f = { ...DEFAULT_FILTERS };
    for (const key of SCALAR_KEYS) {
      const val = searchParams.get(key);
      if (val) f[key] = key === 'minRating' ? parseFloat(val) : val;
    }
    for (const key of ARRAY_KEYS) {
      const vals = searchParams.getAll(key);
      if (vals.length) f[key] = vals;
    }
    return f;
  }, [searchParams]);

  const setFilters = useCallback((newFilters) => {
    const params = new URLSearchParams();
    // Preserve non-filter keys
    for (const key of preserveKeys) {
      const val = searchParams.get(key);
      if (val) params.set(key, val);
    }
    // Set scalar filter params
    for (const key of SCALAR_KEYS) {
      const val = newFilters[key];
      if (val !== '' && val !== undefined && val !== null) {
        params.set(key, String(val));
      }
    }
    // Set array filter params
    for (const key of ARRAY_KEYS) {
      const vals = newFilters[key];
      if (vals?.length) {
        vals.forEach((v) => params.append(key, v));
      }
    }
    setSearchParams(params, { replace: true });
  }, [searchParams, setSearchParams, preserveKeys]);

  return [filters, setFilters];
}
