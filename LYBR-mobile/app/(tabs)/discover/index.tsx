import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  RefreshControl,
  TextInput,
  Pressable,
  Image,
  Dimensions,
  ScrollView,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery } from '@tanstack/react-query';
import { useRouter, useFocusEffect } from 'expo-router';
import { apiClient } from '../../../src/services/api/client';
import { colors } from '../../../src/theme';
import type { Studio } from '../../../src/types';
import { Skeleton } from '../../../src/components/ui/Skeleton';
import { Logo } from '../../../src/components/ui/Logo';
import { Search, Star, LocationDot, Filter, Xmark, ChevronRight, ChevronDown, ChevronUp, MapLocationDot } from '../../../src/components/icons';
import FilterModal from '../../../src/components/FilterModal';
import type { FilterState } from '../../../src/components/FilterModal';
import { useUIStore } from '../../../src/stores/uiStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const FEATURED_CARD_WIDTH = SCREEN_WIDTH * 0.42;
const FEATURED_CARD_GAP = 12;

interface StudioSlot {
  id: string;
  isBooked: boolean;
}

interface StudioWithSlots extends Omit<Studio, 'slots'> {
  slots?: StudioSlot[];
}

interface FilterOptions {
  cities: string[];
  priceRange: { min: number; max: number };
  equipmentOptions: { category: string; items: string[] }[];
}

// Get available slots count
function getAvailableSlotsCount(studio: StudioWithSlots): number {
  if (!studio.slots) return 0;
  return studio.slots.filter(s => !s.isBooked).length;
}

// Get first image or placeholder
function getStudioImage(studio: StudioWithSlots): string | null {
  if (studio.images && studio.images.length > 0) {
    return studio.images[0];
  }
  return null;
}

// Get city from address JSON
function getStudioCity(studio: StudioWithSlots): string {
  if (studio.address?.city) {
    return studio.address.city;
  }
  return 'Lieu non défini';
}

// Featured Studio Card - Compact Square Design for Carousel
function FeaturedStudioCard({ studio, onPress }: { studio: StudioWithSlots; onPress: () => void }) {
  const slotsCount = getAvailableSlotsCount(studio);
  const imageUrl = getStudioImage(studio);
  const city = getStudioCity(studio);
  const rating = studio.rating ?? 0;
  const price = studio.priceHour ?? 0;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        width: FEATURED_CARD_WIDTH,
        transform: [{ scale: pressed ? 0.96 : 1 }],
      })}
    >
      {/* Image Container - Square with rounded corners */}
      <View
        style={{
          width: FEATURED_CARD_WIDTH,
          height: FEATURED_CARD_WIDTH * 1.15,
          borderRadius: 16,
          overflow: 'hidden',
          backgroundColor: colors.light,
        }}
      >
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
              backgroundColor: colors.light,
            }}
          >
            <Text style={{ fontSize: 40 }}>🎵</Text>
          </View>
        )}

        {/* Slots Badge - Top Left */}
        {slotsCount > 0 && (
          <View
            style={{
              position: 'absolute',
              top: 8,
              left: 8,
              backgroundColor: colors.success,
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 10,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Text style={{ color: '#fff', fontSize: 10, fontFamily: 'Satoshi-Bold' }}>
              {slotsCount} {slotsCount === 1 ? 'créneau' : 'créneaux'}
            </Text>
          </View>
        )}

        {/* Rating Badge - Top Right */}
        {rating > 0 && (
          <View
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: 'rgba(255,255,255,0.95)',
              paddingHorizontal: 6,
              paddingVertical: 3,
              borderRadius: 8,
            }}
          >
            <Star size={10} color={colors.warning} />
            <Text
              style={{
                fontFamily: 'Satoshi-Bold',
                fontSize: 10,
                color: colors.dark,
                marginLeft: 2,
              }}
            >
              {rating.toFixed(1)}
            </Text>
          </View>
        )}

        {/* Bottom gradient overlay */}
        <LinearGradient
          colors={['transparent', `${colors.dark}CC`]}
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: '60%',
          }}
        />
        
        {/* Bottom info */}
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            paddingHorizontal: 10,
            paddingVertical: 10,
          }}
        >
          <Text
            style={{
              fontFamily: 'Satoshi-Bold',
              fontSize: 13,
              color: '#fff',
            }}
            numberOfLines={1}
          >
            {studio.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
            <LocationDot size={9} color="rgba(255,255,255,0.8)" />
            <Text
              style={{
                fontFamily: 'Satoshi-Medium',
                fontSize: 10,
                color: 'rgba(255,255,255,0.8)',
                marginLeft: 3,
              }}
              numberOfLines={1}
            >
              {city}
            </Text>
          </View>
        </View>
      </View>

      {/* Price below card */}
      <View style={{ marginTop: 8, paddingHorizontal: 2 }}>
        <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 14, color: colors.accent }}>
          {price} €
          <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 11, color: colors.muted }}> / heure</Text>
        </Text>
      </View>
    </Pressable>
  );
}

