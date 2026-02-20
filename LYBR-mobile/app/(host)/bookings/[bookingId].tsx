import { useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  StyleSheet,
  Alert as RNAlert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../src/services/api/client';
import { colors } from '../../../src/theme';
import { useUIStore } from '../../../src/stores/uiStore';
import { Skeleton } from '../../../src/components/ui/Skeleton';
import {
  ArrowLeft,
  CheckCircle,
  Xmark,
  CalendarDays,
  Clock,
  LocationDot,
  Envelope,
  Phone,
} from '../../../src/components/icons';

interface BookingDetail {
  id: string;
  status: string;
  slotStart: string;
  slotEnd: string;
  amount?: number | string;
  platformFee?: number | string;
  hostEarnings?: number | string;
  createdAt: string;
  paymentStatus?: string;
  studio?: {
    id: string;
    name: string;
    images?: string[];
    address?: { city?: string; street?: string };
  };
  artist?: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    avatarUrl?: string;
  };
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  pending:   { label: 'En attente de confirmation', color: '#D97706', bg: '#FFFBEB', icon: '⏳' },
  confirmed: { label: 'Réservation confirmée',      color: '#059669', bg: '#ECFDF5', icon: '✅' },
  cancelled: { label: 'Réservation annulée',        color: '#DC2626', bg: '#FEF2F2', icon: '❌' },
  refunded:  { label: 'Remboursée',                 color: '#6B7280', bg: '#F9FAFB', icon: '↩️' },
};

