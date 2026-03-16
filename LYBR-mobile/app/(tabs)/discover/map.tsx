import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  Image,
  Dimensions,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Animated as RNAnimated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Marker, Region } from 'react-native-maps';
import { useQuery } from '@tanstack/react-query';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Location from 'expo-location';
import { apiClient } from '../../../src/services/api/client';
import { colors } from '../../../src/theme';
import { ArrowLeft, Filter, Star, LocationDot } from '../../../src/components/icons';
import FavoriteButton from '../../../src/components/FavoriteButton';
import SaveToListBottomSheet from '../../../src/components/SaveToListBottomSheet';
import { useFavorites } from '../../../src/hooks/useFavorites';
import { getIconComponent } from '../../../src/components/listIcons';
import FilterModal from '../../../src/components/FilterModal';
import type { FilterState, FilterOptions } from '../../../src/components/FilterModal';
import type { Studio } from '../../../src/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 40;

// Lyon center (fallback if user location unavailable)
const LYON_REGION: Region = {
  latitude: 45.764,
  longitude: 4.8357,
  latitudeDelta: 0.06,
  longitudeDelta: 0.06,
};

interface StudioWithLocation extends Studio {
  location?: { lat: number; lng: number; latitude?: number; longitude?: number };
}

function getCoords(location: StudioWithLocation['location']) {
  if (!location) return null;
  const lat = location.lat ?? location.latitude;
  const lng = location.lng ?? location.longitude;
  if (lat == null || lng == null || isNaN(lat) || isNaN(lng)) return null;
  return { latitude: Number(lat), longitude: Number(lng) };
}

function getStudioImage(studio: Studio): string | null {
  if (studio.images && studio.images.length > 0) return studio.images[0];
  return null;
}

function getStudioCity(studio: Studio): string {
  return studio.address?.city || 'Lyon';
}

// Custom Marker — circular image with rating badge (matches screenshot)
function StudioMarkerView({
  studio,
  isSelected,
}: {
  studio: StudioWithLocation;
  isSelected: boolean;
}) {
  const imageUrl = getStudioImage(studio);
  const rating = studio.rating ?? 0;
  const borderColor = isSelected ? colors.accent : colors.dark;

  return (
    <View style={styles.markerContainer}>
      {/* Circular image */}
      <View
        style={[
          styles.markerImageWrapper,
          { borderColor },
        ]}
      >
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={styles.markerImage}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.markerImage, { backgroundColor: colors.light, justifyContent: 'center', alignItems: 'center' }]}>
            <Text style={{ fontSize: 18 }}>🎵</Text>
          </View>
        )}
      </View>

      {/* Rating badge */}
      {rating > 0 && (
        <View style={styles.markerRatingBadge}>
          <Star size={8} color={colors.warning} />
          <Text style={styles.markerRatingText}>{rating.toFixed(1)}</Text>
        </View>
      )}
    </View>
  );
}

// Bottom Studio Card — matches screenshot exactly (no message icon)
function StudioCard({
  studio,
  onBook,
  isFavorited,
  onToggleFavorite,
  onSaveToList,
  listIconComponent,
  onRemoveFromList,
}: {
  studio: StudioWithLocation;
  onBook: () => void;
  isFavorited?: boolean;
  onToggleFavorite?: (id: string) => void;
  onSaveToList?: (id: string) => void;
  listIconComponent?: React.ComponentType<{ size: number; color: string }>;
  onRemoveFromList?: () => void;
}) {
  const imageUrl = getStudioImage(studio);
  const city = getStudioCity(studio);
  const rating = studio.rating ?? 0;
  const price = studio.priceHour ?? 0;

  return (
    <View style={styles.card}>
      <View style={styles.cardInner}>
        {/* Studio Image */}
        <View style={styles.cardImageWrapper}>
          {imageUrl ? (
            <Image
              source={{ uri: imageUrl }}
              style={styles.cardImage}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.cardImage, { backgroundColor: colors.light, justifyContent: 'center', alignItems: 'center' }]}>
              <Text style={{ fontSize: 36 }}>🎵</Text>
            </View>
          )}
        </View>

        {/* Studio Info */}
        <View style={styles.cardInfo}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardName} numberOfLines={1}>
              {studio.name}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {rating > 0 && (
                <View style={[styles.cardRating, { marginRight: onToggleFavorite ? 8 : 0 }]}>
                  <Star size={14} color={colors.warning} />
                  <Text style={styles.cardRatingText}>{rating.toFixed(1)}</Text>
                </View>
              )}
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
            </View>
          </View>

          <View style={styles.cardLocation}>
            <LocationDot size={11} color={colors.muted} />
            <Text style={styles.cardCity}>{city}</Text>
          </View>

          <Text style={styles.cardPrice}>
            {price} €
            <Text style={styles.cardPriceUnit}>/ heure</Text>
          </Text>
        </View>
      </View>

      {/* Book button — full width */}
      <Pressable onPress={onBook} style={styles.bookButton}>
        <Text style={styles.bookButtonText}>Réservez maintenant</Text>
      </Pressable>
    </View>
  );
}

