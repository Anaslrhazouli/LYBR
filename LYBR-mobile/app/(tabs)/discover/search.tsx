import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Dimensions,
  Animated,
  Keyboard,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../src/services/api/client';
import { colors } from '../../../src/theme';
import { useUIStore } from '../../../src/stores/uiStore';
import {
  ArrowLeft,
  Search,
  Clock,
  Trash,
  Star,
  LocationDot,
  Xmark,
  Filter,
  MusicNote,
} from '../../../src/components/icons';
import { useFavorites } from '../../../src/hooks/useFavorites';
import FavoriteButton from '../../../src/components/FavoriteButton';
import SaveToListBottomSheet from '../../../src/components/SaveToListBottomSheet';
import { getIconComponent } from '../../../src/components/listIcons';
import {
  getRecentSearches,
  addRecentSearch,
  removeRecentSearch,
  clearRecentSearches,
  getRecentlyViewedStudios,
  type RecentlyViewedStudio,
} from '../../../src/services/searchStorage';
import FilterModal from '../../../src/components/FilterModal';
import type { FilterState } from '../../../src/components/FilterModal';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const RESULT_CARD_HEIGHT = 240;

interface StudioSlot {
  id: string;
  isBooked: boolean;
}

interface StudioResult {
  id: string;
  name: string;
  images?: string[];
  priceHour: number;
  rating?: number;
  address?: { city?: string };
  slots?: StudioSlot[];
  _count?: { bookings?: number; reviews?: number };
}

interface FilterOptions {
  cities: string[];
  priceRange: { min: number; max: number };
  equipmentOptions: { category: string; items: string[] }[];
}

function getStudioCity(studio: StudioResult): string {
  return studio.address?.city ?? 'Lieu non défini';
}

function getAvailableSlotsCount(studio: StudioResult): number {
  if (!studio.slots) return 0;
  return studio.slots.filter((s) => !s.isBooked).length;
}

// --- Big Result Card ---
function ResultCard({
  studio,
  onPress,
  index,
  isFavorited,
  onToggleFavorite,
  onSaveToList,
  listIconComponent,
  onRemoveFromList,
}: {
  studio: StudioResult;
  onPress: () => void;
  index: number;
  isFavorited?: boolean;
  onToggleFavorite?: (id: string) => void;
  onSaveToList?: (id: string) => void;
  listIconComponent?: React.ComponentType<{ size: number; color: string }>;
  onRemoveFromList?: () => void;
}) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    const delay = index * 80;
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 350,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const imageUrl = studio.images?.[0] ?? null;
  const city = getStudioCity(studio);
  const rating = studio.rating ?? 0;
  const slotsCount = getAvailableSlotsCount(studio);

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
      }}
    >
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.9}
        style={{
          marginBottom: 18,
          borderRadius: 22,
          overflow: 'hidden',
          backgroundColor: colors.surface,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.1,
          shadowRadius: 16,
          elevation: 5,
        }}
      >
        {/* Image */}
        <View style={{ height: RESULT_CARD_HEIGHT, backgroundColor: colors.light }}>
          {imageUrl ? (
            <Image
              source={{ uri: imageUrl }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
            />
          ) : (
            <View
              style={{
                flex: 1,
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: `${colors.primary}08`,
              }}
            >
              <MusicNote size={40} color={`${colors.primary}40`} />
            </View>
          )}

          {/* Gradient overlay */}
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.55)']}
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: '60%',
            }}
          />

          {/* Slots badge */}
          {slotsCount > 0 && (
            <View
              style={{
                position: 'absolute',
                top: 14,
                left: 14,
                backgroundColor: 'rgba(34, 197, 94, 0.9)',
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 20,
              }}
            >
              <Text
                style={{
                  color: '#fff',
                  fontSize: 11,
                  fontFamily: 'Satoshi-Bold',
                }}
              >
                {slotsCount} {slotsCount === 1 ? 'créneau' : 'créneaux'}
              </Text>
            </View>
          )}

          {/* Top right: favorite + rating */}
          <View style={{ position: 'absolute', top: 10, right: 10, alignItems: 'flex-end' }}>
            {onToggleFavorite && (
              <FavoriteButton
                isFavorited={!!isFavorited}
                onToggle={() => onToggleFavorite(studio.id)}
                onLongPress={() => onSaveToList?.(studio.id)}
                size={30}
                listIconComponent={listIconComponent}
                onRemoveFromList={onRemoveFromList}
              />
            )}
            {rating > 0 && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: 'rgba(255,255,255,0.92)',
                  paddingHorizontal: 9,
                  paddingVertical: 5,
                  borderRadius: 20,
                  marginTop: 6,
                }}
              >
                <Star size={11} color={colors.warning} />
                <Text
                  style={{
                    fontFamily: 'Satoshi-Bold',
                    fontSize: 12,
                    color: colors.dark,
                    marginLeft: 4,
                  }}
                >
                  {rating.toFixed(1)}
                </Text>
              </View>
            )}
          </View>

          {/* Name + city on image */}
          <View
            style={{
              position: 'absolute',
              bottom: 14,
              left: 16,
              right: 16,
            }}
          >
            <Text
              style={{
                fontFamily: 'Satoshi-Bold',
                fontSize: 21,
                color: '#fff',
                letterSpacing: -0.3,
              }}
              numberOfLines={1}
            >
              {studio.name}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <LocationDot size={11} color="rgba(255,255,255,0.75)" />
              <Text
                style={{
                  fontFamily: 'Satoshi-Medium',
                  fontSize: 13,
                  color: 'rgba(255,255,255,0.85)',
                  marginLeft: 5,
                }}
                numberOfLines={1}
              >
                {city}
              </Text>
            </View>
          </View>
        </View>

        {/* Bottom info */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            paddingVertical: 14,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {studio._count?.reviews !== undefined && studio._count.reviews > 0 && (
              <View
                style={{
                  backgroundColor: `${colors.primary}0A`,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 8,
                }}
              >
                <Text
                  style={{
                    fontFamily: 'Satoshi-Medium',
                    fontSize: 12,
                    color: colors.primary,
                  }}
                >
                  {studio._count.reviews} avis
                </Text>
              </View>
            )}
          </View>
          <View
            style={{
              backgroundColor: `${colors.accent}10`,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 10,
            }}
          >
            <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.accent }}>
              {studio.priceHour} €
              <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 12, color: `${colors.accent}99` }}>
                /h
              </Text>
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

