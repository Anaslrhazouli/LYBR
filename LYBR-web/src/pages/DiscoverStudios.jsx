import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import StudioCard from '../components/StudioCard';
import SearchFilters from '../components/SearchFilters';
import { apiClient } from '../lib/apiClient';

const fetchStudios = async (filters) => {
  const params = new URLSearchParams();
  
  if (filters.search) params.append('search', filters.search);
  if (filters.city) params.append('city', filters.city);
  if (filters.minPrice) params.append('minPrice', filters.minPrice);
  if (filters.maxPrice) params.append('maxPrice', filters.maxPrice);
  if (filters.equipments?.length) {
    // Send each equipment as separate param for proper array parsing
    filters.equipments.forEach(eq => params.append('equipments', eq));
  }
  
  const query = params.toString();
  const { data } = await apiClient.get(`/studios${query ? `?${query}` : ''}`);
  return data;
};

function DiscoverStudios() {
  const { t } = useTranslation();
  const [filters, setFilters] = useState({
    search: '',
    city: '',
    minPrice: '',
    maxPrice: '',
    equipments: [],
  });

  // Create a stable query key from filters
  const queryKey = useMemo(() => {
    return ['studios', {
      search: filters.search,
      city: filters.city,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      equipments: filters.equipments?.join(',') || '',
    }];
  }, [filters.search, filters.city, filters.minPrice, filters.maxPrice, filters.equipments]);

  const { data = [], isLoading, isFetching } = useQuery({
    queryKey,
    queryFn: () => fetchStudios(filters),
    keepPreviousData: true, // Keep showing old results while fetching new ones
  });

  return (
    <section className="animate-fade-up space-y-8">
      <header>
        <h1 className="font-display text-4xl text-dark">{t('discover.title')}</h1>
        <p className="text-muted mt-1">{t('discover.subtitle')}</p>
      </header>

      <SearchFilters filters={filters} onFiltersChange={setFilters} />

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-muted">
          <span className="font-display text-2xl text-dark">LYBR</span>
          <span className="text-xs uppercase tracking-widest animate-pulse">
            {t('discover.loadingStudios')}
          </span>
        </div>
      ) : !data.length ? (
        <div className="text-center py-16 space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-dark/5 flex items-center justify-center">
            <svg className="w-8 h-8 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <h2 className="font-display text-2xl text-dark">{t('discover.noStudiosFound')}</h2>
          <p className="text-muted max-w-md mx-auto">
            {t('discover.noStudiosHint')}
          </p>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <p className="text-sm text-muted">
              {t('discover.studiosFound', { count: data.length })}
            </p>
            {isFetching && (
              <span className="text-xs text-primary animate-pulse">{t('discover.updating')}</span>
            )}
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {data.map((studio, index) => (
              <StudioCard
                key={studio.id}
                studio={studio}
                className={`animate-fade-up delay-${Math.min(index + 1, 5)}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default DiscoverStudios;