export default function MapScreen() {
  const router = useRouter();
  const { studioId: preSelectedStudioId } = useLocalSearchParams<{ studioId?: string }>();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const [selectedStudio, setSelectedStudio] = useState<StudioWithLocation | null>(null);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [maxPrice, setMaxPrice] = useState(9999);
  const [minPrice, setMinPrice] = useState(0);
  const [selectedEquipments, setSelectedEquipments] = useState<string[]>([]);
  const [minRating, setMinRating] = useState<number | null>(null);
  const [saveToListStudioId, setSaveToListStudioId] = useState<string | null>(null);
  const cardAnim = useRef(new RNAnimated.Value(0)).current;
  const markerPressedRef = useRef(false);
  const hasAutoSelected = useRef(false);

  // Fetch filter options
  const { data: filterOptions } = useQuery({
    queryKey: ['filter-options'],
    queryFn: async () => {
      try {
        const response = await apiClient.get<FilterOptions>('/studios/filters/options');
        return response.data;
      } catch {
        return { cities: [], priceRange: { min: 0, max: 500 }, equipmentOptions: [] } as FilterOptions;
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

  // Request user location
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setUserLocation({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });
      }
    })();
  }, []);

  const { data: studios = [], isLoading } = useQuery({
    queryKey: ['studios-map', selectedCity, minPrice, maxPrice, selectedEquipments, minRating],
    queryFn: async () => {
      const params = new URLSearchParams();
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
      const { data } = await apiClient.get<StudioWithLocation[]>(url);
      return data;
    },
    staleTime: 1000 * 60 * 2,
  });

  // Client-side rating filter
  const filteredStudios = useMemo(() => {
    if (minRating === null) return studios;
    return studios.filter((s) => (s.rating ?? 0) >= minRating);
  }, [studios, minRating]);

  const studioIds = useMemo(() => filteredStudios.map((s) => s.id), [filteredStudios]);
  const { isFavorited, toggleFavorite, getListIcon, removeFromList } = useFavorites(studioIds);

  const hasModalFilters = selectedCity !== null || (filterOptions && (maxPrice < filterOptions.priceRange.max || minPrice > filterOptions.priceRange.min)) || selectedEquipments.length > 0 || minRating !== null;
  const priceRange = filterOptions?.priceRange ?? { min: 0, max: 500 };
  const cities = filterOptions?.cities ?? [];

  const studiosWithCoords = filteredStudios
    .map((s) => ({ studio: s, coords: getCoords(s.location) }))
    .filter((x): x is { studio: StudioWithLocation; coords: { latitude: number; longitude: number } } => x.coords !== null);

  // Fit map to markers on first load (skip if a studio is pre-selected)
  useEffect(() => {
    if (preSelectedStudioId) return;
    if (studiosWithCoords.length > 0 && mapRef.current) {
      const coords = studiosWithCoords.map((x) => x.coords);
      // Include user location in the fit if available
      if (userLocation) {
        coords.push(userLocation);
      }
      setTimeout(() => {
        mapRef.current?.fitToCoordinates(coords, {
          edgePadding: { top: 120, right: 60, bottom: 200, left: 60 },
          animated: true,
        });
      }, 500);
    }
  }, [studiosWithCoords.length, userLocation, preSelectedStudioId]);

  const handleMarkerPress = useCallback((studio: StudioWithLocation) => {
    markerPressedRef.current = true;
    setTimeout(() => { markerPressedRef.current = false; }, 500);

    setSelectedStudio(studio);
    // Reset and animate card in
    cardAnim.setValue(0);
    RNAnimated.spring(cardAnim, {
      toValue: 1,
      damping: 18,
      stiffness: 200,
      mass: 0.8,
      useNativeDriver: true,
    }).start();

    const coords = getCoords(studio.location);
    if (coords && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          ...coords,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        },
        400
      );
    }
  }, []);

  // Auto-select studio when navigated from studio detail page
  useEffect(() => {
    if (preSelectedStudioId && studiosWithCoords.length > 0 && !hasAutoSelected.current) {
      const found = studiosWithCoords.find(({ studio }) => studio.id === preSelectedStudioId);
      if (found) {
        hasAutoSelected.current = true;
        setTimeout(() => handleMarkerPress(found.studio), 500);
      }
    }
  }, [preSelectedStudioId, studiosWithCoords.length, handleMarkerPress]);

  const handleBook = useCallback(() => {
    if (selectedStudio) {
      router.push(`/(tabs)/discover/${selectedStudio.id}`);
    }
  }, [selectedStudio, router]);

  const handleDismissCard = useCallback(() => {
    // Ignore if a marker was just tapped (prevents double-fire)
    if (markerPressedRef.current) return;

    RNAnimated.timing(cardAnim, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true,
    }).start(() => setSelectedStudio(null));
  }, [cardAnim]);

  // Initial region: user location if available, else Lyon
  const initialRegion = userLocation
    ? { ...userLocation, latitudeDelta: 0.06, longitudeDelta: 0.06 }
    : LYON_REGION;

  return (
    <View style={styles.container}>
      {/* Map */}
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        initialRegion={initialRegion}
        showsUserLocation={true}
        showsMyLocationButton={false}
        showsCompass={false}
        onPress={handleDismissCard}
      >
        {studiosWithCoords.map(({ studio, coords }) => (
          <Marker
            key={studio.id}
            coordinate={coords}
            onPress={() => handleMarkerPress(studio)}
            tracksViewChanges={false}
          >
            <StudioMarkerView
              studio={studio}
              isSelected={selectedStudio?.id === studio.id}
            />
          </Marker>
        ))}
      </MapView>

      {/* Header — individual floating pill containers */}
      <View style={[styles.headerSafe, { paddingTop: insets.top + 8 }]}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={styles.headerPill}
          >
            <ArrowLeft size={16} color={colors.dark} />
          </Pressable>

          <View style={styles.headerTitlePill}>
            <Text style={styles.headerTitle}>Studios à proximité</Text>
          </View>

          <Pressable
            onPress={() => setShowFilterModal(true)}
            style={[
              styles.headerPill,
              hasModalFilters && { backgroundColor: colors.primary, borderWidth: 0 },
            ]}
          >
            <Filter size={16} color={hasModalFilters ? '#fff' : colors.dark} />
          </Pressable>
        </View>
      </View>

      {/* Loading indicator */}
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}

      {/* Bottom Studio Card — animated */}
      {selectedStudio && (
        <RNAnimated.View
          style={[
            styles.cardContainer,
            { paddingBottom: insets.bottom + 12 },
            {
              transform: [
                {
                  translateY: cardAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [300, 0],
                  }),
                },
              ],
              opacity: cardAnim,
            },
          ]}
        >
          <StudioCard
            studio={selectedStudio}
            onBook={handleBook}
            isFavorited={isFavorited(selectedStudio.id)}
            onToggleFavorite={toggleFavorite}
            onSaveToList={setSaveToListStudioId}
            listIconComponent={getIconComponent(getListIcon(selectedStudio.id)) ?? undefined}
            onRemoveFromList={() => removeFromList(selectedStudio.id)}
          />
        </RNAnimated.View>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Header — no shared background, each element in its own pill
  headerSafe: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  headerPill: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  headerTitlePill: {
    backgroundColor: '#fff',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 24,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  headerTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 15,
    color: colors.dark,
  },

  // Loading
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.6)',
    zIndex: 5,
  },

  // Marker — no pointer, just circle + badge
  markerContainer: {
    alignItems: 'center',
    width: 56,
  },
  markerImageWrapper: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 3,
    overflow: 'hidden',
    backgroundColor: colors.light,
  },
  markerImage: {
    width: '100%',
    height: '100%',
    borderRadius: 24,
  },
  markerRatingBadge: {
    position: 'absolute',
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 3,
  },
  markerRatingText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 9,
    color: colors.dark,
    marginLeft: 2,
  },

  // Bottom Card
  cardContainer: {
    position: 'absolute',
    bottom: 0,
    left: 20,
    right: 20,
    zIndex: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
  },
  cardInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardImageWrapper: {
    width: 90,
    height: 90,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: colors.light,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardInfo: {
    flex: 1,
    marginLeft: 14,
    justifyContent: 'center',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardName: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: colors.dark,
    flex: 1,
    marginRight: 8,
  },
  cardRating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardRatingText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: colors.dark,
    marginLeft: 4,
  },
  cardLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  cardCity: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: colors.muted,
    marginLeft: 4,
  },
  cardPrice: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: colors.accent,
    marginTop: 8,
  },
  cardPriceUnit: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 12,
    color: colors.muted,
  },

  // Book button
  bookButton: {
    backgroundColor: colors.dark,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 14,
  },
  bookButtonText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 15,
    color: '#fff',
  },
});
