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
  MoneyBill,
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

function StudioCardSkeleton() {
  return (
    <View style={styles.card}>
      <Skeleton width="100%" height={160} borderRadius={16} />
      <View style={{ padding: 16, gap: 8 }}>
        <Skeleton width="65%" height={18} borderRadius={4} />
        <Skeleton width="45%" height={13} borderRadius={4} />
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
          <Skeleton width={80} height={30} borderRadius={8} />
          <Skeleton width={80} height={30} borderRadius={8} />
        </View>
      </View>
    </View>
  );
}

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
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.95, transform: [{ scale: 0.99 }] }]}>
      {/* Image */}
      <View style={styles.cardImageContainer}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.cardImage} resizeMode="cover" />
        ) : (
          <View style={styles.cardImagePlaceholder}>
            <Building size={40} color={`${colors.muted}50`} />
          </View>
        )}

        {/* Pending badge */}
        {pendingCount > 0 && (
          <View style={styles.pendingBadge}>
            <Text style={styles.pendingBadgeText}>{pendingCount} en attente</Text>
          </View>
        )}

        {/* Price badge */}
        {studio.priceHour != null && (
          <View style={styles.priceBadge}>
            <Text style={styles.priceBadgeText}>€{Number(studio.priceHour).toFixed(0)}/h</Text>
          </View>
        )}
      </View>

      {/* Info */}
      <View style={styles.cardBody}>
        <View style={styles.cardTitleRow}>
          <Text style={styles.cardTitle} numberOfLines={1}>{studio.name}</Text>
          {studio.rating != null && (
            <View style={styles.ratingRow}>
              <Star size={12} color={colors.warning} />
              <Text style={styles.ratingText}>{studio.rating.toFixed(1)}</Text>
            </View>
          )}
        </View>

        {city && (
          <View style={styles.cityRow}>
            <LocationDot size={12} color={colors.muted} />
            <Text style={styles.cityText}>{city}</Text>
          </View>
        )}

        {studio.description ? (
          <Text style={styles.description} numberOfLines={2}>{studio.description}</Text>
        ) : null}

        {/* Stats row */}
        <View style={styles.statsRow}>
          {studio._count?.slots != null && (
            <View style={styles.statItem}>
              <CalendarDays size={12} color={colors.muted} />
              <Text style={styles.statText}>{studio._count.slots} créneaux</Text>
            </View>
          )}
          {studio._count?.reviews != null && (
            <View style={styles.statItem}>
              <Star size={12} color={colors.muted} />
              <Text style={styles.statText}>{studio._count.reviews} avis</Text>
            </View>
          )}
        </View>

        {/* Actions */}
        <View style={styles.actionRow}>
          <Pressable
            onPress={onEdit}
            style={({ pressed }) => [styles.actionBtn, styles.actionBtnPrimary, pressed && { opacity: 0.8 }]}
          >
            <Pen size={14} color="#fff" />
            <Text style={styles.actionBtnPrimaryText}>Modifier</Text>
          </Pressable>

          <Pressable
            onPress={onDelete}
            style={({ pressed }) => [styles.actionBtn, styles.actionBtnDanger, pressed && { opacity: 0.8 }]}
          >
            <Trash size={14} color={colors.error} />
          </Pressable>

          <Pressable
            onPress={onPress}
            style={({ pressed }) => [styles.actionBtn, styles.actionBtnGhost, pressed && { opacity: 0.8 }, { flex: 1 }]}
          >
            <Text style={styles.actionBtnGhostText}>Gérer</Text>
            <ChevronRight size={14} color={colors.dark} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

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
      RNAlert.alert('Erreur', error.response?.data?.message ?? 'Impossible de supprimer le studio');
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
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Mes Studios</Text>
          <Text style={styles.headerSubtitle}>
            {studios ? `${studios.length} studio${studios.length !== 1 ? 's' : ''}` : 'Chargement...'}
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/(host)/my-studios/create')}
          style={({ pressed }) => [styles.createBtn, pressed && { opacity: 0.85 }]}
        >
          <Plus size={18} color="#fff" />
          <Text style={styles.createBtnText}>Créer</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.listContent}>
          <StudioCardSkeleton />
          <StudioCardSkeleton />
        </View>
      ) : isError ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>😕</Text>
          <Text style={styles.emptyTitle}>Erreur de chargement</Text>
          <Text style={styles.emptyMessage}>Impossible de charger vos studios</Text>
          <Pressable onPress={() => refetch()} style={styles.retryBtn}>
            <Text style={styles.retryBtnText}>Réessayer</Text>
          </Pressable>
        </View>
      ) : !studios || studios.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconContainer}>
            <Building size={36} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>Aucun studio</Text>
          <Text style={styles.emptyMessage}>
            Créez votre premier studio pour commencer à recevoir des réservations
          </Text>
          <Pressable
            onPress={() => router.push('/(host)/my-studios/create')}
            style={styles.createFirstBtn}
          >
            <Plus size={16} color="#fff" />
            <Text style={styles.createFirstBtnText}>Créer un studio</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={studios}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <StudioCard
              studio={item}
              onPress={() => router.push(`/(host)/my-studios/${item.id}`)}
              onEdit={() => router.push(`/(host)/my-studios/${item.id}?edit=true`)}
              onDelete={() => handleDelete(item)}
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
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  headerTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 24,
    color: colors.dark,
  },
  headerSubtitle: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: colors.muted,
    marginTop: 2,
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  createBtnText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: '#fff',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 110,
    gap: 16,
  },
  // Card
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  cardImageContainer: {
    height: 160,
    position: 'relative',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardImagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.light,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pendingBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: colors.error,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  pendingBadgeText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 11,
    color: '#fff',
  },
  priceBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  priceBadgeText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 13,
    color: '#fff',
  },
  cardBody: {
    padding: 16,
    gap: 6,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 17,
    color: colors.dark,
    flex: 1,
    marginRight: 8,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 13,
    color: colors.dark,
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cityText: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 13,
    color: colors.muted,
  },
  description: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 13,
    color: colors.muted,
    lineHeight: 19,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 12,
    color: colors.muted,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  actionBtnPrimary: {
    backgroundColor: colors.dark,
  },
  actionBtnPrimaryText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 13,
    color: '#fff',
  },
  actionBtnDanger: {
    backgroundColor: `${colors.error}12`,
    paddingHorizontal: 12,
  },
  actionBtnGhost: {
    backgroundColor: colors.light,
  },
  actionBtnGhostText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: colors.dark,
  },
  // Empty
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
    backgroundColor: `${colors.primary}12`,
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
  emptyMessage: {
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
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryBtnText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 15,
    color: '#fff',
  },
  createFirstBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 24,
    backgroundColor: colors.primary,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 14,
  },
  createFirstBtnText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: '#fff',
  },
});
