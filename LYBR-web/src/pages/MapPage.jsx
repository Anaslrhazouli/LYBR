import { useState, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { MapContainer } from '../components/map';
import SearchFilters from '../components/SearchFilters';
import { ArrowLeft, Filter, Xmark, Search } from '../components/icons';
import { apiClient } from '../lib/apiClient';
import { useFilterParams } from '../hooks/useFilterParams';

const fetchStudios = async (filters) => {
  const params = new URLSearchParams();
  if (filters.search) params.append('search', filters.search);
  if (filters.city) params.append('city', filters.city);
  if (filters.minPrice) params.append('minPrice', filters.minPrice);
  if (filters.maxPrice) params.append('maxPrice', filters.maxPrice);
  if (filters.equipments?.length) {
    filters.equipments.forEach((eq) => params.append('equipments', eq));
  }
  const query = params.toString();
  const { data } = await apiClient.get(`/studios${query ? `?${query}` : ''}`);
  return data;
};

function MapPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialStudioId = searchParams.get('studio');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useFilterParams(['studio']);

  const queryKey = useMemo(
    () => [
      'studios',
      {
        search: filters.search,
        city: filters.city,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
        equipments: filters.equipments?.join(',') || '',
      },
    ],
    [filters.search, filters.city, filters.minPrice, filters.maxPrice, filters.equipments]
  );

  const { data: studios = [], isLoading } = useQuery({
    queryKey,
    queryFn: () => fetchStudios(filters),
    keepPreviousData: true,
  });

  // Client-side rating filter (not supported by backend)
  const filteredStudios = useMemo(() => {
    if (!filters.minRating) return studios;
    return studios.filter((s) => {
      const avg = s.reviews?.length
        ? s.reviews.reduce((sum, r) => sum + r.rating, 0) / s.reviews.length
        : 0;
      return avg >= filters.minRating;
    });
  }, [studios, filters.minRating]);

  const hasActiveFilters =
    filters.search ||
    filters.city ||
    filters.minPrice ||
    filters.maxPrice ||
    filters.equipments?.length > 0 ||
    filters.minRating;

  const studiosWithLocation = filteredStudios.filter(
    (s) => s.location && (s.location.lat || s.location.latitude)
  );

  const discoverUrl = `/discover${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;

  return (
    <div className="fixed inset-0 z-[60] bg-surface">
      {/* Map fills entire screen */}
      <MapContainer
        studios={studiosWithLocation}
        onNavigate={(path) => navigate(path)}
        initialSelectedId={initialStudioId}
      />

      {/* Top bar — solid white container, always visible */}
      <div className="absolute top-0 left-0 right-0 z-40">
        <div className="bg-white/80 backdrop-blur-xl border-b border-dark/5 shadow-sm">
          <div className="flex items-center justify-between px-4 py-3 md:px-6">
            {/* Back button + Title */}
            <div className="flex items-center gap-3">
              <Link
                to={discoverUrl}
                className="w-9 h-9 rounded-full bg-dark/5 border border-dark/10 flex items-center justify-center text-dark hover:bg-dark/10 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </Link>
              <div>
                <h1 className="text-dark font-display text-base md:text-lg leading-tight">
                  {t('map.title', 'Studios à proximité')}
                </h1>
                <p className="text-muted text-[11px]">
                  {studiosWithLocation.length} {t('map.studiosOnMap', 'studios sur la carte')}
                </p>
              </div>
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-2">
              {/* List view link */}
              <Link
                to={discoverUrl}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-dark/5 border border-dark/10 text-dark text-xs font-medium hover:bg-dark/10 transition-colors"
              >
                <Search className="w-3 h-3" />
                {t('map.listView', 'Vue liste')}
              </Link>

              {/* Filter toggle */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`
                  w-9 h-9 rounded-full border flex items-center justify-center transition-all
                  ${showFilters || hasActiveFilters
                    ? 'bg-primary border-primary/50 text-white'
                    : 'bg-dark/5 border-dark/10 text-dark hover:bg-dark/10'
                  }
                `}
              >
                {showFilters ? (
                  <Xmark className="w-3.5 h-3.5" />
                ) : (
                  <Filter className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Filter panel (slides down) */}
        {showFilters && (
          <div className="mx-4 mt-3 md:mx-6 animate-fade-up">
            <div className="bg-surface/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-dark/10 p-4 max-w-xl max-h-[60vh] overflow-y-auto">
              <SearchFilters filters={filters} onFiltersChange={setFilters} />
            </div>
          </div>
        )}
      </div>

      {/* Mobile list view link (bottom-right) */}
      <div className="absolute bottom-6 right-4 z-40 sm:hidden">
        <Link
          to={discoverUrl}
          className="bg-dark/90 backdrop-blur-md border border-dark/10 rounded-full px-4 py-2 flex items-center gap-2 shadow-lg text-white hover:bg-dark transition-colors"
        >
          <Search className="w-3 h-3" />
          <span className="text-xs font-medium">{t('map.listView', 'Vue liste')}</span>
        </Link>
      </div>
    </div>
  );
}

export default MapPage;
