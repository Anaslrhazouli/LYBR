import { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert as RNAlert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { apiClient } from '../../../src/services/api/client';
import { useAuthStore } from '../../../src/stores/authStore';
import { colors } from '../../../src/theme';
import { Skeleton } from '../../../src/components/ui/Skeleton';
import {
  Plus,
  Building,
  LocationDot,
  Pen,
  Trash,
  CalendarDays,
  Star,
  ChevronRight,
} from '../../../src/components/icons';
import type { Studio } from '../../../src/types';

interface StudioWithBookings extends Studio {
  _count?: {
    bookings?: number;
    slots?: number;
    reviews?: number;
  };
  pendingBookingsCount?: number;
}

/* ── Skeleton ─────────────────────────────────────────────── */

function StudioCardSkeleton() {
  return (
    <View style={styles.card}>
      <View style={{ height: 180, backgroundColor: colors.light }} />
      <View style={styles.cardBody}>
        <Skeleton width="65%" height={20} borderRadius={4} />
        <Skeleton width="45%" height={14} borderRadius={4} style={{ marginTop: 10 }} />
        <View style={{ flexDirection: 'row', marginTop: 14 }}>
          <Skeleton width={100} height={36} borderRadius={10} />
          <Skeleton width={44} height={36} borderRadius={10} style={{ marginLeft: 8 }} />
          <Skeleton width={90} height={36} borderRadius={10} style={{ marginLeft: 8 }} />
        </View>
      </View>
    </View>
  );
}

/* ── Studio Card ──────────────────────────────────────────── */

function StudioCard({
  studio,
  onPress,
  onEdit,
  onDelete,
}: {
  studio: StudioWithBookings;
  onPress: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const imageUrl = studio.images?.[0];
  const city = (studio.address as any)?.city ?? null;
  const pendingCount = studio.pendingBookingsCount ?? 0;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.95} style={styles.card}>
      {/* ── Image ── */}
      <View style={styles.imageWrapper}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.cardImage} resizeMode="cover" />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Building size={44} color={colors.border} />
          </View>
        )}

        {/* Pending badge */}
        {pendingCount > 0 && (
          <View style={styles.pendingBadge}>
            <Text style={styles.pendingBadgeText}>{pendingCount} en attente</Text>
          </View>
        )}

        {/* Price pill */}
        {studio.priceHour != null && (
          <View style={styles.pricePill}>
            <Text style={styles.pricePillText}>€{Number(studio.priceHour).toFixed(0)}/h</Text>
          </View>
        )}
      </View>

      {/* ── Body ── */}
      <View style={styles.cardBody}>
        {/* Title + Rating */}
        <View style={styles.titleRow}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {studio.name}
          </Text>
          {studio.rating != null && (
            <View style={styles.ratingPill}>
              <Star size={11} color={colors.warning} />
              <Text style={styles.ratingText}>{studio.rating.toFixed(1)}</Text>
            </View>
          )}
        </View>

        {/* City */}
        {city && (
          <View style={styles.cityRow}>
            <LocationDot size={11} color={colors.muted} />
            <Text style={styles.cityText}>{city}</Text>
          </View>
        )}

        {/* Description */}
        {studio.description ? (
          <Text style={styles.descText} numberOfLines={2}>
            {studio.description}
          </Text>
        ) : null}

        {/* Stats */}
        <View style={styles.statsRow}>
          {studio._count?.slots != null && (
            <View style={styles.statChip}>
              <CalendarDays size={11} color={colors.muted} />
              <Text style={styles.statChipText}>{studio._count.slots} créneaux</Text>
            </View>
          )}
          {studio._count?.reviews != null && (
            <View style={styles.statChip}>
              <Star size={11} color={colors.muted} />
              <Text style={styles.statChipText}>{studio._count.reviews} avis</Text>
            </View>
          )}
        </View>

        {/* Actions — use View for visuals, TouchableOpacity for touch */}
        <View style={styles.actionsRow}>
          <TouchableOpacity onPress={onEdit} activeOpacity={0.8}>
            <View style={styles.btnEdit}>
              <Pen size={13} color="#fff" />
              <Text style={styles.btnEditText}>Modifier</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity onPress={onDelete} activeOpacity={0.8}>
            <View style={styles.btnDelete}>
              <Trash size={13} color={colors.error} />
            </View>
          </TouchableOpacity>

          <View style={{ flex: 1 }} />

          <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
            <View style={styles.btnManage}>
              <Text style={styles.btnManageText}>Gérer</Text>
              <ChevronRight size={13} color={colors.dark} />
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

/* ── Screen ───────────────────────────────────────────────── */