// --- Recently Viewed Card ---
function RecentlyViewedCard({
  studio,
  onPress,
  isLast,
}: {
  studio: RecentlyViewedStudio;
  onPress: () => void;
  isLast: boolean;
}) {
  return (
    <>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.8}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: 14,
          paddingHorizontal: 20,
        }}
      >
        {/* Thumbnail */}
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 16,
            overflow: 'hidden',
            backgroundColor: colors.light,
          }}
        >
          {studio.image ? (
            <Image
              source={{ uri: studio.image }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
            />
          ) : (
            <View
              style={{
                flex: 1,
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: `${colors.primary}08`,
              }}
            >
              <MusicNote size={26} color={`${colors.primary}40`} />
            </View>
          )}
        </View>

        {/* Info */}
        <View style={{ flex: 1, marginLeft: 14 }}>
          <Text
            style={{
              fontFamily: 'Satoshi-Bold',
              fontSize: 16,
              color: colors.dark,
              letterSpacing: -0.2,
            }}
            numberOfLines={1}
          >
            {studio.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 5 }}>
            <LocationDot size={11} color={colors.muted} />
            <Text
              style={{
                fontFamily: 'Satoshi-Medium',
                fontSize: 13,
                color: colors.muted,
                marginLeft: 5,
              }}
              numberOfLines={1}
            >
              {studio.city}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 10 }}>
            <View
              style={{
                backgroundColor: `${colors.accent}10`,
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 8,
              }}
            >
              <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 13, color: colors.accent }}>
                {studio.priceHour} €/h
              </Text>
            </View>
            {studio.rating > 0 && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Star size={11} color={colors.warning} />
                <Text
                  style={{
                    fontFamily: 'Satoshi-Bold',
                    fontSize: 12,
                    color: colors.dark,
                    marginLeft: 4,
                  }}
                >
                  {studio.rating.toFixed(1)}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
      {/* Subtle divider */}
      {!isLast && (
        <View
          style={{
            height: 1,
            backgroundColor: `${colors.border}50`,
            marginLeft: 106,
            marginRight: 20,
          }}
        />
      )}
    </>
  );
}

