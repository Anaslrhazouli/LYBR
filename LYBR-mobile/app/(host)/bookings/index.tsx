import { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  Pressable,
  Image,
  StyleSheet,
  Alert as RNAlert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useFocusEffect } from 'expo-router';
import { apiClient } from '../../../src/services/api/client';
import { colors } from '../../../src/theme';
import { useUIStore } from '../../../src/stores/uiStore';
import { Skeleton } from '../../../src/components/ui/Skeleton';
import {
  CalendarDays,
  Clock,
  CheckCircle,
  Xmark,
} from '../../../src/components/icons';
import type { Booking, PaginatedResponse } from '../../../src/types';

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
      <View style={{ padding: 14, gap: 8 }}>
        <Skeleton width="55%" height={15} borderRadius={4} />
        <Skeleton width="40%" height={12} borderRadius={4} />
        <Skeleton width="65%" height={12} borderRadius={4} />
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
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.95, transform: [{ scale: 0.99 }] }]}
    >
      {/* Studio image banner */}
      <View style={styles.cardBanner}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.bannerImage} resizeMode="cover" />
        ) : (
          <View style={[styles.bannerImage, styles.bannerPlaceholder]}>
            <Text style={{ fontSize: 28 }}>🎵</Text>
          </View>
        )}
        {/* Status badge overlay */}
        <View style={[styles.statusPill, { backgroundColor: statusCfg.bg }]}>
          <View style={[styles.statusDot, { backgroundColor: statusCfg.dot }]} />
          <Text style={[styles.statusPillText, { color: statusCfg.color }]}>{statusCfg.label}</Text>
        </View>
        {/* Time ago */}
        <Text style={styles.timeAgoOverlay}>{timeAgo(booking.createdAt)}</Text>
      </View>

      {/* Card body */}
      <View style={styles.cardBody}>
        <Text style={styles.studioName} numberOfLines={1}>
          {booking.studio?.name ?? 'Studio'}
        </Text>
        <Text style={styles.artistName} numberOfLines={1}>
          {booking.artist?.name ?? 'Artiste'}
        </Text>

        {/* Date + time row */}
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <CalendarDays size={12} color={colors.muted} />
            <Text style={styles.metaText}>{formatDate(booking.slotStart)}</Text>
          </View>
          <View style={styles.metaDot} />
          <View style={styles.metaItem}>
            <Clock size={12} color={colors.muted} />
            <Text style={styles.metaText}>{formatTime(booking.slotStart)} → {formatTime(booking.slotEnd)}</Text>
          </View>
        </View>

        {/* Footer: price + actions */}
        <View style={styles.cardFooter}>
          <Text style={styles.priceText}>€{Number(booking.amount ?? 0).toFixed(2)}</Text>

          {isPending ? (
            <View style={styles.actionBtns}>
              <Pressable
                onPress={onDecline}
                disabled={approving}
                style={({ pressed }) => [styles.declineBtn, pressed && { opacity: 0.75 }]}
              >
                <Xmark size={14} color={colors.error} />
                <Text style={styles.declineBtnText}>Refuser</Text>
              </Pressable>
              <Pressable
                onPress={onApprove}
                disabled={approving}
                style={({ pressed }) => [styles.approveBtn, pressed && { opacity: 0.85 }]}
              >
                {approving ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <CheckCircle size={14} color="#fff" />
                    <Text style={styles.approveBtnText}>Approuver</Text>
                  </>
                )}
              </Pressable>
            </View>
          ) : (
            <View style={[styles.arrowCircle]}>
              <Text style={styles.arrowText}>→</Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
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
  const [filter, setFilter] = useState<FilterKey>('all');
  const [refreshing, setRefreshing] = useState(false);
  const showTabBar = useUIStore((s) => s.showTabBar);

  useFocusEffect(
    useCallback(() => {
      showTabBar();
    }, [showTabBar])
  );

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['host-bookings', filter],
    queryFn: async () => {
      const params: Record<string, string> = { limit: '50', page: '1' };
      if (filter !== 'all') params.status = filter;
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

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Réservations</Text>
          {pendingCount > 0 && (
            <Text style={styles.pendingAlert}>{pendingCount} en attente de confirmation</Text>
          )}
        </View>
        <View style={styles.totalBadge}>
          <Text style={styles.totalBadgeText}>{data?.meta?.total ?? bookings.length}</Text>
        </View>
      </View>

      {/* Filter tabs */}
      <View style={styles.filtersRow}>
        {FILTERS.map((f) => (
          <Pressable
            key={f.key}
            onPress={() => setFilter(f.key)}
            style={[styles.filterTab, filter === f.key && styles.filterTabActive]}
          >
            <Text style={[styles.filterTabText, filter === f.key && styles.filterTabTextActive]}>
              {f.label}
            </Text>
            {f.key === 'pending' && pendingCount > 0 && (
              <View style={styles.pendingBadge}>
                <Text style={styles.pendingBadgeText}>{pendingCount}</Text>
              </View>
            )}
          </Pressable>
        ))}
      </View>

      {isLoading ? (
        <View style={styles.loadingList}>
          <BookingCardSkeleton />
          <BookingCardSkeleton />
          <BookingCardSkeleton />
        </View>
      ) : isError ? (
        <View style={styles.emptyContainer}>
          <Text style={{ fontSize: 52, marginBottom: 16 }}>😕</Text>
          <Text style={styles.emptyTitle}>Erreur de chargement</Text>
          <Pressable onPress={() => refetch()} style={styles.retryBtn}>
            <Text style={styles.retryBtnText}>Réessayer</Text>
          </Pressable>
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
    gap: 8,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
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
  loadingList: { paddingHorizontal: 20, gap: 16 },
  listContent: { paddingHorizontal: 20, paddingBottom: 120, gap: 16 },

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
    gap: 5,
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
    gap: 4,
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
    gap: 6,
    marginTop: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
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
    color: colors.primary,
  },
  actionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  declineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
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
    gap: 5,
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
});