function formatDateLong(d: string) {
  return new Date(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
function formatTime(d: string) {
  return new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', hour12: false });
}
function formatRelative(d: string) {
  const diff = Date.now() - new Date(d).getTime();
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor(diff / 3600000);
  if (days > 0) return `il y a ${days} jour${days > 1 ? 's' : ''}`;
  if (hours > 0) return `il y a ${hours} heure${hours > 1 ? 's' : ''}`;
  return 'récemment';
}

function SectionTitle({ title }: { title: string }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIconWrap}>{icon}</View>
      <View style={{ flex: 1, marginLeft: 14 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

export default function HostBookingDetailScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const hideTabBar = useUIStore((s) => s.hideTabBar);
  const showTabBar = useUIStore((s) => s.showTabBar);

  useFocusEffect(
    useCallback(() => {
      hideTabBar();
      return () => showTabBar();
    }, [hideTabBar, showTabBar])
  );

  const { data: booking, isLoading, isError } = useQuery({
    queryKey: ['host-booking-detail', bookingId],
    queryFn: async () => {
      const response = await apiClient.get<BookingDetail>(`/bookings/${bookingId}`);
      return response.data;
    },
    enabled: !!bookingId,
    staleTime: 1000 * 60,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (status: string) => {
      await apiClient.patch(`/bookings/${bookingId}/status`, { status });
    },
    onSuccess: (_, status) => {
      queryClient.invalidateQueries({ queryKey: ['host-booking-detail', bookingId] });
      queryClient.invalidateQueries({ queryKey: ['host-bookings'] });
      RNAlert.alert(
        'Succès',
        status === 'confirmed' ? 'Réservation approuvée !' : 'Réservation refusée',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    },
    onError: (error: any) => {
      RNAlert.alert('Erreur', error.response?.data?.message ?? 'Impossible de mettre à jour');
    },
  });

  const handleApprove = () => {
    RNAlert.alert('Approuver', 'Confirmer l\'approbation de cette réservation ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Approuver', onPress: () => updateStatusMutation.mutate('confirmed') },
    ]);
  };

  const handleDecline = () => {
    RNAlert.alert('Refuser', 'Refuser cette réservation ? L\'artiste sera notifié.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Refuser', style: 'destructive', onPress: () => updateStatusMutation.mutate('cancelled') },
    ]);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.navBar}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={22} color={colors.dark} />
          </Pressable>
          <Skeleton width={130} height={17} borderRadius={4} />
          <View style={{ width: 36 }} />
        </View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20 }}>
          <Skeleton width="100%" height={180} borderRadius={20} />
          <Skeleton width="100%" height={100} borderRadius={16} style={{ marginTop: 16 }} />
          <Skeleton width="100%" height={120} borderRadius={16} style={{ marginTop: 16 }} />
          <Skeleton width="100%" height={140} borderRadius={16} style={{ marginTop: 16 }} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (isError || !booking) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.navBar}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={22} color={colors.dark} />
          </Pressable>
        </View>
        <View style={styles.errorContainer}>
          <Text style={{ fontSize: 52, marginBottom: 16 }}>😕</Text>
          <Text style={styles.errorTitle}>Réservation introuvable</Text>
          <Pressable onPress={() => router.back()} style={styles.errorBtn}>
            <Text style={styles.errorBtnText}>Retour</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const statusCfg = STATUS_CONFIG[booking.status] ?? STATUS_CONFIG.pending;
  const isPending = booking.status === 'pending';
  const duration = Math.round(
    ((new Date(booking.slotEnd).getTime() - new Date(booking.slotStart).getTime()) / 3600000) * 10
  ) / 10;
  const totalAmount = Number(booking.amount ?? 0);
  const platformFee = Number(booking.platformFee ?? totalAmount * 0.15);
  const hostEarnings = Number(booking.hostEarnings ?? totalAmount * 0.85);

  const studioImage = booking.studio?.images?.[0];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Nav */}
      <View style={styles.navBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.dark} />
        </Pressable>
        <Text style={styles.navTitle}>Réservation</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Hero studio card */}
        <View style={styles.heroCard}>
          {studioImage ? (
            <Image source={{ uri: studioImage }} style={styles.heroImage} resizeMode="cover" />
          ) : (
            <View style={[styles.heroImage, styles.heroPlaceholder]}>
              <Text style={{ fontSize: 40 }}>🎵</Text>
            </View>
          )}
          {/* Status overlay */}
          <View style={[styles.statusOverlay, { backgroundColor: statusCfg.bg }]}>
            <Text style={styles.statusIcon}>{statusCfg.icon}</Text>
            <View style={{ marginLeft: 12 }}>
              <Text style={[styles.statusLabel, { color: statusCfg.color }]}>{statusCfg.label}</Text>
              <Text style={styles.statusSub}>Demandée {formatRelative(booking.createdAt)}</Text>
            </View>
          </View>
          {/* Studio info below image */}
          {booking.studio && (
            <View style={styles.heroBody}>
              <Text style={styles.heroStudioName}>{booking.studio.name}</Text>
              {booking.studio.address?.city && (
                <View style={styles.heroCity}>
                  <LocationDot size={12} color={colors.muted} />
                  <Text style={[styles.heroCityText, { marginLeft: 4 }]}>{booking.studio.address.city}</Text>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Session details */}
        <View style={[styles.section, { marginTop: 16 }]}>
          <SectionTitle title="Détails de la session" />
          <InfoRow
            icon={<CalendarDays size={18} color={colors.primary} />}
            label="Date"
            value={formatDateLong(booking.slotStart)}
          />
          <View style={styles.divider} />
          <InfoRow
            icon={<Clock size={18} color={colors.primary} />}
            label="Horaire"
            value={`${formatTime(booking.slotStart)} → ${formatTime(booking.slotEnd)} · ${duration}h`}
          />
        </View>

        {/* Artist */}
        {booking.artist && (
          <View style={[styles.section, { marginTop: 16 }]}>
            <SectionTitle title="Artiste" />
            <View style={styles.artistHeader}>
              {booking.artist.avatarUrl ? (
                <Image source={{ uri: booking.artist.avatarUrl }} style={styles.artistAvatar} />
              ) : (
                <View style={styles.artistAvatarPlaceholder}>
                  <Text style={styles.artistAvatarInitial}>
                    {booking.artist.name?.charAt(0)?.toUpperCase() ?? 'A'}
                  </Text>
                </View>
              )}
              <View style={{ marginLeft: 14 }}>
                <Text style={styles.artistName}>{booking.artist.name}</Text>
                {booking.artist.email && (
                  <Text style={styles.artistSub}>{booking.artist.email}</Text>
                )}
              </View>
            </View>
            {booking.artist.email && (
              <>
                <View style={styles.divider} />
                <InfoRow
                  icon={<Envelope size={18} color={colors.primary} />}
                  label="Email"
                  value={booking.artist.email}
                />
              </>
            )}
            {booking.artist.phone && (
              <>
                <View style={styles.divider} />
                <InfoRow
                  icon={<Phone size={18} color={colors.primary} />}
                  label="Téléphone"
                  value={booking.artist.phone}
                />
              </>
            )}
          </View>
        )}

        {/* Payment breakdown */}
        <View style={[styles.section, { marginTop: 16 }]}>
          <SectionTitle title="Détail du paiement" />
          <View style={styles.payRow}>
            <Text style={styles.payLabel}>Montant payé par l'artiste</Text>
            <Text style={styles.payAmount}>€{totalAmount.toFixed(2)}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.payRow}>
            <Text style={styles.payLabel}>Commission plateforme (15 %)</Text>
            <Text style={styles.payFee}>-€{platformFee.toFixed(2)}</Text>
          </View>
          <View style={[styles.payRowTotal]}>
            <View>
              <Text style={styles.payLabelTotal}>Vos gains</Text>
              <Text style={styles.payLabelSub}>85 % du montant</Text>
            </View>
            <Text style={styles.payTotal}>€{hostEarnings.toFixed(2)}</Text>
          </View>
        </View>

        {/* Pending actions */}
        {isPending && (
          <View style={[styles.actionsCard, { marginTop: 16 }]}>
            <View style={styles.actionsHeader}>
              <View style={styles.actionsIconWrap}>
                <Text style={{ fontSize: 20 }}>🔔</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.actionsTitle}>Action requise</Text>
                <Text style={styles.actionsSub}>
                  Cet artiste attend votre confirmation pour finaliser sa réservation
                </Text>
              </View>
            </View>
            <View style={styles.actionsBtns}>
              <Pressable
                onPress={handleDecline}
                disabled={updateStatusMutation.isPending}
                style={({ pressed }) => [styles.declineBtn, pressed && { opacity: 0.8 }]}
              >
                <Xmark size={18} color="#DC2626" />
                <Text style={[styles.declineBtnText, { marginLeft: 8 }]}>Refuser</Text>
              </Pressable>
              <Pressable
                onPress={handleApprove}
                disabled={updateStatusMutation.isPending}
                style={({ pressed }) => [styles.approveBtn, pressed && { opacity: 0.85 }]}
              >
                {updateStatusMutation.isPending ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <CheckCircle size={18} color="#fff" />
                    <Text style={[styles.approveBtnText, { marginLeft: 8 }]}>Approuver</Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F7' },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F5F5F7',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  navTitle: { flex: 1, fontFamily: 'Satoshi-Bold', fontSize: 17, color: colors.dark, textAlign: 'center' },
  scrollContent: { padding: 16, paddingBottom: 120 },

  // Hero studio card
  heroCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 5,
  },
  heroImage: { width: '100%', height: 160 },
  heroPlaceholder: { backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center' },
  statusOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  statusIcon: { fontSize: 20 },
  statusLabel: { fontFamily: 'Satoshi-Bold', fontSize: 15 },
  statusSub: { fontFamily: 'Satoshi-Regular', fontSize: 12, color: '#9CA3AF', marginTop: 1 },
  heroBody: { paddingHorizontal: 16, paddingVertical: 14 },
  heroStudioName: { fontFamily: 'Satoshi-Bold', fontSize: 18, color: colors.dark },
  heroCity: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  heroCityText: { fontFamily: 'Satoshi-Regular', fontSize: 13, color: '#9CA3AF' },

  // Section card
  section: {
    backgroundColor: '#fff',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  sectionTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 13,
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
  },
  divider: { height: 1, backgroundColor: '#F3F4F6', marginHorizontal: 16 },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  infoIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: `${colors.primary}10`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoLabel: { fontFamily: 'Satoshi-Regular', fontSize: 12, color: '#9CA3AF' },
  infoValue: { fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.dark, marginTop: 2 },

  // Artist
  artistHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  artistAvatar: { width: 50, height: 50, borderRadius: 25 },
  artistAvatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: `${colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  artistAvatarInitial: { fontFamily: 'Satoshi-Bold', fontSize: 20, color: colors.primary },
  artistName: { fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.dark },
  artistSub: { fontFamily: 'Satoshi-Regular', fontSize: 13, color: '#9CA3AF', marginTop: 2 },

  // Payment
  payRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  payLabel: { fontFamily: 'Satoshi-Regular', fontSize: 14, color: '#6B7280' },
  payAmount: { fontFamily: 'Satoshi-Bold', fontSize: 15, color: colors.dark },
  payFee: { fontFamily: 'Satoshi-Medium', fontSize: 15, color: '#DC2626' },
  payRowTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#ECFDF5',
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#D1FAE5',
  },
  payLabelTotal: { fontFamily: 'Satoshi-Bold', fontSize: 15, color: '#065F46' },
  payLabelSub: { fontFamily: 'Satoshi-Regular', fontSize: 12, color: '#059669', marginTop: 1 },
  payTotal: { fontFamily: 'Satoshi-Bold', fontSize: 22, color: '#059669' },

  // Pending actions
  actionsCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 5,
    borderWidth: 1.5,
    borderColor: '#FDE68A',
  },
  actionsHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  actionsIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FFFBEB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionsTitle: { fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.dark },
  actionsSub: { fontFamily: 'Satoshi-Regular', fontSize: 13, color: '#6B7280', marginTop: 3, lineHeight: 18 },
  actionsBtns: { flexDirection: 'row' },
  declineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    borderRadius: 14,
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: '#FECACA',
  },
  declineBtnText: { fontFamily: 'Satoshi-Bold', fontSize: 15, color: '#DC2626' },
  approveBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
    paddingVertical: 15,
    borderRadius: 14,
    backgroundColor: '#059669',
  },
  approveBtnText: { fontFamily: 'Satoshi-Bold', fontSize: 15, color: '#fff' },

  // Error
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  errorTitle: { fontFamily: 'Satoshi-Bold', fontSize: 20, color: colors.dark, textAlign: 'center' },
  errorBtn: { marginTop: 20, backgroundColor: colors.primary, paddingHorizontal: 28, paddingVertical: 12, borderRadius: 12 },
  errorBtnText: { fontFamily: 'Satoshi-Bold', fontSize: 15, color: '#fff' },
});