// Other Studios Card - Horizontal card with image left, content right
function OtherStudioCard({ studio, onPress }: { studio: StudioWithSlots; onPress: () => void }) {
  const imageUrl = getStudioImage(studio);
  const city = getStudioCity(studio);
  const rating = studio.rating ?? 0;
  const price = studio.priceHour ?? 0;
  const slotsCount = getAvailableSlotsCount(studio);

  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderRadius: 16,
        marginBottom: 14,
        padding: 10,
        shadowColor: colors.dark,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      {/* Image - Left side */}
      <View style={{ width: 110, height: 110, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.light }}>
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={{ width: '100%', height: '100%' }}
            resizeMode="cover"
          />
        ) : (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.light }}>
            <Text style={{ fontSize: 36 }}>🎵</Text>
          </View>
        )}
      </View>

      {/* Content - Right side */}
      <View style={{ flex: 1, marginLeft: 14, justifyContent: 'space-between', paddingVertical: 4 }}>
        
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text
              style={{
                fontFamily: 'Satoshi-Bold',
                fontSize: 18,
                color: colors.dark,
                marginBottom: 4,
              }}
              numberOfLines={2}
            >
              {studio.name}
            </Text>
            
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <LocationDot size={12} color={colors.muted} />
              <Text
                style={{
                  fontFamily: 'Satoshi-Medium',
                  fontSize: 13,
                  color: colors.muted,
                  marginLeft: 5,
                }}
                numberOfLines={1}
              >
                {city}
              </Text>
            </View>
          </View>

          {/* Rating Top Right */}
          {rating > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: `${colors.warning}15`, paddingHorizontal: 6, paddingVertical: 4, borderRadius: 8 }}>
              <Star size={11} color={colors.warning} />
              <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 12, color: colors.dark, marginLeft: 4 }}>
                {rating.toFixed(1)}
              </Text>
            </View>
          )}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          {/* Price Dark Blue */}
          <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 18, color: colors.dark }}>
            {price} €<Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.muted }}>/h</Text>
          </Text>
          
          {/* Slots Bottom Right */}
          {slotsCount > 0 && (
            <View style={{ backgroundColor: `${colors.success}15`, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
              <Text style={{ color: colors.success, fontSize: 11, fontFamily: 'Satoshi-Bold' }}>
                {slotsCount} dispo
              </Text>
            </View>
          )}
        </View>

      </View>
    </Pressable>
  );
}

// Section Header Component
function SectionHeader({ title, onSeeAll }: { title: string; onSeeAll?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
      <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 18, color: colors.dark }}>
        {title}
      </Text>
      {onSeeAll && (
        <Pressable onPress={onSeeAll} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.primary }}>
            Tout voir
          </Text>
          <ChevronRight size={14} color={colors.primary} />
        </Pressable>
      )}
    </View>
  );
}

// Loading Skeletons
function FeaturedSkeleton() {
  return (
    <View style={{ width: FEATURED_CARD_WIDTH }}>
      <Skeleton width={FEATURED_CARD_WIDTH} height={FEATURED_CARD_WIDTH * 1.15} borderRadius={16} />
      <View style={{ marginTop: 8, paddingHorizontal: 2 }}>
        <Skeleton width={60} height={16} borderRadius={4} />
      </View>
    </View>
  );
}

function OtherStudioSkeleton() {
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderRadius: 16,
        marginBottom: 14,
        padding: 10,
        shadowColor: colors.dark,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <Skeleton width={110} height={110} borderRadius={12} />
      <View style={{ flex: 1, marginLeft: 14, justifyContent: 'space-between', paddingVertical: 4 }}>
        <View>
          <Skeleton width="80%" height={18} borderRadius={4} />
          <Skeleton width="50%" height={14} borderRadius={4} style={{ marginTop: 8 }} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
          <Skeleton width={60} height={22} borderRadius={4} />
          <Skeleton width={50} height={22} borderRadius={8} />
        </View>
      </View>
    </View>
  );
}

