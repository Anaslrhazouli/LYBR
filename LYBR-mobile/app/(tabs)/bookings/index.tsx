import { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  Pressable,
  Image,
  StyleSheet,
  Dimensions,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery } from '@tanstack/react-query';
import { useRouter, useFocusEffect } from 'expo-router';
import { apiClient } from '../../../src/services/api/client';
import { colors } from '../../../src/theme';
import { useUIStore } from '../../../src/stores/uiStore';
import type { Booking, PaginatedResponse } from '../../../src/types';
import { Skeleton } from '../../../src/components/ui/Skeleton';
import { Calendar, CalendarDays, List, Clock, LocationDot, Star, ArrowRight, ChevronRight, ChevronDown } from '../../../src/components/icons';
import BookingsCalendar from '../../../src/components/BookingsCalendar';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type BookingStatus = 'confirmed' | 'cancelled' | 'completed' | 'refunded';

const STATUS_CONFIG: Record<BookingStatus, { label: string; variant: 'default' | 'success' | 'error' | 'warning' | 'info'; color: string; bgColor: string }> = {
  confirmed: { label: 'Confirmée', variant: 'success', color: colors.success, bgColor: `${colors.success}15` },
  cancelled: { label: 'Annulée', variant: 'error', color: colors.error, bgColor: `${colors.error}15` },
  completed: { label: 'Terminée', variant: 'info', color: colors.info, bgColor: `${colors.info}15` },
  refunded: { label: 'Remboursée', variant: 'default', color: colors.muted, bgColor: `${colors.muted}15` },
};

type FilterTab = 'all' | 'upcoming' | 'past';
type StatusFilter = 'confirmed' | 'confirmed_rated' | 'refunded' | 'all';

interface BookingWithStudio extends Omit<Booking, 'studio'> {
  studio?: {
    name: string;
    address?: { city?: string; street?: string; postalCode?: string; country?: string };
    location?: string;
    images?: string[];
  };
  review?: {
    id: string;
    rating: number;
  };
  canReview?: boolean;
  amount?: number | string;
}

function getStudioImage(studio?: BookingWithStudio['studio']): string | null {
  if (studio?.images && studio.images.length > 0) {
    return studio.images[0];
  }
  return null;
}

function getStudioCity(studio?: BookingWithStudio['studio']): string {
  if (studio?.address?.city) {
    return studio.address.city;
  }
  return 'Non définie';
}

function calculateDuration(start: Date, end: Date): number {
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60) * 10) / 10;
}

