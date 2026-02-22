import { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert as RNAlert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { apiClient } from '../../../src/services/api/client';
import { colors } from '../../../src/theme';
import { useUIStore } from '../../../src/stores/uiStore';
import { useAuthStore } from '../../../src/stores/authStore';
import { Skeleton } from '../../../src/components/ui/Skeleton';
import {
  CalendarDays,
  Clock,
  CheckCircle,
  Xmark,
  ChevronDown,
  Building,
  MusicNote,
  AlertTriangle,
} from '../../../src/components/icons';
import type { Booking, PaginatedResponse, Studio } from '../../../src/types';

type HostBookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'refunded';
type FilterKey = 'all' | 'pending' | 'confirmed' | 'cancelled';

const STATUS_CONFIG: Record<HostBookingStatus, { label: string; color: string; bg: string; dot: string }> = {
  pending:   { label: 'En attente',  color: '#D97706', bg: '#FFF7ED', dot: '#F59E0B' },
  confirmed: { label: 'Confirmée',   color: '#059669', bg: '#ECFDF5', dot: '#10B981' },
  cancelled: { label: 'Annulée',     color: '#DC2626', bg: '#FEF2F2', dot: '#EF4444' },
  refunded:  { label: 'Remboursée',  color: '#6B7280', bg: '#F9FAFB', dot: '#9CA3AF' },
};

interface HostBooking extends Booking {
  studio?: {
    name: string;
    images?: string[];
    address?: { city?: string };
  };
  artist?: {
    id: string;
    name: string;
    avatarUrl?: string;
    email?: string;
  };
  amount?: number | string;
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}
function formatTime(d: string) {
  return new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', hour12: false });
}
function timeAgo(d: string) {
  const diff = Date.now() - new Date(d).getTime();
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor(diff / 3600000);
  if (days > 0) return `il y a ${days}j`;
  if (hours > 0) return `il y a ${hours}h`;
  return 'récemment';
}

function BookingCardSkeleton() {
  return (
    <View style={styles.card}>
      <Skeleton width="100%" height={110} borderRadius={0} />
      {/* gap: 8 replaced with marginTop on 2nd and 3rd children */}
      <View style={{ padding: 14 }}>
        <Skeleton width="55%" height={15} borderRadius={4} />
        <Skeleton width="40%" height={12} borderRadius={4} style={{ marginTop: 8 }} />
        <Skeleton width="65%" height={12} borderRadius={4} style={{ marginTop: 8 }} />
      </View>
    </View>
  );
}

function HostBookingCard({
  booking,
  onPress,
  onApprove,
  onDecline,
  approving,
}: {
  booking: HostBooking;
  onPress: () => void;
  onApprove?: () => void;
  onDecline?: () => void;
  approving?: boolean;
}) {
  const statusCfg = STATUS_CONFIG[booking.status as HostBookingStatus] ?? STATUS_CONFIG.pending;
  const imageUrl = booking.studio?.images?.[0] ?? null;
  const isPending = booking.status === 'pending';

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.95}
      style={styles.card}
    >
      {/* Studio image banner */}
      <View style={styles.cardBanner}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.bannerImage} resizeMode="cover" />
        ) : (
          <View style={[styles.bannerImage, styles.bannerPlaceholder]}>
            <MusicNote size={24} color={colors.muted} />
          </View>
        )}
        {/* Status badge overlay */}
        {/* gap: 5 on statusPill (row) replaced with marginLeft: 5 on statusPillText */}
        <View style={[styles.statusPill, { backgroundColor: statusCfg.bg }]}>
          <View style={[styles.statusDot, { backgroundColor: statusCfg.dot }]} />
          <Text style={[styles.statusPillText, { color: statusCfg.color, marginLeft: 5 }]}>{statusCfg.label}</Text>
        </View>
        {/* Time ago */}
        <Text style={styles.timeAgoOverlay}>{timeAgo(booking.createdAt)}</Text>
      </View>

      {/* Card body */}
      {/* gap: 4 on cardBody (vertical) replaced with marginTop: 4 on artistName (2nd child);
          metaRow and cardFooter already have their own marginTop */}
      <View style={styles.cardBody}>
        <Text style={styles.studioName} numberOfLines={1}>
          {booking.studio?.name ?? 'Studio'}
        </Text>
        <Text style={[styles.artistName, { marginTop: 4 }]} numberOfLines={1}>
          {booking.artist?.name ?? 'Artiste'}
        </Text>

        {/* Date + time row */}
        {/* metaRow already has its own marginTop: 4 */}
        {/* gap: 6 on metaRow (row) replaced with marginLeft: 6 on metaDot and 2nd metaItem */}
        <View style={styles.metaRow}>
          {/* gap: 4 on metaItem (row) replaced with marginLeft: 4 on metaText */}
          <View style={styles.metaItem}>
            <CalendarDays size={12} color={colors.muted} />
            <Text style={[styles.metaText, { marginLeft: 4 }]}>{formatDate(booking.slotStart)}</Text>
          </View>
          <View style={[styles.metaDot, { marginLeft: 6 }]} />
          <View style={[styles.metaItem, { marginLeft: 6 }]}>
            <Clock size={12} color={colors.muted} />
            <Text style={[styles.metaText, { marginLeft: 4 }]}>{formatTime(booking.slotStart)} → {formatTime(booking.slotEnd)}</Text>
          </View>
        </View>

        {/* Footer: price + actions */}
        {/* cardFooter already has its own marginTop: 10 */}
        <View style={styles.cardFooter}>
          <Text style={styles.priceText}>€{Number(booking.amount ?? 0).toFixed(2)}</Text>

          {isPending ? (
            // gap: 8 on actionBtns (row) replaced with marginLeft: 8 on approveBtn
            // gap: 5 on declineBtn (row) replaced with marginLeft: 5 on declineBtnText
            <View style={styles.actionBtns}>
              <TouchableOpacity
                onPress={onDecline}
                disabled={approving}
                activeOpacity={0.75}
                style={styles.declineBtn}
              >
                <Xmark size={14} color={colors.error} />
                <Text style={[styles.declineBtnText, { marginLeft: 5 }]}>Refuser</Text>
              </TouchableOpacity>
              {/* gap: 5 on approveBtn (row) replaced with marginLeft: 5 on approveBtnText */}
              <TouchableOpacity
                onPress={onApprove}
                disabled={approving}
                activeOpacity={0.85}
                style={[styles.approveBtn, { marginLeft: 8 }]}
              >
                {approving ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <CheckCircle size={14} color="#fff" />
                    <Text style={[styles.approveBtnText, { marginLeft: 5 }]}>Approuver</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={[styles.arrowCircle]}>
              <Text style={styles.arrowText}>→</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'Toutes' },
  { key: 'pending', label: 'En attente' },
  { key: 'confirmed', label: 'Confirmées' },
  { key: 'cancelled', label: 'Annulées' },
];

export default function HostBookingsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { studioId: routeStudioId } = useLocalSearchParams<{ studioId?: string }>();
  const { user } = useAuthStore();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [selectedStudioId, setSelectedStudioId] = useState<string | undefined>(routeStudioId ?? undefined);
  const [refreshing, setRefreshing] = useState(false);
  const [showStudioPicker, setShowStudioPicker] = useState(false);
  const showTabBar = useUIStore((s) => s.showTabBar);

  // Sync route param when navigating from studio page
  useEffect(() => {
    if (routeStudioId) setSelectedStudioId(routeStudioId);
  }, [routeStudioId]);

  useFocusEffect(
    useCallback(() => {
      showTabBar();
    }, [showTabBar])
  );

  // Fetch host's studios for the filter
  const { data: studios } = useQuery({
    queryKey: ['host-studios-filter', user?.id],
    queryFn: async () => {
      const response = await apiClient.get<Studio[]>('/studios', { params: { hostId: user?.id, limit: 50 } });
      return Array.isArray(response.data) ? response.data : (response.data as any)?.data ?? [];
    },
    enabled: !!user?.id,
    staleTime: 1000 * 60 * 5,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['host-bookings', filter, selectedStudioId],
    queryFn: async () => {
      const params: Record<string, string> = { limit: '50', page: '1' };
      if (filter !== 'all') params.status = filter;
      if (selectedStudioId) params.studioId = selectedStudioId;
      const response = await apiClient.get<PaginatedResponse<HostBooking>>('/bookings', { params });
      return response.data;
    },
    staleTime: 1000 * 60,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ bookingId, status }: { bookingId: string; status: string }) => {
      await apiClient.patch(`/bookings/${bookingId}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['host-bookings'] });
    },
    onError: (error: any) => {
      RNAlert.alert('Erreur', error.response?.data?.message ?? 'Impossible de mettre à jour la réservation');
    },
  });

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleApprove = (bookingId: string) => {
    RNAlert.alert('Approuver', 'Approuver cette réservation ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Approuver', onPress: () => updateStatusMutation.mutate({ bookingId, status: 'confirmed' }) },
    ]);
  };

  const handleDecline = (bookingId: string) => {
    RNAlert.alert('Refuser', 'Refuser cette réservation ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Refuser', style: 'destructive', onPress: () => updateStatusMutation.mutate({ bookingId, status: 'cancelled' }) },
    ]);
  };

  const hideTabBar = useUIStore((s) => s.hideTabBar);
  const handleBookingPress = (bookingId: string) => {
    hideTabBar();
    router.push(`/(host)/bookings/${bookingId}`);
  };

  const bookings = data?.data ?? [];
  const pendingCount = bookings.filter((b) => b.status === 'pending').length;
  const selectedStudioName = studios?.find((s) => s.id === selectedStudioId)?.name;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Réservations</Text>
          {studios && studios.length > 1 ? (
            <TouchableOpacity
              onPress={() => setShowStudioPicker(!showStudioPicker)}
              activeOpacity={0.7}
              style={styles.studioSelector}
            >
              <Building size={13} color={colors.primary} />
              <Text style={styles.studioSelectorText} numberOfLines={1}>
                {selectedStudioName ?? 'Tous les studios'}
              </Text>
              <ChevronDown size={12} color={colors.primary} />
            </TouchableOpacity>
          ) : pendingCount > 0 ? (
            <Text style={styles.pendingAlert}>{pendingCount} en attente de confirmation</Text>
          ) : null}
        </View>
        <View style={styles.totalBadge}>
          <Text style={styles.totalBadgeText}>{data?.meta?.total ?? bookings.length}</Text>
        </View>
      </View>

      {/* Studio dropdown */}
      {showStudioPicker && studios && studios.length > 1 && (
        <View style={styles.studioDropdown}>
          <TouchableOpacity
            onPress={() => { setSelectedStudioId(undefined); setShowStudioPicker(false); }}
            style={[styles.studioDropdownItem, !selectedStudioId && styles.studioDropdownItemActive]}
          >
            <Text style={[styles.studioDropdownItemText, !selectedStudioId && styles.studioDropdownItemTextActive]}>
              Tous les studios
            </Text>
            {!selectedStudioId && <CheckCircle size={14} color={colors.primary} />}
          </TouchableOpacity>
          {studios.map((studio) => (
            <TouchableOpacity
              key={studio.id}
              onPress={() => { setSelectedStudioId(studio.id); setShowStudioPicker(false); }}
              style={[styles.studioDropdownItem, selectedStudioId === studio.id && styles.studioDropdownItemActive]}
            >
              <Text
                style={[styles.studioDropdownItemText, selectedStudioId === studio.id && styles.studioDropdownItemTextActive]}
                numberOfLines={1}
              >
                {studio.name}
              </Text>
              {selectedStudioId === studio.id && <CheckCircle size={14} color={colors.primary} />}
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Pending count (when studio selector is active, show pending below it) */}
      {studios && studios.length > 1 && pendingCount > 0 && (
        <Text style={styles.pendingAlertRow}>{pendingCount} en attente de confirmation</Text>
      )}

      {/* Filter tabs */}
      <View style={styles.filtersRow}>
        {FILTERS.map((f, index) => (
          <TouchableOpacity
            key={f.key}
            onPress={() => setFilter(f.key)}
            style={[styles.filterTab, filter === f.key && styles.filterTabActive, index > 0 && { marginLeft: 8 }]}
          >
            <Text style={[styles.filterTabText, filter === f.key && styles.filterTabTextActive]}>
              {f.label}
            </Text>
            {f.key === 'pending' && pendingCount > 0 && (
              <View style={[styles.pendingBadge, { marginLeft: 5 }]}>
                <Text style={styles.pendingBadgeText}>{pendingCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        // gap: 16 on loadingList (vertical) replaced with marginTop: 16 on 2nd and 3rd children
        <View style={styles.loadingList}>
          <BookingCardSkeleton />
          <View style={{ marginTop: 16 }}>
            <BookingCardSkeleton />
          </View>
          <View style={{ marginTop: 16 }}>
            <BookingCardSkeleton />
          </View>
        </View>
      ) : isError ? (
        <View style={styles.emptyContainer}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: `${colors.muted}15`, justifyContent: 'center', alignItems: 'center', marginBottom: 16 }}>
            <AlertTriangle size={28} color={colors.muted} />
          </View>
          <Text style={styles.emptyTitle}>Erreur de chargement</Text>
          <TouchableOpacity onPress={() => refetch()} style={styles.retryBtn}>
            <Text style={styles.retryBtnText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      ) : bookings.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <CalendarDays size={32} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>
            {filter === 'pending' ? 'Aucune demande en attente' : 'Aucune réservation'}
          </Text>
          <Text style={styles.emptyMessage}>
            {filter === 'all'
              ? 'Les réservations de vos studios apparaîtront ici'
              : `Aucune réservation "${FILTERS.find(f => f.key === filter)?.label}"`}
          </Text>
        </View>
      ) : (
        // gap: 16 on listContent (FlatList contentContainerStyle) replaced with ItemSeparatorComponent
        <FlatList
          data={bookings}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <HostBookingCard
              booking={item}
              onPress={() => handleBookingPress(item.id)}
              onApprove={() => handleApprove(item.id)}
              onDecline={() => handleDecline(item.id)}
              approving={updateStatusMutation.isPending && (updateStatusMutation.variables as any)?.bookingId === item.id}
            />
          )}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F7' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    backgroundColor: '#F5F5F7',
  },
  headerTitle: { fontFamily: 'Satoshi-Bold', fontSize: 28, color: colors.dark },
  pendingAlert: { fontFamily: 'Satoshi-Medium', fontSize: 13, color: '#D97706', marginTop: 2 },
  totalBadge: {
    backgroundColor: colors.dark,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  totalBadgeText: { fontFamily: 'Satoshi-Bold', fontSize: 16, color: '#fff' },
  filtersRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 16,
    // gap: 8 removed — marginLeft: 8 applied to children (index > 0) inline
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    // gap: 5 removed — marginLeft: 5 applied to pendingBadge (2nd child) inline
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterTabActive: { backgroundColor: colors.dark, borderColor: colors.dark },
  filterTabText: { fontFamily: 'Satoshi-Medium', fontSize: 13, color: '#9CA3AF' },
  filterTabTextActive: { color: '#fff', fontFamily: 'Satoshi-Bold' },
  pendingBadge: {
    backgroundColor: '#F59E0B',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  pendingBadgeText: { fontFamily: 'Satoshi-Bold', fontSize: 10, color: '#fff' },
  loadingList: { paddingHorizontal: 20 },
  // gap: 16 removed from loadingList — marginTop: 16 applied via wrapper Views on 2nd and 3rd BookingCardSkeleton
  listContent: { paddingHorizontal: 20, paddingBottom: 120 },
  // gap: 16 removed from listContent — ItemSeparatorComponent used on FlatList instead

  // Card
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 5,
  },
  cardBanner: {
    height: 110,
    position: 'relative',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  bannerPlaceholder: {
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    // gap: 5 removed — marginLeft: 5 applied to statusPillText inline
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusPillText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  timeAgoOverlay: {
    position: 'absolute',
    top: 10,
    right: 10,
    fontFamily: 'Satoshi-Regular',
    fontSize: 11,
    color: '#fff',
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  cardBody: {
    padding: 14,
    // gap: 4 removed — marginTop: 4 applied to artistName (2nd child) inline;
    // metaRow and cardFooter already have their own marginTop
  },
  studioName: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: colors.dark,
  },
  artistName: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: '#6B7280',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    // gap: 6 removed — marginLeft: 6 applied to metaDot and 2nd metaItem inline
    marginTop: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    // gap: 4 removed — marginLeft: 4 applied to metaText inline
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
  },
  metaText: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 12,
    color: '#9CA3AF',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  priceText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 18,
    color: colors.accent,
  },
  actionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    // gap: 8 removed — marginLeft: 8 applied to approveBtn inline
  },
  declineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    // gap: 5 removed — marginLeft: 5 applied to declineBtnText inline
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  declineBtnText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 12,
    color: colors.error,
  },
  approveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    // gap: 5 removed — marginLeft: 5 applied to approveBtnText inline
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#059669',
  },
  approveBtnText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 12,
    color: '#fff',
  },
  arrowCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrowText: {
    fontSize: 16,
    color: '#9CA3AF',
  },

  // Empty
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: `${colors.primary}12`, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  emptyTitle: { fontFamily: 'Satoshi-Bold', fontSize: 18, color: colors.dark, textAlign: 'center' },
  emptyMessage: { fontFamily: 'Satoshi-Regular', fontSize: 14, color: '#9CA3AF', textAlign: 'center', marginTop: 8, lineHeight: 20 },
  retryBtn: { marginTop: 24, backgroundColor: colors.primary, paddingHorizontal: 28, paddingVertical: 12, borderRadius: 12 },
  retryBtnText: { fontFamily: 'Satoshi-Bold', fontSize: 15, color: '#fff' },

  // Studio selector
  studioSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  studioSelectorText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.primary,
    marginLeft: 6,
    marginRight: 4,
    maxWidth: 200,
  },
  studioDropdown: {
    marginHorizontal: 20,
    marginBottom: 12,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  studioDropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  studioDropdownItemActive: {
    backgroundColor: `${colors.primary}08`,
  },
  studioDropdownItemText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.dark,
    flex: 1,
  },
  studioDropdownItemTextActive: {
    fontFamily: 'Satoshi-Bold',
    color: colors.primary,
  },
  pendingAlertRow: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: '#D97706',
    paddingHorizontal: 20,
    marginBottom: 8,
  },
});