// Filter Chip Component
function FilterChip({ 
  label, 
  selected, 
  onPress 
}: { 
  label: string; 
  selected: boolean; 
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: selected ? colors.primary : colors.surface,
        borderWidth: 1,
        borderColor: selected ? colors.primary : colors.border,
        marginRight: 8,
      }}
    >
      <Text
        style={{
          fontFamily: 'Satoshi-Medium',
          fontSize: 14,
          color: selected ? '#fff' : colors.dark,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function DiscoverScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [maxPrice, setMaxPrice] = useState<number>(9999);
  const [minPrice, setMinPrice] = useState<number>(0);
  const [selectedEquipments, setSelectedEquipments] = useState<string[]>([]);
  const [minRating, setMinRating] = useState<number | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [showSkeleton, setShowSkeleton] = useState(true);

  // Minimum 1s skeleton for polished loading
  useEffect(() => {
    const timer = setTimeout(() => setShowSkeleton(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  // Animation for search bar
  const searchAnim = useRef(new Animated.Value(0)).current;

  // Toggle search bar with animation
  const toggleSearch = () => {
    const toValue = showSearch ? 0 : 1;
    setShowSearch(!showSearch);
    Animated.spring(searchAnim, {
      toValue,
      useNativeDriver: false,
      tension: 100,
      friction: 10,
    }).start();
    
    if (showSearch) {
      setSearchQuery('');
    }
  };

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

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

  // Sync price defaults with priceRange from API
  useEffect(() => {
    if (filterOptions?.priceRange?.max && maxPrice === 9999) {
      setMaxPrice(filterOptions.priceRange.max);
    }
    if (filterOptions?.priceRange?.min !== undefined && minPrice === 0) {
      setMinPrice(filterOptions.priceRange.min);
    }
  }, [filterOptions]);

  // Fetch studios
  const {
    data: studios,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['studios', debouncedSearch, selectedCity, minPrice, maxPrice, selectedEquipments, minRating],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (debouncedSearch.trim()) {
        params.append('search', debouncedSearch.trim());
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

      const url = params.toString() ? `/studios?${params.toString()}` : '/studios';
      const response = await apiClient.get<StudioWithSlots[]>(url);
      return response.data;
    },
    staleTime: 1000 * 60 * 2,
  });

  // Fade-in when content is ready
  const contentOpacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!isLoading && !showSkeleton) {
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    }
  }, [isLoading, showSkeleton]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const hideTabBar = useUIStore((s) => s.hideTabBar);
  const showTabBar = useUIStore((s) => s.showTabBar);

  // Show tab bar when this screen is focused (returning from studio detail/map)
  useFocusEffect(
    useCallback(() => {
      showTabBar();
    }, [showTabBar])
  );

  const handleStudioPress = (studioId: string) => {
    hideTabBar();
    router.push(`/(tabs)/discover/${studioId}`);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCity(null);
    setMinPrice(filterOptions?.priceRange?.min ?? 0);
    setMaxPrice(filterOptions?.priceRange?.max ?? 9999);
    setSelectedEquipments([]);
    setMinRating(null);
  };

  const priceRange = filterOptions?.priceRange ?? { min: 0, max: 500 };
  const hasModalFilters = selectedCity !== null || (filterOptions && (maxPrice < filterOptions.priceRange.max || minPrice > filterOptions.priceRange.min)) || selectedEquipments.length > 0 || minRating !== null;
  const hasActiveFilters = searchQuery.length > 0 || hasModalFilters;
  const studioList = useMemo(() => {
    let list = studios ?? [];
    // Client-side rating filter (not supported by backend)
    if (minRating !== null) {
      list = list.filter((s) => (s.rating ?? 0) >= minRating);
    }
    return list;
  }, [studios, minRating]);
  const cities = filterOptions?.cities ?? [];

  // Featured: only rated studios, sorted by rating (top 4)
  const ratedStudios = studioList
    .filter(s => (s.rating ?? 0) > 0)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 4);
  
  // Other studios: all studios not in featured section
  const featuredIds = new Set(ratedStudios.map(s => s.id));
  const otherStudios = studioList.filter(s => !featuredIds.has(s.id));

  // Search bar animated height
  const searchBarHeight = searchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 64],
  });

  const searchBarOpacity = searchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      {/* Compact Header */}
      <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 12 }}>
            <Logo size={28} color={colors.dark} />
            <Text
              style={{
                fontFamily: 'Poppins-SemiBold',
                fontSize: 24,
                color: colors.dark,
                marginLeft: 12,
              }}
            >
              Découvrir
            </Text>
          </View>

          {/* Action Buttons */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {/* Map Button */}
            <Pressable
              onPress={() => { hideTabBar(); router.push('/(tabs)/discover/map'); }}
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
              <MapLocationDot size={18} color={colors.dark} />
            </Pressable>

            {/* Search Button */}
            <Pressable
              onPress={toggleSearch}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: showSearch ? colors.primary : colors.surface,
                borderWidth: 1.5,
                borderColor: showSearch ? colors.primary : colors.border,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              {showSearch ? (
                <Xmark size={18} color="#fff" />
              ) : (
                <Search size={18} color={colors.dark} />
              )}
            </Pressable>

            {/* Filter Button */}
            <Pressable
              onPress={() => setShowFilterModal(true)}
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
              <Filter size={18} color={hasModalFilters ? '#fff' : colors.dark} />
              {hasModalFilters && (
                <View style={{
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
                }}>
                  <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 9, color: '#fff' }}>
                    {[selectedCity !== null, filterOptions && (maxPrice < filterOptions.priceRange.max || minPrice > filterOptions.priceRange.min), selectedEquipments.length > 0, minRating !== null].filter(Boolean).length}
                  </Text>
                </View>
              )}
            </Pressable>
          </View>
        </View>

        {/* Animated Search Bar */}
        <Animated.View
          style={{
            height: searchBarHeight,
            opacity: searchBarOpacity,
            overflow: 'hidden',
            marginTop: 12,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.surface,
              borderRadius: 14,
              paddingHorizontal: 14,
              borderWidth: 1.5,
              borderColor: colors.border,
              height: 48,
            }}
          >
            <Search size={18} color={colors.muted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Rechercher studios, villes..."
              placeholderTextColor={colors.muted}
              style={{
                flex: 1,
                paddingVertical: 10,
                paddingHorizontal: 10,
                fontFamily: 'Satoshi-Medium',
                fontSize: 15,
                color: colors.dark,
              }}
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery('')} style={{ padding: 4 }}>
                <Xmark size={16} color={colors.muted} />
              </Pressable>
            )}
          </View>
        </Animated.View>

        {/* Active Filters Summary */}
        {hasActiveFilters && (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
            <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.muted, flex: 1 }}>
              {studioList.length} résultat{studioList.length !== 1 ? 's' : ''}
            </Text>
            <Pressable onPress={clearFilters} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Xmark size={14} color={colors.error} />
              <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.error, marginLeft: 4 }}>
                Effacer
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Main Content */}
      {(isLoading || showSkeleton) && (
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
          {/* Top Rated Skeletons */}
          <View style={{ marginTop: 16 }}>
            <View style={{ paddingHorizontal: 20, marginBottom: 14 }}>
              <Skeleton width={140} height={18} borderRadius={4} />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: FEATURED_CARD_GAP }}>
              <FeaturedSkeleton />
              <FeaturedSkeleton />
              <FeaturedSkeleton />
            </ScrollView>
          </View>

          {/* Other Studios Skeletons */}
          <View style={{ paddingHorizontal: 20, marginTop: 28 }}>
            <View style={{ marginBottom: 14 }}>
              <Skeleton width={200} height={18} borderRadius={4} />
            </View>
            <OtherStudioSkeleton />
            <OtherStudioSkeleton />
            <OtherStudioSkeleton />
          </View>
        </ScrollView>
      )}

      {!(isLoading || showSkeleton) && (
        <Animated.View style={{ opacity: contentOpacity, flex: 1 }}>
        {isError ? (
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 40,
          }}
        >
          <Text style={{ fontSize: 56, marginBottom: 20 }}>😕</Text>
          <Text
            style={{
              fontFamily: 'Satoshi-Bold',
              fontSize: 20,
              color: colors.dark,
              textAlign: 'center',
            }}
          >
            Une erreur est survenue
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
            {error instanceof Error ? error.message : 'Impossible de charger les studios'}
          </Text>
          <Pressable
            onPress={() => refetch()}
            style={{
              marginTop: 28,
              backgroundColor: colors.primary,
              paddingHorizontal: 32,
              paddingVertical: 14,
              borderRadius: 14,
            }}
          >
            <Text style={{ color: '#fff', fontFamily: 'Satoshi-Bold', fontSize: 16 }}>
              Réessayer
            </Text>
          </Pressable>
        </View>
      ) : studioList.length === 0 ? (
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 40,
          }}
        >
          <Text style={{ fontSize: 56, marginBottom: 20 }}>🎵</Text>
          <Text
            style={{
              fontFamily: 'Satoshi-Bold',
              fontSize: 20,
              color: colors.dark,
              textAlign: 'center',
            }}
          >
            Aucun studio trouvé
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
            {hasActiveFilters
              ? 'Essayez de modifier vos filtres'
              : 'Les studios apparaîtront ici'}
          </Text>
          {hasActiveFilters && (
            <Pressable
              onPress={clearFilters}
              style={{
                marginTop: 20,
                paddingHorizontal: 24,
                paddingVertical: 12,
                borderRadius: 12,
                borderWidth: 2,
                borderColor: colors.primary,
              }}
            >
              <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 14, color: colors.primary }}>
                Effacer les filtres
              </Text>
            </Pressable>
          )}
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        >
          {/* Top Rated Studios - Horizontal Carousel (hidden when city filter active) */}
          {ratedStudios.length > 0 && !selectedCity && (
            <View style={{ marginTop: 16 }}>
              <View style={{ paddingHorizontal: 20 }}>
                <SectionHeader title="Les mieux notés" />
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 20, gap: FEATURED_CARD_GAP }}
                decelerationRate="fast"
              >
                {ratedStudios.map((studio) => (
                  <FeaturedStudioCard
                    key={studio.id}
                    studio={studio}
                    onPress={() => handleStudioPress(studio.id)}
                  />
                ))}
              </ScrollView>
            </View>
          )}

          {/* Studios List — when city filter is active show ALL results, otherwise only non-featured */}
          {(selectedCity ? studioList.length > 0 : otherStudios.length > 0) && (
            <View style={{ paddingHorizontal: 0, marginTop: selectedCity ? 16 : 28, paddingBottom: 100 }}>
              <View style={{ paddingHorizontal: 20 }}>
                <SectionHeader title={selectedCity ? `Studios à ${selectedCity}` : 'Autres studios près de vous'} />
              </View>

              {/* City Filter Chips */}
              {cities.length > 0 && (
                <View style={{ marginBottom: 16 }}>
                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 20 }}
                  >
                    <FilterChip
                      label="Tous"
                      selected={selectedCity === null}
                      onPress={() => setSelectedCity(null)}
                    />
                    {cities.map((city) => (
                      <FilterChip
                        key={city}
                        label={city}
                        selected={selectedCity === city}
                        onPress={() => setSelectedCity(city)}
                      />
                    ))}
                  </ScrollView>
                </View>
              )}

              <View style={{ paddingHorizontal: 20 }}>
                {(selectedCity ? studioList : otherStudios).map((studio) => (
                  <OtherStudioCard
                    key={studio.id}
                    studio={studio}
                    onPress={() => handleStudioPress(studio.id)}
                  />
                ))}
              </View>
            </View>
          )}

          {/* If no rated studios, show all in list format */}
          {ratedStudios.length === 0 && studioList.length > 0 && (
            <View style={{ paddingHorizontal: 0, marginTop: 16, paddingBottom: 100 }}>
              <View style={{ paddingHorizontal: 20 }}>
                <SectionHeader title="Tous les studios" />
              </View>

              {/* City Filter Chips */}
              {cities.length > 0 && (
                <View style={{ marginBottom: 16 }}>
                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 20 }}
                  >
                    <FilterChip
                      label="Tous"
                      selected={selectedCity === null}
                      onPress={() => setSelectedCity(null)}
                    />
                    {cities.map((city) => (
                      <FilterChip
                        key={city}
                        label={city}
                        selected={selectedCity === city}
                        onPress={() => setSelectedCity(city)}
                      />
                    ))}
                  </ScrollView>
                </View>
              )}

              <View style={{ paddingHorizontal: 20 }}>
                {studioList.map((studio) => (
                  <OtherStudioCard
                    key={studio.id}
                    studio={studio}
                    onPress={() => handleStudioPress(studio.id)}
                  />
                ))}
              </View>
            </View>
          )}
        </ScrollView>
      )}
        </Animated.View>
      )}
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