// --- Recent Search Row ---
function RecentSearchRow({
  query,
  onPress,
  onRemove,
}: {
  query: string;
  onPress: () => void;
  onRemove: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: `${colors.dark}08`,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Clock size={15} color={colors.muted} />
      </View>
      <Text
        style={{
          flex: 1,
          fontFamily: 'Satoshi-Medium',
          fontSize: 15,
          color: colors.dark,
          marginLeft: 12,
        }}
        numberOfLines={1}
      >
        {query}
      </Text>
      <TouchableOpacity
        onPress={() => onRemove()}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        style={{ padding: 6 }}
      >
        <Xmark size={14} color={colors.subtle} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

// ============================================
// Main Search Screen
// ============================================
export default function SearchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const inputRef = useRef<TextInput>(null);
  const hideTabBar = useUIStore((s) => s.hideTabBar);

  const [searchText, setSearchText] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<RecentlyViewedStudio[]>([]);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [saveToListStudioId, setSaveToListStudioId] = useState<string | null>(null);

  // Filters
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [minPrice, setMinPrice] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(9999);
  const [selectedEquipments, setSelectedEquipments] = useState<string[]>([]);
  const [minRating, setMinRating] = useState<number | null>(null);

  // Load persisted data on mount
  useEffect(() => {
    hideTabBar();
    const loadData = async () => {
      const [searches, viewed] = await Promise.all([
        getRecentSearches(),
        getRecentlyViewedStudios(),
      ]);
      setRecentSearches(searches);
      setRecentlyViewed(viewed);
    };
    loadData();
    // Auto-focus input
    setTimeout(() => inputRef.current?.focus(), 300);
  }, []);

  // Debounce search text for real-time results
  useEffect(() => {
    const trimmed = searchText.trim();
    if (!trimmed) {
      setDebouncedQuery('');
      return;
    }
    const timer = setTimeout(() => {
      setDebouncedQuery(trimmed);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText]);

  // Fetch filter options
  const { data: filterOptions } = useQuery({
    queryKey: ['filter-options'],
    queryFn: async () => {
      try {
        const response = await apiClient.get<FilterOptions>('/studios/filters/options');
        return response.data;
      } catch {
        return { cities: [], priceRange: { min: 0, max: 500 }, equipmentOptions: [] };
      }
    },
    staleTime: 1000 * 60 * 5,
  });

  // Sync price defaults
  useEffect(() => {
    if (filterOptions?.priceRange?.max && maxPrice === 9999) {
      setMaxPrice(filterOptions.priceRange.max);
    }
    if (filterOptions?.priceRange?.min !== undefined && minPrice === 0) {
      setMinPrice(filterOptions.priceRange.min);
    }
  }, [filterOptions]);

  // Fetch search results when debounced query changes (real-time)
  const {
    data: searchResults,
    isLoading: isSearching,
    isFetching,
  } = useQuery({
    queryKey: ['search-studios', debouncedQuery, selectedCity, minPrice, maxPrice, selectedEquipments, minRating],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (debouncedQuery.trim()) {
        params.append('search', debouncedQuery.trim());
      }
      if (selectedCity) {
        params.append('city', selectedCity);
      }
      if (filterOptions && maxPrice < filterOptions.priceRange.max) {
        params.append('maxPrice', String(maxPrice));
      }
      if (filterOptions && minPrice > filterOptions.priceRange.min) {
        params.append('minPrice', String(minPrice));
      }
      if (selectedEquipments.length > 0) {
        params.append('equipments', selectedEquipments.join(','));
      }
      const url = params.toString() ? `/studios?${params}` : '/studios';
      const response = await apiClient.get<StudioResult[]>(url);
      return response.data;
    },
    enabled: !!debouncedQuery.trim(),
  });

  // Client-side rating filter
  const filteredResults = useMemo(() => {
    let list = searchResults ?? [];
    if (minRating !== null) {
      list = list.filter((s) => (s.rating ?? 0) >= minRating);
    }
    return list;
  }, [searchResults, minRating]);

  const studioIds = useMemo(() => (filteredResults ?? []).map((s) => s.id), [filteredResults]);
  const { isFavorited, toggleFavorite, getListIcon, removeFromList } = useFavorites(studioIds);

  const hasResults = !!debouncedQuery.trim();
  const cities = filterOptions?.cities ?? [];
  const priceRange = filterOptions?.priceRange ?? { min: 0, max: 500 };

  const hasModalFilters =
    selectedCity !== null ||
    (filterOptions &&
      (maxPrice < filterOptions.priceRange.max || minPrice > filterOptions.priceRange.min)) ||
    selectedEquipments.length > 0 ||
    minRating !== null;

  const handleSubmitSearch = async () => {
    const trimmed = searchText.trim();
    if (!trimmed) return;
    Keyboard.dismiss();
    await addRecentSearch(trimmed);
    setRecentSearches(await getRecentSearches());
  };

  const handleRecentSearchPress = async (query: string) => {
    setSearchText(query);
    Keyboard.dismiss();
    await addRecentSearch(query);
    setRecentSearches(await getRecentSearches());
  };

  const handleRemoveSearch = async (query: string) => {
    await removeRecentSearch(query);
    setRecentSearches(await getRecentSearches());
  };

  const handleClearSearches = async () => {
    await clearRecentSearches();
    setRecentSearches([]);
  };

  const handleStudioPress = (studioId: string) => {
    hideTabBar();
    router.push(`/(tabs)/discover/${studioId}`);
  };

  const handleBack = () => {
    router.back();
  };

  const handleClearQuery = () => {
    setSearchText('');
    setDebouncedQuery('');
    inputRef.current?.focus();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: 12,
          gap: 10,
        }}
      >
        {/* Back button */}
        <TouchableOpacity
          onPress={handleBack}
          activeOpacity={0.7}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: colors.surface,
            borderWidth: 1.5,
            borderColor: colors.border,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <ArrowLeft size={18} color={colors.dark} />
        </TouchableOpacity>

        {/* Search Input */}
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 14,
            paddingHorizontal: 14,
            borderWidth: 1.5,
            borderColor: colors.border,
            height: 46,
          }}
        >
          <Search size={16} color={colors.muted} />
          <TextInput
            ref={inputRef}
            value={searchText}
            onChangeText={setSearchText}
            onSubmitEditing={handleSubmitSearch}
            placeholder="Rechercher studios, villes..."
            placeholderTextColor={colors.subtle}
            returnKeyType="search"
            autoCorrect={false}
            style={{
              flex: 1,
              paddingVertical: 10,
              paddingHorizontal: 10,
              fontFamily: 'Satoshi-Medium',
              fontSize: 15,
              color: colors.dark,
            }}
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={handleClearQuery} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={{ padding: 4 }}>
              <Xmark size={15} color={colors.muted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Filter button */}
        <TouchableOpacity
          onPress={() => setShowFilterModal(true)}
          activeOpacity={0.7}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: hasModalFilters ? colors.primary : colors.surface,
            borderWidth: 1.5,
            borderColor: hasModalFilters ? colors.primary : colors.border,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Filter size={16} color={hasModalFilters ? '#fff' : colors.dark} />
          {hasModalFilters && (
            <View
              style={{
                position: 'absolute',
                top: -2,
                right: -2,
                width: 16,
                height: 16,
                borderRadius: 8,
                backgroundColor: colors.accent,
                justifyContent: 'center',
                alignItems: 'center',
                borderWidth: 2,
                borderColor: colors.surface,
              }}
            >
              <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 9, color: '#fff' }}>
                {[
                  selectedCity !== null,
                  filterOptions &&
                    (maxPrice < filterOptions.priceRange.max ||
                      minPrice > filterOptions.priceRange.min),
                  selectedEquipments.length > 0,
                  minRating !== null,
                ].filter(Boolean).length}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Content */}
      {hasResults ? (
        /* --- SEARCH RESULTS --- */
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Results header */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16,
            }}
          >
            <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 18, color: colors.dark }}>
              {isFetching
                ? 'Recherche...'
                : `${filteredResults.length} résultat${filteredResults.length !== 1 ? 's' : ''}`}
            </Text>
            <TouchableOpacity
              onPress={handleClearQuery}
              activeOpacity={0.7}
              style={{ flexDirection: 'row', alignItems: 'center' }}
            >
              <Xmark size={13} color={colors.error} />
              <Text
                style={{
                  fontFamily: 'Satoshi-Medium',
                  fontSize: 13,
                  color: colors.error,
                  marginLeft: 4,
                }}
              >
                Effacer
              </Text>
            </TouchableOpacity>
          </View>

          {isFetching && !searchResults ? (
            <View style={{ paddingTop: 60, alignItems: 'center' }}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text
                style={{
                  fontFamily: 'Satoshi-Medium',
                  fontSize: 14,
                  color: colors.muted,
                  marginTop: 16,
                }}
              >
                Recherche en cours...
              </Text>
            </View>
          ) : filteredResults.length === 0 ? (
            <View style={{ paddingTop: 60, alignItems: 'center' }}>
              <View
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: `${colors.primary}10`,
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginBottom: 16,
                }}
              >
                <Search size={26} color={colors.primary} />
              </View>
              <Text
                style={{
                  fontFamily: 'Satoshi-Bold',
                  fontSize: 18,
                  color: colors.dark,
                  textAlign: 'center',
                }}
              >
                Aucun résultat
              </Text>
              <Text
                style={{
                  fontFamily: 'Satoshi-Medium',
                  fontSize: 14,
                  color: colors.muted,
                  textAlign: 'center',
                  marginTop: 8,
                }}
              >
                Essayez un autre terme ou modifiez vos filtres
              </Text>
            </View>
          ) : (
            filteredResults.map((studio, index) => (
              <ResultCard
                key={studio.id}
                studio={studio}
                onPress={() => handleStudioPress(studio.id)}
                index={index}
                isFavorited={isFavorited(studio.id)}
                onToggleFavorite={toggleFavorite}
                onSaveToList={setSaveToListStudioId}
                listIconComponent={getIconComponent(getListIcon(studio.id)) ?? undefined}
                onRemoveFromList={() => removeFromList(studio.id)}
              />
            ))
          )}
        </ScrollView>
      ) : (
        /* --- IDLE STATE: Recent Searches + Recently Viewed --- */
        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          {/* Recent Searches */}
          {recentSearches.length > 0 && (
            <View style={{ marginTop: 8 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 20,
                  marginBottom: 6,
                }}
              >
                <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.dark }}>
                  Recherches récentes
                </Text>
                <TouchableOpacity onPress={handleClearSearches} activeOpacity={0.7} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Text
                    style={{
                      fontFamily: 'Satoshi-Medium',
                      fontSize: 13,
                      color: colors.accent,
                    }}
                  >
                    Tout effacer
                  </Text>
                </TouchableOpacity>
              </View>
              {recentSearches.map((q) => (
                <RecentSearchRow
                  key={q}
                  query={q}
                  onPress={() => handleRecentSearchPress(q)}
                  onRemove={() => handleRemoveSearch(q)}
                />
              ))}
            </View>
          )}

          {/* Recently Viewed Studios */}
          {recentlyViewed.length > 0 && (
            <View style={{ marginTop: recentSearches.length > 0 ? 24 : 8 }}>
              <View style={{ paddingHorizontal: 20, marginBottom: 6 }}>
                <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.dark }}>
                  Vus récemment
                </Text>
              </View>
              {recentlyViewed.map((studio, index) => (
                <RecentlyViewedCard
                  key={studio.id}
                  studio={studio}
                  onPress={() => handleStudioPress(studio.id)}
                  isLast={index === recentlyViewed.length - 1}
                />
              ))}
            </View>
          )}

          {/* Empty state */}
          {recentSearches.length === 0 && recentlyViewed.length === 0 && (
            <View style={{ paddingTop: 80, alignItems: 'center', paddingHorizontal: 40 }}>
              <View
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: 36,
                  backgroundColor: `${colors.primary}10`,
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginBottom: 20,
                }}
              >
                <Search size={28} color={colors.primary} />
              </View>
              <Text
                style={{
                  fontFamily: 'Satoshi-Bold',
                  fontSize: 18,
                  color: colors.dark,
                  textAlign: 'center',
                }}
              >
                Trouvez votre studio
              </Text>
              <Text
                style={{
                  fontFamily: 'Satoshi-Medium',
                  fontSize: 14,
                  color: colors.muted,
                  textAlign: 'center',
                  marginTop: 8,
                  lineHeight: 20,
                }}
              >
                Recherchez par nom, ville ou type d'équipement
              </Text>
            </View>
          )}
        </ScrollView>
      )}

      <SaveToListBottomSheet
        visible={!!saveToListStudioId}
        onClose={() => setSaveToListStudioId(null)}
        studioId={saveToListStudioId}
      />

      {/* Filter Modal */}
      <FilterModal
        visible={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        onApply={(filters) => {
          setSelectedCity(filters.city);
          setMinPrice(filters.minPrice);
          setMaxPrice(filters.maxPrice);
          setSelectedEquipments(filters.equipments);
          setMinRating(filters.minRating);
          // Filters change will auto-trigger the query via react-query queryKey
        }}
        cities={cities}
        equipmentCategories={filterOptions?.equipmentOptions ?? []}
        priceRange={priceRange}
        currentFilters={{
          city: selectedCity,
          minPrice,
          maxPrice,
          equipments: selectedEquipments,
          minRating,
        }}
      />
    </SafeAreaView>
  );
}
