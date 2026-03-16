import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import StudioCard from '../components/StudioCard';
import SearchFilters from '../components/SearchFilters';
import SaveToListModal from '../components/SaveToListModal';
import { Search, MapLocationDot, ArrowRight } from '../components/icons';
import { apiClient } from '../lib/apiClient';
import { StudioCardSkeleton } from '../components/ui';
import { useFilterParams } from '../hooks/useFilterParams';
import { useFavorites } from '../hooks/useFavorites';
import { useAuth } from '../context/AuthContext';
import mapBg from '../assets/map.jpg';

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
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useFilterParams();
  const [saveToListStudioId, setSaveToListStudioId] = useState(null);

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

  const { data: rawData = [], isLoading, isFetching } = useQuery({
    queryKey,
    queryFn: () => fetchStudios(filters),
    keepPreviousData: true,
  });

  // Client-side rating filter + sort (slots first, then by rating)
  const data = useMemo(() => {
    let filtered = rawData;
    if (filters.minRating) {
      filtered = filtered.filter((s) => {
        const avg = s.reviews?.length
          ? s.reviews.reduce((sum, r) => sum + r.rating, 0) / s.reviews.length
          : 0;
        return avg >= filters.minRating;
      });
    }
    return [...filtered].sort((a, b) => {
      const aSlots = a.slots?.filter((s) => !s.isBooked).length || 0;
      const bSlots = b.slots?.filter((s) => !s.isBooked).length || 0;
      const aHasSlots = aSlots > 0 ? 1 : 0;
      const bHasSlots = bSlots > 0 ? 1 : 0;
      if (bHasSlots !== aHasSlots) return bHasSlots - aHasSlots;
      const aAvg = a.reviews?.length
        ? a.reviews.reduce((sum, r) => sum + r.rating, 0) / a.reviews.length
        : 0;
      const bAvg = b.reviews?.length
        ? b.reviews.reduce((sum, r) => sum + r.rating, 0) / b.reviews.length
        : 0;
      return bAvg - aAvg;
    });
  }, [rawData, filters.minRating]);

  const studioIds = useMemo(() => data.map((s) => s.id), [data]);
  const { isFavorited, getListIcon, toggleFavorite, removeFromList } = useFavorites(studioIds);

  return (
    <section className="animate-fade-up space-y-8">
      <header>
        <h1 className="font-display text-4xl text-dark">{t('discover.title')}</h1>
        <p className="text-muted mt-1">{t('discover.subtitle')}</p>
      </header>

      <SearchFilters filters={filters} onFiltersChange={setFilters} />

      {/* Map CTA */}
      <Link
        to={`/map${searchParams.toString() ? `?${searchParams.toString()}` : ''}`}
        className="group block rounded-2xl overflow-hidden relative h-28 md:h-32 hover:shadow-xl hover:shadow-dark/20 transition-shadow"
      >
        {/* Map background — visible on the right half */}
        <img
          src={mapBg}
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        {/* Overlay: solid dark left → transparent right so map peeks through */}
        <div className="absolute inset-0 bg-gradient-to-r from-dark from-35% via-dark/80 via-60% to-dark/20" />

        {/* Content row */}
        <div className="relative h-full flex items-center justify-between px-5 md:px-7">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-primary flex items-center justify-center shrink-0">
              <MapLocationDot className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-white font-semibold text-sm md:text-base tracking-tight">
                {t('map.mapPreviewTitle', 'Explore the Map')}
              </h3>
              <p className="text-white/50 text-[11px] md:text-xs mt-0.5">
                {t('map.mapPreviewDesc', 'Discover studios near you on an interactive map')}
              </p>
            </div>
          </div>

          <div className="w-8 h-8 rounded-full bg-dark flex items-center justify-center shrink-0 group-hover:bg-primary transition-colors">
            <ArrowRight className="w-3.5 h-3.5 text-white" />
          </div>
        </div>
      </Link>

      {isLoading ? (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <StudioCardSkeleton key={i} />
          ))}
        </div>
      ) : !data.length ? (
        <div className="text-center py-16 space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-dark/5 flex items-center justify-center">
            <Search className="w-8 h-8 text-muted" />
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
                isFavorited={user ? isFavorited(studio.id) : false}
                listIcon={user ? getListIcon(studio.id) : null}
                onToggleFavorite={user ? toggleFavorite : null}
                onRemoveFromList={user ? removeFromList : null}
                onSaveToList={user ? setSaveToListStudioId : null}
                className={`animate-fade-up delay-${Math.min(index + 1, 5)}`}
              />
            ))}
          </div>
        </>
      )}

      {user && (
        <SaveToListModal
          isOpen={!!saveToListStudioId}
          onClose={() => setSaveToListStudioId(null)}
          studioId={saveToListStudioId}
        />
      )}
    </section>
  );
}

export default DiscoverStudios;
