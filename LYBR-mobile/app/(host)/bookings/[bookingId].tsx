import { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert as RNAlert,
  ActivityIndicator,
  TextInput,
  Modal,
  Pressable,
  Platform,
  KeyboardAvoidingView,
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
  Star,
  Bell,
  CircleXmark,
  AlertTriangle,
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
  review?: {
    id: string;
    rating: number;
    comment?: string;
  };
  paymentHistory?: {
    events?: Array<{
      type: 'refund' | 'declined';
      cancelledBy?: 'host' | 'artist';
      percentage?: number;
      amount?: number;
      reason?: string;
      timestamp?: string;
    }>;
  };
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; iconType: 'pending' | 'confirmed' | 'cancelled' | 'refunded' }> = {
  pending:   { label: 'En attente de confirmation', color: '#D97706', bg: '#FFFBEB', iconType: 'pending' },
  confirmed: { label: 'Réservation confirmée',      color: '#059669', bg: '#ECFDF5', iconType: 'confirmed' },
  cancelled: { label: 'Réservation annulée',        color: '#DC2626', bg: '#FEF2F2', iconType: 'cancelled' },
  refunded:  { label: 'Remboursée',                 color: '#6B7280', bg: '#F9FAFB', iconType: 'refunded' },
};

function StatusIcon({ type, color }: { type: string; color: string }) {
  switch (type) {
    case 'pending': return <Clock size={16} color={color} />;
    case 'confirmed': return <CheckCircle size={16} color={color} />;
    case 'cancelled': return <CircleXmark size={16} color={color} />;
    case 'refunded': return <AlertTriangle size={16} color={color} />;
    default: return <Clock size={16} color={color} />;
  }
}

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

  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [declineReason, setDeclineReason] = useState('');

  // For approving or declining pending bookings
  const updateStatusMutation = useMutation({
    mutationFn: async ({ status, reason }: { status: string; reason?: string }) => {
      await apiClient.patch(`/bookings/${bookingId}/status`, { status, ...(reason && { reason }) });
    },
    onSuccess: (_, { status }) => {
      setShowDeclineModal(false);
      setDeclineReason('');
      queryClient.invalidateQueries({ queryKey: ['host-booking-detail', bookingId] });
      queryClient.invalidateQueries({ queryKey: ['host-bookings'] });
      RNAlert.alert(
        'Succès',
        status === 'confirmed' ? 'Réservation approuvée !' : 'Réservation refusée',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message;
      RNAlert.alert('Erreur', Array.isArray(msg) ? msg[0] : (msg ?? 'Impossible de mettre à jour'));
    },
  });

  // For cancelling confirmed (paid) bookings — triggers Stripe refund
  const refundMutation = useMutation({
    mutationFn: async (reason: string) => {
      await apiClient.post('/payments/refund', { bookingId, ...(reason && { reason }) });
    },
    onSuccess: () => {
      setShowDeclineModal(false);
      setDeclineReason('');
      queryClient.invalidateQueries({ queryKey: ['host-booking-detail', bookingId] });
      queryClient.invalidateQueries({ queryKey: ['host-bookings'] });
      RNAlert.alert(
        'Succès',
        'Réservation annulée et artiste remboursé',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message;
      RNAlert.alert('Erreur', Array.isArray(msg) ? msg[0] : (msg ?? 'Impossible d\'annuler'));
    },
  });

  const isMutating = updateStatusMutation.isPending || refundMutation.isPending;

  const handleApprove = () => {
    RNAlert.alert('Approuver', 'Confirmer l\'approbation de cette réservation ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Approuver', onPress: () => updateStatusMutation.mutate({ status: 'confirmed' }) },
    ]);
  };

  const handleDecline = () => {
    setDeclineReason('');
    setShowDeclineModal(true);
  };

  const handleConfirmDecline = () => {
    if (!declineReason.trim()) {
      RNAlert.alert('Raison requise', 'Veuillez indiquer la raison de l\'annulation.');
      return;
    }
    if (isConfirmed) {
      refundMutation.mutate(declineReason.trim());
    } else {
      updateStatusMutation.mutate({ status: 'cancelled', reason: declineReason.trim() });
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.navBar}>
          <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7} style={styles.backBtn}>
            <ArrowLeft size={22} color={colors.dark} />
          </TouchableOpacity>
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
          <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7} style={styles.backBtn}>
            <ArrowLeft size={22} color={colors.dark} />
          </TouchableOpacity>
        </View>
        <View style={styles.errorContainer}>
          <View style={styles.errorIconWrap}>
            <AlertTriangle size={32} color={colors.muted} />
          </View>
          <Text style={styles.errorTitle}>Réservation introuvable</Text>
          <TouchableOpacity onPress={() => router.back()} activeOpacity={0.8} style={styles.errorBtn}>
            <Text style={styles.errorBtnText}>Retour</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const statusCfg = STATUS_CONFIG[booking.status] ?? STATUS_CONFIG.pending;
  const isPending = booking.status === 'pending';
  const isConfirmed = booking.status === 'confirmed';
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
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
          <ArrowLeft size={22} color={colors.dark} />
        </TouchableOpacity>
        <Text style={styles.navTitle}>Réservation</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Hero studio card */}
        <View style={styles.heroCard}>
          {studioImage ? (
            <Image source={{ uri: studioImage }} style={styles.heroImage} resizeMode="cover" />
          ) : booking.artist?.avatarUrl ? (
            <Image source={{ uri: booking.artist.avatarUrl }} style={styles.heroImage} resizeMode="cover" />
          ) : (
            <View style={[styles.heroImage, styles.heroPlaceholder]}>
              <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: `${colors.accent}20`, justifyContent: 'center', alignItems: 'center' }}>
                <Text style={{ fontFamily: 'Poppins-Bold', fontSize: 28, color: colors.accent }}>
                  {booking.artist?.name?.charAt(0)?.toUpperCase() ?? 'A'}
                </Text>
              </View>
            </View>
          )}
          {/* Status overlay */}
          <View style={[styles.statusOverlay, { backgroundColor: statusCfg.bg }]}>
            <StatusIcon type={statusCfg.iconType} color={statusCfg.color} />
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

        {/* Pending actions — shown at top for visibility */}
        {isPending && (
          <View style={[styles.actionsCard, { marginTop: 16 }]}>
            <View style={styles.actionsHeader}>
              <View style={styles.actionsIconWrap}>
                <Bell size={18} color={colors.accent} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.actionsTitle}>Action requise</Text>
                <Text style={styles.actionsSub}>
                  Cet artiste attend votre confirmation
                </Text>
              </View>
            </View>
            <View style={styles.actionsBtns}>
              <TouchableOpacity
                onPress={handleDecline}
                disabled={isMutating}
                activeOpacity={0.8}
                style={styles.declineBtn}
              >
                <Xmark size={18} color="#DC2626" />
                <Text style={[styles.declineBtnText, { marginLeft: 8 }]}>Refuser</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleApprove}
                disabled={isMutating}
                activeOpacity={0.85}
                style={[styles.approveBtn, { marginLeft: 12 }]}
              >
                {isMutating ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <CheckCircle size={18} color="#fff" />
                    <Text style={[styles.approveBtnText, { marginLeft: 8 }]}>Approuver</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}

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

        {/* Cancel confirmed booking */}
        {isConfirmed && (
          <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
            <View style={[styles.actionsCard, { borderColor: `${colors.error}30` }]}>
              <View style={styles.actionsHeader}>
                <View style={[styles.actionsIconWrap, { backgroundColor: `${colors.error}15` }]}>
                  <CircleXmark size={18} color={colors.error} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[styles.actionsTitle, { color: colors.error }]}>Annuler la réservation</Text>
                  <Text style={styles.actionsSub}>
                    L'artiste sera remboursé intégralement
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={handleDecline}
                disabled={isMutating}
                activeOpacity={0.85}
                style={{ paddingVertical: 14, borderRadius: 14, backgroundColor: colors.error, alignItems: 'center' }}
              >
                {isMutating ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 15, color: '#fff' }}>Annuler cette réservation</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Artist Review */}
        {booking.review && (
          <View style={[styles.section, { marginTop: 16 }]}>
            <SectionTitle title="Avis de l'artiste" />
            <View style={styles.reviewContent}>
              <View style={styles.reviewStars}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={18}
                    color={star <= booking.review!.rating ? colors.warning : `${colors.dark}20`}
                    style={star > 1 ? { marginLeft: 4 } : undefined}
                  />
                ))}
                <Text style={styles.reviewRatingText}>
                  {booking.review.rating}/5
                </Text>
              </View>
              {booking.review.comment ? (
                <Text style={styles.reviewComment}>
                  &ldquo;{booking.review.comment}&rdquo;
                </Text>
              ) : null}
            </View>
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

        {/* Cancellation / Refund Info */}
        {(booking.status === 'cancelled' || booking.status === 'refunded') && (() => {
          const events = booking.paymentHistory?.events ?? [];
          const refundEvent = [...events].reverse().find(e => e.type === 'refund');
          const declineEvent = [...events].reverse().find(e => e.type === 'declined');
          const event = refundEvent || declineEvent;
          const cancelledBy = event?.cancelledBy;
          const percentage = refundEvent?.percentage;
          const refundAmount = refundEvent?.amount != null ? Number(refundEvent.amount).toFixed(2) : null;

          let title = '';
          let subtitle = '';
          let accentColor: string = colors.muted;

          if (declineEvent && !refundEvent) {
            title = 'Vous avez refusé cette réservation';
            subtitle = 'L\'artiste a été remboursé intégralement (100%)';
            accentColor = colors.error;
          } else if (cancelledBy === 'host') {
            title = 'Vous avez annulé cette réservation';
            subtitle = `L'artiste a été remboursé intégralement (100%)${refundAmount ? ` — ${refundAmount} €` : ''}`;
            accentColor = colors.error;
          } else if (cancelledBy === 'artist') {
            title = 'L\'artiste a annulé cette réservation';
            subtitle = `Remboursé à ${percentage ?? 0}%${refundAmount ? ` — ${refundAmount} €` : ''}`;
            accentColor = colors.warning;
          } else {
            title = booking.status === 'refunded' ? 'Réservation remboursée' : 'Réservation annulée';
            subtitle = booking.status === 'cancelled' ? 'L\'artiste a été remboursé intégralement (100%)' : '';
            accentColor = colors.error;
          }

          return (
            <View style={[styles.section, { marginTop: 16 }]}>
              <View style={{ borderRadius: 14, backgroundColor: accentColor + '10', flexDirection: 'row', alignItems: 'center', padding: 16 }}>
                <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: accentColor + '20', justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
                  <AlertTriangle size={18} color={accentColor} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 14, color: accentColor }}>{title}</Text>
                  {subtitle ? <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.muted, marginTop: 2 }}>{subtitle}</Text> : null}
                </View>
              </View>
            </View>
          );
        })()}

      </ScrollView>

      {/* Decline Reason Modal */}
      <Modal
        visible={showDeclineModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeclineModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={declineStyles.overlay}
        >
          <Pressable style={declineStyles.backdrop} onPress={() => { if (!isMutating) setShowDeclineModal(false); }} />
          <View style={declineStyles.card}>
            <Text style={declineStyles.title}>{isConfirmed ? 'Annuler la réservation' : 'Refuser la réservation'}</Text>
            <Text style={declineStyles.subtitle}>
              {isConfirmed
                ? 'Veuillez indiquer la raison de l\'annulation. L\'artiste sera remboursé intégralement.'
                : 'Veuillez indiquer la raison de l\'annulation. L\'artiste sera notifié.'}
            </Text>
            <TextInput
              style={declineStyles.input}
              placeholder="Ex : Studio indisponible à cette date..."
              placeholderTextColor={colors.muted}
              value={declineReason}
              onChangeText={setDeclineReason}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              autoFocus
            />
            <View style={declineStyles.actions}>
              <TouchableOpacity
                style={declineStyles.cancelBtn}
                onPress={() => setShowDeclineModal(false)}
              >
                <Text style={declineStyles.cancelBtnText}>Retour</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[declineStyles.confirmBtn, (!declineReason.trim() || isMutating) && { opacity: 0.4 }]}
                onPress={handleConfirmDecline}
                disabled={isMutating || !declineReason.trim()}
              >
                <Text style={declineStyles.confirmBtnText}>
                  {isMutating ? 'Traitement...' : 'Confirmer'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  heroPlaceholder: { backgroundColor: `${colors.accent}12`, justifyContent: 'center', alignItems: 'center' },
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
  statusSub: { fontFamily: 'Satoshi-Medium', fontSize: 12, color: '#9CA3AF', marginTop: 1 },
  heroBody: { paddingHorizontal: 16, paddingVertical: 14 },
  heroStudioName: { fontFamily: 'Satoshi-Bold', fontSize: 18, color: colors.dark },
  heroCity: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  heroCityText: { fontFamily: 'Satoshi-Medium', fontSize: 13, color: '#9CA3AF' },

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
  infoLabel: { fontFamily: 'Satoshi-Medium', fontSize: 12, color: '#9CA3AF' },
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
    backgroundColor: `${colors.accent}15`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  artistAvatarInitial: { fontFamily: 'Satoshi-Bold', fontSize: 20, color: colors.accent },
  artistName: { fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.dark },
  artistSub: { fontFamily: 'Satoshi-Medium', fontSize: 13, color: '#9CA3AF', marginTop: 2 },

  // Payment
  payRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  payLabel: { fontFamily: 'Satoshi-Medium', fontSize: 14, color: '#6B7280' },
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
  payLabelSub: { fontFamily: 'Satoshi-Medium', fontSize: 12, color: '#059669', marginTop: 1 },
  payTotal: { fontFamily: 'Satoshi-Bold', fontSize: 22, color: '#059669' },

  // Pending actions
  actionsCard: {
    backgroundColor: colors.primary + '08',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1.5,
    borderColor: colors.accent + '30',
  },
  actionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  actionsIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.accent + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionsTitle: { fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.accent },
  actionsSub: { fontFamily: 'Satoshi-Medium', fontSize: 13, color: '#6B7280', marginTop: 3, lineHeight: 18 },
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

  // Review
  reviewContent: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  reviewStars: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewRatingText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: colors.dark,
    marginLeft: 10,
  },
  reviewComment: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: '#6B7280',
    fontStyle: 'italic',
    marginTop: 10,
    lineHeight: 20,
  },

  // Error
  errorIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: `${colors.muted}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  errorTitle: { fontFamily: 'Satoshi-Bold', fontSize: 20, color: colors.dark, textAlign: 'center' },
  errorBtn: { marginTop: 20, backgroundColor: colors.primary, paddingHorizontal: 28, paddingVertical: 12, borderRadius: 12 },
  errorBtnText: { fontFamily: 'Satoshi-Bold', fontSize: 15, color: '#fff' },
});

const declineStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  card: {
    width: '85%',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
  },
  title: {
    fontFamily: 'Poppins-Bold',
    fontSize: 18,
    color: colors.dark,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: colors.muted,
    lineHeight: 18,
    marginBottom: 16,
  },
  input: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.dark,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    minHeight: 90,
    backgroundColor: '#F9FAFB',
    marginBottom: 20,
  },
  actions: {
    flexDirection: 'row',
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    marginRight: 10,
  },
  cancelBtnText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.muted,
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.error,
    alignItems: 'center',
  },
  confirmBtnText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: '#fff',
  },
});
