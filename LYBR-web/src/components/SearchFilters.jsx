import { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button } from './ui';
import { apiClient } from '../lib/apiClient';
import { Search, Xmark, Filter, Star } from './icons';

const fetchFilterOptions = async () => {
  const { data } = await apiClient.get('/studios/filters/options');
  return data;
};

/**
 * SearchFilters - Filter bar for studio discovery with real-time filtering
 * @param {Object} props
 * @param {Object} props.filters - Current filter values
 * @param {Function} props.onFiltersChange - Callback when filters change
 */
function SearchFilters({ filters, onFiltersChange }) {
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(false);

  const { data: options } = useQuery({
    queryKey: ['filter-options'],
    queryFn: fetchFilterOptions,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  // Debounced filter update for real-time search
  const [searchValue, setSearchValue] = useState(filters.search || '');
  
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchValue !== filters.search) {
        onFiltersChange({ ...filters, search: searchValue });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchValue]);

  // Sync search value with external filters
  useEffect(() => {
    setSearchValue(filters.search || '');
  }, [filters.search]);

  const handleFilterChange = useCallback((key, value) => {
    onFiltersChange({ ...filters, [key]: value });
  }, [filters, onFiltersChange]);

  const handleEquipmentToggle = useCallback((equipmentName) => {
    const current = filters.equipments || [];
    const newEquipments = current.includes(equipmentName)
      ? current.filter((e) => e !== equipmentName)
      : [...current, equipmentName];
    onFiltersChange({ ...filters, equipments: newEquipments });
  }, [filters, onFiltersChange]);

  const handlePriceRangeChange = useCallback((minPrice, maxPrice) => {
    onFiltersChange({ ...filters, minPrice, maxPrice });
  }, [filters, onFiltersChange]);

  const handleRatingChange = useCallback((value) => {
    const newValue = filters.minRating === value ? '' : value;
    onFiltersChange({ ...filters, minRating: newValue });
  }, [filters, onFiltersChange]);

  const clearFilters = () => {
    const empty = { search: '', city: '', minPrice: '', maxPrice: '', equipments: [], minRating: '' };
    setSearchValue('');
    onFiltersChange(empty);
  };

  const hasActiveFilters = 
    filters.search || 
    filters.city || 
    filters.minPrice || 
    filters.maxPrice || 
    (filters.equipments?.length > 0) ||
    filters.minRating;

  const priceMin = options?.priceRange?.min || 0;
  const priceMax = options?.priceRange?.max || 500;

  return (
    <div className="space-y-4">
      {/* Main Search Bar */}
      <div className="flex gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted" />
          <input
            type="text"
            placeholder={t('discover.searchPlaceholder')}
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="w-full pl-12 pr-12 py-3 rounded-xl border-2 border-dark/10 bg-surface focus:border-primary focus:outline-none transition-colors text-dark placeholder:text-muted"
          />
          {searchValue && (
            <button
              onClick={() => {
                setSearchValue('');
                onFiltersChange({ ...filters, search: '' });
              }}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-dark/10 hover:bg-dark/20 flex items-center justify-center transition-colors"
            >
              <Xmark className="w-3 h-3 text-dark" />
            </button>
          )}
        </div>
        
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className={`px-4 py-3 rounded-xl border-2 transition-all flex items-center gap-2 ${
            isExpanded || hasActiveFilters
              ? 'border-primary bg-primary/5 text-primary'
              : 'border-dark/10 text-dark hover:border-dark/20'
          }`}
        >
          <Filter className="w-5 h-5" />
          <span className="hidden sm:inline font-medium">{t('discover.filters')}</span>
          {hasActiveFilters && (
            <span className="w-2 h-2 rounded-full bg-primary"></span>
          )}
        </button>

        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="px-4 py-3 rounded-xl border-2 border-dark/10 text-dark hover:border-error hover:text-error transition-all flex items-center gap-2"
            title={t('discover.clearFilters')}
          >
            <Xmark className="w-5 h-5" />
            <span className="hidden sm:inline font-medium">{t('discover.clearFilters')}</span>
          </button>
        )}
      </div>

      {/* Expanded Filters */}
      {isExpanded && (
        <div className="p-6 rounded-2xl border-2 border-dark/10 bg-surface space-y-6 animate-fade-up">
          {/* City & Price Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* City Select */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-widest text-dark">
                {t('discover.city')}
              </label>
              <select
                value={filters.city || ''}
                onChange={(e) => handleFilterChange('city', e.target.value)}
                className="w-full px-4 py-3 rounded-xl border-2 border-dark/10 bg-surface-raised focus:border-primary focus:outline-none transition-colors text-dark"
              >
                <option value="">{t('discover.allCities')}</option>
                {options?.cities?.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            {/* Price Range Slider */}
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-widest text-dark">
                {t('discover.priceRange')}
              </label>
              <PriceRangeSlider
                min={priceMin}
                max={priceMax}
                valueMin={filters.minPrice || priceMin}
                valueMax={filters.maxPrice || priceMax}
                onChange={handlePriceRangeChange}
              />
            </div>
          </div>

          {/* Equipment Section */}
          {options?.equipmentOptions?.length > 0 && (
            <div className="space-y-3">
              <label className="text-xs font-semibold uppercase tracking-widest text-dark">
                {t('discover.equipment')}
              </label>
              <div className="space-y-4">
                {options.equipmentOptions.map((category) => (
                  <div key={category.category}>
                    <p className="text-sm text-muted mb-2">{t(`equipment.categories.${category.category}`)}</p>
                    <div className="flex flex-wrap gap-2">
                      {category.items.map((item) => {
                        const isSelected = filters.equipments?.includes(item);
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => handleEquipmentToggle(item)}
                            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                              isSelected
                                ? 'bg-primary text-white'
                                : 'bg-dark/5 text-dark/70 hover:bg-dark/10'
                            }`}
                          >
                            {t(`equipment.items.${item}`)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Rating Section */}
          <div className="space-y-3">
            <label className="text-xs font-semibold uppercase tracking-widest text-dark">
              {t('discover.minRating')}
            </label>
            <div className="flex flex-wrap gap-2">
              {[4.8, 4.5, 4.0, 3.5, 3.0].map((value) => {
                const isSelected = filters.minRating === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => handleRatingChange(value)}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                      isSelected
                        ? 'bg-amber-100 text-amber-700 ring-2 ring-amber-400'
                        : 'bg-dark/5 text-dark/70 hover:bg-dark/10'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${isSelected ? 'text-amber-500' : 'text-dark/30'}`} />
                    {value}+
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clear Filters */}
          {hasActiveFilters && (
            <div className="pt-4 border-t border-dark/10">
              <button
                onClick={clearFilters}
                className="text-sm text-muted hover:text-primary transition-colors flex items-center gap-2"
              >
                <Xmark className="w-4 h-4" />
                {t('discover.clearFilters')}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Active Filters Pills - Always show when filters are active */}
      {hasActiveFilters && (
        <div className="flex flex-wrap gap-2">
          {filters.search && (
            <FilterPill
              label={`"${filters.search}"`}
              onRemove={() => {
                setSearchValue('');
                onFiltersChange({ ...filters, search: '' });
              }}
            />
          )}
          {filters.city && (
            <FilterPill
              label={`${t('discover.city')}: ${filters.city}`}
              onRemove={() => handleFilterChange('city', '')}
            />
          )}
          {(filters.minPrice || filters.maxPrice) && (
            <FilterPill
              label={`${filters.minPrice || priceMin}€/h - ${filters.maxPrice || priceMax}€/h`}
              onRemove={() => onFiltersChange({ ...filters, minPrice: '', maxPrice: '' })}
            />
          )}
          {filters.equipments?.map((eq) => (
            <FilterPill
              key={eq}
              label={t(`equipment.items.${eq}`)}
              onRemove={() => handleEquipmentToggle(eq)}
            />
          ))}
          {filters.minRating && (
            <FilterPill
              label={`★ ${filters.minRating}+`}
              onRemove={() => handleFilterChange('minRating', '')}
            />
          )}
        </div>
      )}
    </div>
  );
}

/**
 * PriceRangeSlider - Dual thumb range slider
 */
function PriceRangeSlider({ min, max, valueMin, valueMax, onChange }) {
  const [localMin, setLocalMin] = useState(valueMin);
  const [localMax, setLocalMax] = useState(valueMax);

  useEffect(() => {
    setLocalMin(valueMin || min);
    setLocalMax(valueMax || max);
  }, [valueMin, valueMax, min, max]);

  const handleMinChange = (e) => {
    const value = Math.min(Number(e.target.value), localMax - 10);
    setLocalMin(value);
  };

  const handleMaxChange = (e) => {
    const value = Math.max(Number(e.target.value), localMin + 10);
    setLocalMax(value);
  };

  const handleMouseUp = () => {
    onChange(localMin, localMax);
  };

  const getPercent = (value) => ((value - min) / (max - min)) * 100;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold text-dark">{localMin}€/h</span>
        <span className="text-muted">—</span>
        <span className="font-semibold text-dark">{localMax}€/h</span>
      </div>
      
      <div className="relative h-2">
        {/* Track background */}
        <div className="absolute inset-0 rounded-full bg-dark/10" />
        
        {/* Active track */}
        <div
          className="absolute h-full rounded-full bg-primary"
          style={{
            left: `${getPercent(localMin)}%`,
            right: `${100 - getPercent(localMax)}%`,
          }}
        />
        
        {/* Min slider */}
        <input
          type="range"
          min={min}
          max={max}
          value={localMin}
          onChange={handleMinChange}
          onMouseUp={handleMouseUp}
          onTouchEnd={handleMouseUp}
          className="absolute w-full h-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:transition-transform [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-primary [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:cursor-pointer"
        />
        
        {/* Max slider */}
        <input
          type="range"
          min={min}
          max={max}
          value={localMax}
          onChange={handleMaxChange}
          onMouseUp={handleMouseUp}
          onTouchEnd={handleMouseUp}
          className="absolute w-full h-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:transition-transform [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-primary [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:cursor-pointer"
        />
      </div>
    </div>
  );
}

function FilterPill({ label, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium">
      {label}
      <button
        onClick={onRemove}
        className="w-4 h-4 rounded-full bg-primary/20 hover:bg-primary/30 flex items-center justify-center transition-colors"
      >
        <Xmark className="w-2.5 h-2.5" />
      </button>
    </span>
  );
}

export default SearchFilters;