export default function MyStudiosScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [refreshing, setRefreshing] = useState(false);

  const { data: studios, isLoading, isError, refetch } = useQuery({
    queryKey: ['host-studios', user?.id],
    queryFn: async () => {
      const response = await apiClient.get<StudioWithBookings[]>('/studios', {
        params: { hostId: user?.id, limit: 50 },
      });
      return Array.isArray(response.data) ? response.data : (response.data as any)?.data ?? [];
    },
    staleTime: 1000 * 60 * 2,
    enabled: !!user?.id,
  });

  const deleteMutation = useMutation({
    mutationFn: async (studioId: string) => {
      await apiClient.delete(`/studios/${studioId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['host-studios'] });
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message;
      if (msg === 'STUDIO_HAS_ACTIVE_BOOKINGS') {
        RNAlert.alert(
          'Suppression impossible',
          'Ce studio a des réservations actives. Veuillez d\'abord les annuler avant de supprimer le studio.',
        );
      } else {
        RNAlert.alert('Erreur', msg ?? 'Impossible de supprimer le studio');
      }
    },
  });

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleDelete = (studio: StudioWithBookings) => {
    RNAlert.alert(
      'Supprimer le studio',
      `Êtes-vous sûr de vouloir supprimer "${studio.name}" ? Cette action est irréversible.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => deleteMutation.mutate(studio.id),
        },
      ],
    );
  };

  /* ── Render ── */

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Mes Studios</Text>
          <Text style={styles.headerSub}>
            {studios ? `${studios.length} studio${studios.length !== 1 ? 's' : ''}` : 'Chargement...'}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/(host)/my-studios/create')}
          activeOpacity={0.85}
        >
          <View style={styles.createBtn}>
            <Plus size={16} color="#fff" />
            <Text style={styles.createBtnText}>Créer</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {isLoading ? (
        <View style={styles.listPad}>
          <StudioCardSkeleton />
          <View style={{ height: 16 }} />
          <StudioCardSkeleton />
        </View>
      ) : isError ? (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyEmoji}>😕</Text>
          <Text style={styles.emptyTitle}>Erreur de chargement</Text>
          <Text style={styles.emptyMsg}>Impossible de charger vos studios</Text>
          <TouchableOpacity onPress={() => refetch()} activeOpacity={0.8}>
            <View style={styles.retryBtn}>
              <Text style={styles.retryBtnText}>Réessayer</Text>
            </View>
          </TouchableOpacity>
        </View>
      ) : !studios || studios.length === 0 ? (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyIcon}>
            <Building size={36} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>Aucun studio</Text>
          <Text style={styles.emptyMsg}>
            Créez votre premier studio pour commencer à recevoir des réservations
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/(host)/my-studios/create')}
            activeOpacity={0.85}
          >
            <View style={styles.createFirstBtn}>
              <Plus size={15} color="#fff" />
              <Text style={styles.createFirstBtnText}>Créer un studio</Text>
            </View>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={studios}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <StudioCard
              studio={item}
              onPress={() => router.push(`/(host)/my-studios/${item.id}`)}
              onEdit={() => router.push(`/(host)/my-studios/create?studioId=${item.id}`)}
              onDelete={() => handleDelete(item)}
            />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
          contentContainerStyle={styles.listPad}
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

/* ── Styles ───────────────────────────────────────────────── */

const styles = StyleSheet.create({
  /* Screen */
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },

  /* Header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  headerLeft: {
    flex: 1,
    marginRight: 12,
  },
  headerTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 26,
    color: colors.dark,
    letterSpacing: -0.3,
  },
  headerSub: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: colors.muted,
    marginTop: 2,
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },
  createBtnText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: '#fff',
    marginLeft: 6,
  },

  /* List */
  listPad: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 120,
  },

  /* Card */
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },

  /* Image */
  imageWrapper: {
    height: 180,
    backgroundColor: colors.light,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.light,
  },
  pendingBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: colors.error,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  pendingBadgeText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 11,
    color: '#fff',
  },
  pricePill: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
  },
  pricePillText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: '#fff',
  },

  /* Card body */
  cardBody: {
    padding: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 18,
    color: colors.dark,
    flex: 1,
    marginRight: 8,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  ratingText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 13,
    color: colors.dark,
    marginLeft: 4,
  },

  /* City */
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  cityText: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 13,
    color: colors.muted,
    marginLeft: 4,
  },

  /* Description */
  descText: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 13,
    color: colors.muted,
    lineHeight: 19,
    marginTop: 6,
  },

  /* Stats */
  statsRow: {
    flexDirection: 'row',
    marginTop: 10,
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  statChipText: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 12,
    color: colors.muted,
    marginLeft: 4,
  },

  /* Actions */
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  btnEdit: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  btnEditText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 13,
    color: '#fff',
    marginLeft: 6,
  },
  btnDelete: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
    marginLeft: 8,
  },
  btnManage: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.light,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  btnManageText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 13,
    color: colors.dark,
    marginRight: 4,
  },

  /* Empty state */
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyEmoji: {
    fontSize: 52,
    marginBottom: 16,
  },
  emptyTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 20,
    color: colors.dark,
    textAlign: 'center',
  },
  emptyMsg: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 21,
  },
  retryBtn: {
    marginTop: 24,
    backgroundColor: colors.primary,
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: 14,
  },
  retryBtnText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 15,
    color: '#fff',
  },
  createFirstBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
  },
  createFirstBtnText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: '#fff',
    marginLeft: 8,
  },
});