// Modern Booking Card Component
function BookingCard({ booking, onPress }: { booking: BookingWithStudio; onPress: () => void }) {
  const startDate = new Date(booking.slotStart);
  const endDate = new Date(booking.slotEnd);
  const duration = calculateDuration(startDate, endDate);
  const isPast = endDate < new Date();
  
  const formattedDay = startDate.toLocaleDateString('fr-FR', { day: 'numeric' });
  const formattedMonth = startDate.toLocaleDateString('fr-FR', { month: 'short' }).toUpperCase();
  
  const formattedTimeStart = startDate.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  
  const formattedTimeEnd = endDate.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const statusConfig = STATUS_CONFIG[booking.status as BookingStatus] ?? STATUS_CONFIG.confirmed;
  const imageUrl = getStudioImage(booking.studio);
  const city = getStudioCity(booking.studio);

  return (
    <Pressable onPress={onPress}>
      {({ pressed }) => (
        <View style={[styles.card, isPast && styles.cardPast, pressed && styles.cardPressed]}>
          {/* Studio Image */}
          <View style={styles.imageContainer}>
            {imageUrl ? (
              <Image source={{ uri: imageUrl }} style={styles.studioImage} resizeMode="cover" />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Text style={styles.imageEmoji}>🎵</Text>
              </View>
            )}
            {/* Duration pill on image */}
            <View style={styles.durationPill}>
              <Clock size={10} color="#fff" />
              <Text style={styles.durationText}>{duration}h</Text>
            </View>
          </View>

          {/* Info */}
          <View style={styles.infoContainer}>
            <View style={styles.infoHeader}>
              <Text style={styles.studioName} numberOfLines={1}>{booking.studio?.name ?? 'Studio'}</Text>
              <View style={[styles.statusBadge, { backgroundColor: statusConfig.bgColor }]}>
                <Text style={[styles.statusText, { color: statusConfig.color }]}>{statusConfig.label}</Text>
              </View>
            </View>

            <View style={styles.locationRow}>
              <LocationDot size={11} color={colors.muted} />
              <Text style={styles.locationText}>{city}</Text>
            </View>

            {/* Date inside card */}
            <View style={styles.dateTimeRow}>
              <View style={styles.dateInCard}>
                <Text style={styles.dateInCardDay}>{formattedDay}</Text>
                <Text style={styles.dateInCardMonth}>{formattedMonth}</Text>
              </View>
              <View style={styles.timeBlock}>
                <Text style={styles.timeText}>{formattedTimeStart}</Text>
                <ArrowRight size={10} color={colors.muted} />
                <Text style={styles.timeText}>{formattedTimeEnd}</Text>
              </View>
            </View>

            <View style={styles.bottomRow}>
              <Text style={styles.priceText}>€{booking.amount ?? 0}</Text>
              
              {booking.review && (
                <View style={styles.ratingContainer}>
                  <Star size={12} color={colors.warning} />
                  <Text style={styles.ratingText}>{booking.review.rating}</Text>
                </View>
              )}
              
              {booking.canReview && !booking.review && (
                <View style={styles.reviewBadge}>
                  <Star size={10} color={colors.success} />
                  <Text style={styles.reviewBadgeText}>À noter</Text>
                </View>
              )}
            </View>
          </View>
        </View>
      )}
    </Pressable>
  );
}

// Featured Upcoming Card (larger card for next session)
function FeaturedBookingCard({ booking, onPress }: { booking: BookingWithStudio; onPress: () => void }) {
  const startDate = new Date(booking.slotStart);
  const endDate = new Date(booking.slotEnd);
  const duration = calculateDuration(startDate, endDate);
  
  const formattedDate = startDate.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  
  const formattedTimeStart = startDate.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  
  const formattedTimeEnd = endDate.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const statusConfig = STATUS_CONFIG[booking.status as BookingStatus] ?? STATUS_CONFIG.confirmed;
  const imageUrl = getStudioImage(booking.studio);
  const city = getStudioCity(booking.studio);

  // Calculate countdown
  const now = new Date();
  const diffMs = startDate.getTime() - now.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  
  let countdownText = '';
  if (diffDays > 0) {
    countdownText = `Dans ${diffDays}j ${diffHours}h`;
  } else if (diffHours > 0) {
    countdownText = `Dans ${diffHours}h`;
  } else {
    countdownText = 'Bientôt !';
  }

  return (
    <Pressable onPress={onPress}>
      {({ pressed }) => (
        <View style={[styles.featuredCard, pressed && styles.featuredCardPressed]}>
          {/* Background Image with Gradient */}
          <View style={styles.featuredImageWrapper}>
            {imageUrl ? (
              <Image source={{ uri: imageUrl }} style={styles.featuredImage} resizeMode="cover" />
            ) : (
              <View style={styles.featuredPlaceholder}>
                <Text style={styles.featuredPlaceholderEmoji}>🎵</Text>
              </View>
            )}
            <LinearGradient
              colors={['transparent', `${colors.dark}50`, `${colors.dark}EE`]}
              style={styles.featuredGradient}
            />
            
            {/* Top badges */}
            <View style={styles.featuredTopRow}>
              <View style={styles.nextSessionBadge}>
                <Text style={styles.nextSessionText}>Prochaine session</Text>
              </View>
              <View style={styles.featuredRightBadges}>
                <View style={styles.featuredDurationBadge}>
                  <Clock size={12} color="#fff" />
                  <Text style={styles.featuredDurationText}>{duration}h</Text>
                </View>
                <View style={[styles.statusBadgeFeatured, { backgroundColor: statusConfig.color }]}>
                  <Text style={styles.statusTextFeatured}>{statusConfig.label}</Text>
                </View>
              </View>
            </View>
            
            {/* Content overlay */}
            <View style={styles.featuredContent}>
              <Text style={styles.featuredStudioName}>{booking.studio?.name ?? 'Studio'}</Text>
              
              <View style={styles.featuredLocation}>
                <LocationDot size={12} color="rgba(255,255,255,0.8)" />
                <Text style={styles.featuredLocationText}>{city}</Text>
              </View>
              
              <View style={styles.featuredInfoRow}>
                <View style={styles.featuredInfoItem}>
                  <Calendar size={14} color={colors.accent} />
                  <Text style={styles.featuredInfoText}>{formattedDate}</Text>
                </View>
              </View>
              
              <View style={styles.featuredBottomRow}>
                <View style={styles.featuredTimeBlock}>
                  <Text style={styles.featuredTimeLabel}>Horaire</Text>
                  <Text style={styles.featuredTimeValue}>{formattedTimeStart} - {formattedTimeEnd}</Text>
                </View>
                
                <View style={styles.featuredCountdown}>
                  <Text style={styles.featuredCountdownText}>{countdownText}</Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      )}
    </Pressable>
  );
}

// Loading Skeleton
function BookingCardSkeleton() {
  return (
    <View style={styles.card}>
      <Skeleton width={90} height={90} borderRadius={12} />
      <View style={styles.infoContainer}>
        <Skeleton width="70%" height={16} borderRadius={4} />
        <Skeleton width="40%" height={12} borderRadius={4} style={{ marginTop: 6 }} />
        <Skeleton width="60%" height={12} borderRadius={4} style={{ marginTop: 6 }} />
        <Skeleton width={60} height={18} borderRadius={4} style={{ marginTop: 8 }} />
      </View>
    </View>
  );
}

function FeaturedSkeleton() {
  return (
    <View style={[styles.featuredCard, { backgroundColor: colors.light }]}>
      <View style={styles.featuredImageWrapper}>
        <Skeleton width="100%" height="100%" borderRadius={20} />
      </View>
    </View>
  );
}

type ViewMode = 'list' | 'calendar';

export default function BookingsScreen() {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('confirmed');
  const [showStatusPicker, setShowStatusPicker] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(true);

  // Minimum 1s skeleton for polished loading
  useEffect(() => {
    const timer = setTimeout(() => setShowSkeleton(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['bookings', activeTab],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('page', '1');
      params.append('limit', '50');

      const response = await apiClient.get<PaginatedResponse<BookingWithStudio>>(
        `/bookings?${params.toString()}`
      );
      return response.data;
    },
    staleTime: 1000 * 60 * 2,
  });

  // Calendar query — fetch all bookings when calendar view is active
  const { data: calendarData, isLoading: calendarLoading, error: calendarError } = useQuery({
    queryKey: ['bookings-calendar'],
    queryFn: async () => {
      // Fetch all pages (backend max 100 per page)
      let allBookings: BookingWithStudio[] = [];
      let page = 1;
      let hasMore = true;
      while (hasMore) {
        const response = await apiClient.get<PaginatedResponse<BookingWithStudio>>(
          `/bookings?limit=100&page=${page}`
        );
        const pageData = response.data;
        allBookings = [...allBookings, ...(pageData.data ?? [])];
        hasMore = pageData.meta?.hasNextPage ?? (allBookings.length < (pageData.meta?.total ?? 0));
        page++;
      }
      return { data: allBookings, meta: { total: allBookings.length, page: 1, limit: allBookings.length, totalPages: 1 } };
    },
    enabled: viewMode === 'calendar',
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

  // Show tab bar when this screen is focused (returning from booking detail)
  useFocusEffect(
    useCallback(() => {
      showTabBar();
    }, [showTabBar])
  );

  const handleBookingPress = (bookingId: string) => {
    hideTabBar();
    router.push(`/(tabs)/bookings/${bookingId}`);
  };

  // Filter bookings by status first
  const statusFilteredBookings = (data?.data ?? []).filter((booking) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'confirmed') return booking.status === 'confirmed';
    if (statusFilter === 'confirmed_rated') return booking.status === 'confirmed' && booking.review;
    if (statusFilter === 'refunded') return booking.status === 'refunded';
    return true;
  });

  // Filter bookings by time tab
  const filteredBookings = statusFilteredBookings.filter((booking) => {
    const endDate = new Date(booking.slotEnd);
    const now = new Date();

    if (activeTab === 'upcoming') {
      return endDate >= now;
    }
    if (activeTab === 'past') {
      return endDate < now;
    }
    return true;
  });

  // Get next upcoming CONFIRMED booking for featured card
  const upcomingBookings = (data?.data ?? [])
    .filter((b) => new Date(b.slotEnd) >= new Date() && b.status === 'confirmed')
    .sort((a, b) => new Date(a.slotStart).getTime() - new Date(b.slotStart).getTime());
  
  const nextBooking = upcomingBookings[0];
  
  // Remove featured from list if showing all
  const listBookings = activeTab === 'all' && nextBooking 
    ? filteredBookings.filter(b => b.id !== nextBooking.id)
    : filteredBookings;

  const tabs: { key: FilterTab; label: string; count?: number }[] = [
    { key: 'all', label: 'Toutes', count: statusFilteredBookings.length },
    { key: 'upcoming', label: 'À venir', count: statusFilteredBookings.filter(b => new Date(b.slotEnd) >= new Date()).length },
    { key: 'past', label: 'Passées', count: statusFilteredBookings.filter(b => new Date(b.slotEnd) < new Date()).length },
  ];

  const statusFilters: { key: StatusFilter; label: string }[] = [
    { key: 'confirmed', label: 'Confirmées' },
    { key: 'confirmed_rated', label: 'Confirmées & notées' },
    { key: 'refunded', label: 'Remboursées' },
    { key: 'all', label: 'Toutes' },
  ];

  const currentStatusLabel = statusFilters.find(f => f.key === statusFilter)?.label ?? 'Confirmées';

  const renderHeader = () => (
    <View>
      {/* Featured Card (only on 'all' tab with upcoming booking) */}
      {activeTab === 'all' && nextBooking && !isLoading && (
        <View style={styles.featuredSection}>
          <FeaturedBookingCard 
            booking={nextBooking} 
            onPress={() => handleBookingPress(nextBooking.id)} 
          />
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Mes Sessions</Text>
          <Text style={styles.headerSubtitle}>
            {upcomingBookings.length > 0 
              ? `${upcomingBookings.length} session${upcomingBookings.length > 1 ? 's' : ''} à venir`
              : 'Aucune session planifiée'}
          </Text>
        </View>
        
        {/* Status Filter Button */}
        <Pressable 
          onPress={() => setShowStatusPicker(!showStatusPicker)}
          style={styles.statusFilterButton}
        >
          <Text style={styles.statusFilterText}>{currentStatusLabel}</Text>
          <ChevronDown size={14} color={colors.dark} />
        </Pressable>
      </View>

      {/* Status Picker Dropdown */}
      {showStatusPicker && (
        <View style={styles.statusPickerOverlay}>
          <Pressable style={styles.statusPickerBackdrop} onPress={() => setShowStatusPicker(false)} />
          <View style={styles.statusPickerContainer}>
            {statusFilters.map((filter) => (
              <Pressable
                key={filter.key}
                onPress={() => {
                  setStatusFilter(filter.key);
                  setShowStatusPicker(false);
                }}
                style={[
                  styles.statusPickerItem,
                  statusFilter === filter.key && styles.statusPickerItemActive,
                ]}
              >
                <Text style={[
                  styles.statusPickerItemText,
                  statusFilter === filter.key && styles.statusPickerItemTextActive,
                ]}>
                  {filter.label}
                </Text>
                {statusFilter === filter.key && (
                  <View style={styles.statusPickerCheck} />
                )}
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* View Mode Toggle */}
      <View style={styles.viewModeToggle}>
        <Pressable
          onPress={() => setViewMode('list')}
          style={[styles.viewModeBtn, viewMode === 'list' && styles.viewModeBtnActive]}
        >
          <List size={13} color={viewMode === 'list' ? '#fff' : colors.muted} />
          <Text style={[styles.viewModeBtnText, viewMode === 'list' && styles.viewModeBtnTextActive]}>Liste</Text>
        </Pressable>
        <Pressable
          onPress={() => setViewMode('calendar')}
          style={[styles.viewModeBtn, viewMode === 'calendar' && styles.viewModeBtnActive]}
        >
          <CalendarDays size={13} color={viewMode === 'calendar' ? '#fff' : colors.muted} />
          <Text style={[styles.viewModeBtnText, viewMode === 'calendar' && styles.viewModeBtnTextActive]}>Calendrier</Text>
        </Pressable>
      </View>

      {/* Filter Tabs - Pills style (list view only) */}
      {viewMode === 'list' && <View style={styles.tabsContainer}>
        {tabs.map((tab) => (
          <Pressable
            key={tab.key}
            onPress={() => setActiveTab(tab.key)}
            style={[
              styles.tab,
              activeTab === tab.key && styles.tabActive,
            ]}
          >
            <Text style={[
              styles.tabText,
              activeTab === tab.key && styles.tabTextActive,
            ]}>
              {tab.label}
            </Text>
            {tab.count !== undefined && tab.count > 0 && (
              <View style={[
                styles.tabCount,
                activeTab === tab.key && styles.tabCountActive,
              ]}>
                <Text style={[
                  styles.tabCountText,
                  activeTab === tab.key && styles.tabCountTextActive,
                ]}>
                  {tab.count}
                </Text>
              </View>
            )}
          </Pressable>
        ))}
      </View>}

      {/* Calendar View */}
      {viewMode === 'calendar' && (
        <BookingsCalendar
          bookings={calendarData?.data ?? []}
          role="artist"
          onBookingPress={(booking) => handleBookingPress(booking.id)}
          isLoading={calendarLoading}
        />
      )}

      {/* List Content */}
      {viewMode === 'list' && (isLoading || showSkeleton) && (
        <View style={styles.loadingContainer}>
          {activeTab === 'all' && <FeaturedSkeleton />}
          <BookingCardSkeleton />
          <BookingCardSkeleton />
          <BookingCardSkeleton />
        </View>
      )}

      {viewMode === 'list' && !(isLoading || showSkeleton) && (
        <Animated.View style={{ opacity: contentOpacity, flex: 1 }}>
        {isError ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>😕</Text>
          <Text style={styles.emptyTitle}>Oups, une erreur</Text>
          <Text style={styles.emptyMessage}>
            {error instanceof Error ? error.message : 'Impossible de charger les réservations'}
          </Text>
          <Pressable onPress={() => refetch()} style={styles.retryButton}>
            <Text style={styles.retryButtonText}>Réessayer</Text>
          </Pressable>
        </View>
      ) : filteredBookings.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconContainer}>
            <Calendar size={32} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>Aucune réservation</Text>
          <Text style={styles.emptyMessage}>
            {activeTab === 'upcoming'
              ? "Vous n'avez pas de session à venir"
              : activeTab === 'past'
              ? "Vous n'avez pas encore de session passée"
              : 'Vos sessions réservées apparaîtront ici'}
          </Text>
          <Pressable onPress={() => router.push('/(tabs)/discover')} style={styles.discoverButton}>
            <Text style={styles.discoverButtonText}>Découvrir les studios</Text>
            <ArrowRight size={16} color="#fff" />
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={listBookings}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <BookingCard booking={item} onPress={() => handleBookingPress(item.id)} />
          )}
          ListHeaderComponent={renderHeader}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        />
      )}
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 24,
    color: colors.dark,
  },
  headerSubtitle: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.muted,
    marginTop: 2,
  },
  statusFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 8,
  },
  statusFilterText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: colors.dark,
  },
  statusPickerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
  },
  statusPickerBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  statusPickerContainer: {
    position: 'absolute',
    top: 70,
    right: 20,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 8,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
    borderWidth: 1,
    borderColor: colors.border,
    minWidth: 180,
  },
  statusPickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
  },
  statusPickerItemActive: {
    backgroundColor: `${colors.dark}10`,
  },
  statusPickerItemText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.dark,
  },
  statusPickerItemTextActive: {
    fontFamily: 'Satoshi-Bold',
    color: colors.accent,
  },
  statusPickerCheck: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  // View Mode Toggle
  viewModeToggle: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  viewModeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 10,
  },
  viewModeBtnActive: {
    backgroundColor: colors.dark,
  },
  viewModeBtnText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: colors.muted,
    marginLeft: 6,
  },
  viewModeBtnTextActive: {
    color: '#fff',
    fontFamily: 'Satoshi-Bold',
  },
  // Tabs
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 8,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  tabActive: {
    backgroundColor: colors.dark,
    borderColor: colors.dark,
  },
  tabText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.muted,
  },
  tabTextActive: {
    color: '#fff',
  },
  tabCount: {
    backgroundColor: colors.light,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 24,
    alignItems: 'center',
  },
  tabCountActive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  tabCountText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 11,
    color: colors.muted,
  },
  tabCountTextActive: {
    color: '#fff',
  },
  // List
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  loadingContainer: {
    paddingHorizontal: 20,
  },
  // Featured Card
  featuredSection: {
    marginBottom: 24,
  },
  featuredCard: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: colors.dark,
  },
  featuredCardPressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.95,
  },
  featuredImageWrapper: {
    height: 200,
    position: 'relative',
  },
  featuredImage: {
    width: '100%',
    height: '100%',
  },
  featuredPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.light,
    justifyContent: 'center',
    alignItems: 'center',
  },
  featuredPlaceholderEmoji: {
    fontSize: 48,
  },
  featuredGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  featuredTopRow: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  nextSessionBadge: {
    backgroundColor: `${colors.dark}CC`,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  nextSessionText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 12,
    color: '#fff',
  },
  featuredRightBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featuredDurationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accent,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusBadgeFeatured: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusTextFeatured: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 11,
    color: '#fff',
    textTransform: 'uppercase',
  },
  featuredContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
  },
  featuredStudioName: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 22,
    color: '#fff',
    marginBottom: 4,
  },
  featuredLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 12,
  },
  featuredLocationText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
  },
  featuredInfoRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  featuredInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  featuredInfoText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 12,
    color: '#fff',
    textTransform: 'capitalize',
  },
  featuredBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  featuredTimeBlock: {},
  featuredTimeLabel: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 10,
    color: 'rgba(255,255,255,0.6)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  featuredTimeValue: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: '#fff',
  },
  featuredCountdown: {
    backgroundColor: colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  featuredCountdownText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 13,
    color: '#fff',
  },
  featuredDurationText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 12,
    color: '#fff',
  },
  // Regular Card
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 16,
    marginBottom: 12,
    padding: 12,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  cardPressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
  cardPast: {
    opacity: 0.7,
  },
  imageContainer: {
    width: 90,
    height: 90,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  studioImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.light,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageEmoji: {
    fontSize: 24,
  },
  durationPill: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  durationText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 9,
    color: '#fff',
  },
  infoContainer: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'space-between',
  },
  infoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  studioName: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 15,
    color: colors.dark,
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 9,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  locationText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 12,
    color: colors.muted,
  },
  dateTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  dateInCard: {
    backgroundColor: `${colors.dark}10`,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 40,
  },
  dateInCardDay: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: colors.dark,
  },
  dateInCardMonth: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 9,
    color: colors.muted,
    textTransform: 'uppercase',
  },
  timeBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 12,
    color: colors.dark,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  priceText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: colors.accent,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginLeft: 10,
    backgroundColor: `${colors.warning}15`,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  ratingText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 11,
    color: colors.dark,
  },
  reviewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginLeft: 10,
    backgroundColor: `${colors.success}15`,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  reviewBadgeText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 9,
    color: colors.success,
  },
  // Empty State
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyEmoji: {
    fontSize: 56,
    marginBottom: 20,
  },
  emptyTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 20,
    color: colors.dark,
    textAlign: 'center',
  },
  emptyMessage: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  retryButton: {
    marginTop: 24,
    backgroundColor: colors.primary,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 14,
  },
  retryButtonText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: '#fff',
  },
  discoverButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 24,
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
  },
  discoverButtonText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: '#fff',
  },
});
