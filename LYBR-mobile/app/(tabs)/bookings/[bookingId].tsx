/**
 * BookingDetailPage - Full reservation details with actions
 *
 * Shows complete booking information with:
 * - Studio image hero
 * - Booking timeline (check-in/out, duration)
 * - Location, guest info, booking reference
 * - Action buttons: Review/Refund, See Location, Add to Calendar
 */

import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  Pressable,
  Platform,
  Linking,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Animated,
  Easing,
  StatusBar,
  Alert as RNAlert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, differenceInHours } from 'date-fns';
import { fr } from 'date-fns/locale';
import * as Calendar from 'expo-calendar';
import { apiClient } from '../../../src/services/api/client';
import { colors } from '../../../src/theme';
import { Badge } from '../../../src/components/ui/Badge';
import { Button } from '../../../src/components/ui/Button';
import {
  ArrowLeft,
  ArrowRight,
  Calendar as CalendarIcon,
  CalendarPlus,
  Clock,
  LocationDot,
  User,
  Receipt,
  Star,
  AlertTriangle,
  Check,
} from '../../../src/components/icons';
import type { Booking, User as UserType } from '../../../src/types';
import ReviewModal from '../../../src/components/ReviewModal';
import RefundModal from '../../../src/components/RefundModal';
import { useAuthStore } from '../../../src/stores/authStore';
import { useUIStore } from '../../../src/stores/uiStore';

// Calendar Added Toast Component
function CalendarAddedToast({ visible, onHide }: { visible: boolean; onHide: () => void }) {
  const translateY = useRef(new Animated.Value(100)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          damping: 15,
          stiffness: 150,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
          damping: 12,
          stiffness: 180,
        }),
      ]).start();

      // Auto hide after 3 seconds
      const timer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(translateY, {
            toValue: 100,
            duration: 300,
            useNativeDriver: true,
            easing: Easing.in(Easing.ease),
          }),
          Animated.timing(opacity, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start(onHide);
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        styles.calendarToast,
        {
          transform: [{ translateY }, { scale }],
          opacity,
        },
      ]}
    >
      <View style={styles.calendarToastIcon}>
        <Check size={20} color="#fff" />
      </View>
      <View style={styles.calendarToastContent}>
        <Text style={styles.calendarToastTitle}>Ajouté au calendrier</Text>
        <Text style={styles.calendarToastSubtitle}>L'événement a été créé avec succès</Text>
      </View>
    </Animated.View>
  );
}

// Booking status config
type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'refunded';

const STATUS_CONFIG: Record<BookingStatus, { label: string; variant: 'default' | 'success' | 'error' | 'warning' | 'info' }> = {
  pending: { label: 'En attente', variant: 'warning' },
  confirmed: { label: 'Confirmée', variant: 'success' },
  cancelled: { label: 'Annulée', variant: 'error' },
  completed: { label: 'Terminée', variant: 'info' },
  refunded: { label: 'Remboursée', variant: 'default' },
};

// Extended booking type with studio details
interface BookingWithDetails extends Booking {
  studio?: {
    name: string;
    address?: {
      city?: string;
      street?: string;
      postalCode?: string;
      country?: string;
    };
    location?: { lat: number; lng: number };
    images?: string[];
    priceHour?: number;
  };
  artist?: UserType;
  host?: {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string;
  };
  amount?: number;
  canReview?: boolean;
  review?: {
    id: string;
    rating: number;
  };
}

// Calculate duration in hours
function calculateDuration(start: Date, end: Date): number {
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60) * 10) / 10;
}

// Format full address
function formatAddress(address?: { city?: string; street?: string; postalCode?: string; country?: string }): string {
  if (!address) return 'Adresse non définie';
  const parts = [address.street, address.postalCode, address.city].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'Adresse non définie';
}

export default function BookingDetailPage() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { showToast } = useUIStore();
  const insets = useSafeAreaInsets();

  // Modal states
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showCalendarToast, setShowCalendarToast] = useState(false);

  // Fetch booking details
  const {
    data: booking,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['booking', bookingId],
    queryFn: async () => {
      const response = await apiClient.get<BookingWithDetails>(`/bookings/${bookingId}`);
      return response.data;
    },
    enabled: !!bookingId,
  });

  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  // Parse dates
  const startDate = useMemo(() => booking?.slotStart ? new Date(booking.slotStart) : null, [booking?.slotStart]);
  const endDate = useMemo(() => booking?.slotEnd ? new Date(booking.slotEnd) : null, [booking?.slotEnd]);
  const now = new Date();

  // Determine if session has ended (for Review/Refund button logic)
  const isSessionEnded = useMemo(() => {
    if (!endDate) return false;
    return now > endDate;
  }, [endDate, now]);

  // Calculate hours until session for refund policy
  const hoursUntilSession = useMemo(() => {
    if (!startDate) return 0;
    return Math.max(0, differenceInHours(startDate, now));
  }, [startDate, now]);

  // Show Review button if session ended and can review
  const showReviewButton = isSessionEnded && booking?.canReview && !booking?.review;

  // Show Refund button if session hasn't started and booking is confirmed
  const showRefundButton = !isSessionEnded &&
    booking?.status === 'confirmed' &&
    booking?.paymentStatus === 'succeeded';

  // Show Cancel button for pending bookings (no payment yet)
  const showCancelButton = booking?.status === 'pending';

  // Cancel pending booking mutation
  const cancelMutation = useMutation({
    mutationFn: async () => {
      await apiClient.patch(`/bookings/${bookingId}/cancel`);
    },
    onSuccess: () => {
      refetch();
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      showToast({ title: 'Réservation annulée', type: 'success' });
    },
    onError: (err: any) => {
      RNAlert.alert('Erreur', err.response?.data?.message ?? 'Impossible d\'annuler la réservation');
    },
  });

  const handleCancelBooking = () => {
    RNAlert.alert(
      'Annuler la réservation',
      'Êtes-vous sûr de vouloir annuler cette demande de réservation ?',
      [
        { text: 'Non', style: 'cancel' },
        { text: 'Oui, annuler', style: 'destructive', onPress: () => cancelMutation.mutate() },
      ],
    );
  };

  // Open maps with studio location
  const handleOpenMaps = useCallback(() => {
    if (!booking?.studio) return;

    const { location, address, name } = booking.studio;
    const lat = location?.lat;
    const lng = location?.lng;
    const studioName = encodeURIComponent(name || 'Studio');
    const fullAddress = encodeURIComponent(formatAddress(address));

    let url: string;

    if (Platform.OS === 'ios') {
      // Apple Maps
      if (lat && lng) {
        url = `maps://maps.apple.com/?q=${studioName}&ll=${lat},${lng}`;
      } else {
        url = `maps://maps.apple.com/?q=${fullAddress}`;
      }
    } else {
      // Google Maps
      if (lat && lng) {
        url = `https://maps.google.com/?q=${lat},${lng}`;
      } else {
        url = `https://maps.google.com/?q=${fullAddress}`;
      }
    }

    Linking.openURL(url).catch(() => {
      showToast({ title: 'Impossible d\'ouvrir l\'application Maps', type: 'error' });
    });
  }, [booking?.studio, showToast]);

  // Add to calendar
  const handleAddToCalendar = useCallback(async () => {
    if (!booking || !startDate || !endDate) return;

    try {
      // Request calendar permissions
      const { status } = await Calendar.requestCalendarPermissionsAsync();

      if (status !== 'granted') {
        showToast({ title: 'Permission calendrier refusée', type: 'error' });
        return;
      }

      // Get default calendar
      const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
      const defaultCalendar = calendars.find(
        (cal) => cal.allowsModifications && (
          Platform.OS === 'ios' ? cal.source.name === 'iCloud' || cal.source.name === 'Default' : cal.isPrimary
        )
      ) || calendars.find((cal) => cal.allowsModifications);

      if (!defaultCalendar) {
        showToast({ title: 'Aucun calendrier disponible', type: 'error' });
        return;
      }

      // Create event
      const eventDetails = {
        title: `Réservation au studio - ${booking.studio?.name || 'Studio'}`,
        startDate: startDate,
        endDate: endDate,
        location: formatAddress(booking.studio?.address),
        notes: `Studio: ${booking.studio?.name || 'Studio'}\nRéférence: ${booking.id.slice(0, 8).toUpperCase()}`,
        timeZone: 'Europe/Paris',
      };

      await Calendar.createEventAsync(defaultCalendar.id, eventDetails);
      // Show success toast animation
      setShowCalendarToast(true);
    } catch (error) {
      console.error('Calendar error:', error);
      showToast({ title: 'Erreur lors de l\'ajout au calendrier', type: 'error' });
    }
  }, [booking, startDate, endDate, showToast]);

  // Loading state
  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error state
  if (isError || !booking) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft size={20} color={colors.dark} />
          </Pressable>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorEmoji}>😕</Text>
          <Text style={styles.errorTitle}>Oups, une erreur</Text>
          <Text style={styles.errorMessage}>
            {error instanceof Error ? error.message : 'Impossible de charger la réservation'}
          </Text>
          <Button variant="primary" onPress={() => refetch()} style={{ marginTop: 20 }}>
            Réessayer
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  const statusConfig = STATUS_CONFIG[booking.status as BookingStatus] ?? STATUS_CONFIG.pending;
  const duration = startDate && endDate ? calculateDuration(startDate, endDate) : 0;
  const imageUrl = booking.studio?.images?.[0];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar barStyle="light-content" />
      
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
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
        {/* Studio Hero Image - Full width to top */}
        <View style={styles.heroContainer}>
          {imageUrl ? (
            <Image
              source={{ uri: imageUrl }}
              style={styles.heroImage}
              resizeMode="cover"
            />
          ) : booking.host?.avatarUrl ? (
            <Image
              source={{ uri: booking.host.avatarUrl }}
              style={styles.heroImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.heroPlaceholder}>
              <View style={styles.heroPlaceholderAvatar}>
                <Text style={styles.heroPlaceholderInitial}>
                  {booking.host?.name?.charAt(0)?.toUpperCase() ?? 'S'}
                </Text>
              </View>
            </View>
          )}
          
          {/* Gradient overlay from bottom */}
          <LinearGradient
            colors={['transparent', `${colors.dark}EE`]}
            style={styles.heroGradient}
          />
          
          {/* Header overlay on image */}
          <SafeAreaView edges={['top']} style={styles.heroHeaderOverlay}>
            <Pressable style={styles.heroBackButton} onPress={() => router.back()}>
              <ArrowLeft size={20} color={colors.dark} />
            </Pressable>
            <Text style={styles.heroHeaderTitle}>Réservation</Text>
            <View style={{ width: 40 }} />
          </SafeAreaView>
          
          {/* Studio info at bottom */}
          <View style={styles.heroContent}>
            {/* Status Badge */}
            <View style={[
              styles.statusBadge,
              statusConfig.variant === 'success' && styles.statusBadgeSuccess,
              statusConfig.variant === 'warning' && styles.statusBadgeWarning,
              statusConfig.variant === 'error' && styles.statusBadgeError,
              statusConfig.variant === 'info' && styles.statusBadgeInfo,
              statusConfig.variant === 'default' && styles.statusBadgeDefault,
            ]}>
              <Text style={styles.statusBadgeText}>{statusConfig.label}</Text>
            </View>
            <Text style={styles.heroStudioName}>{booking.studio?.name || 'Studio'}</Text>
            {booking.studio?.address?.city && (
              <View style={styles.heroLocation}>
                <LocationDot size={14} color="rgba(255,255,255,0.9)" />
                <Text style={styles.heroLocationText}>{booking.studio.address.city}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Session Time Card - Modern design */}
        <View style={styles.section}>
          <View style={styles.sessionCard}>
            {/* Date row */}
            <View style={styles.sessionDateRow}>
              <CalendarIcon size={16} color={colors.accent} />
              <Text style={styles.sessionDateText}>
                {startDate ? format(startDate, 'EEEE d MMMM yyyy', { locale: fr }) : '-'}
              </Text>
            </View>
            
            {/* Time row */}
            <View style={styles.sessionTimeRow}>
              <View style={styles.sessionTimeBox}>
                <Text style={styles.sessionTimeBoxLabel}>Début</Text>
                <Text style={styles.sessionTimeBoxValue}>
                  {startDate ? format(startDate, 'HH:mm') : '--:--'}
                </Text>
              </View>
              
              <View style={styles.sessionDurationPill}>
                <Clock size={14} color={colors.accent} />
                <Text style={styles.sessionDurationPillText}>{duration}h</Text>
              </View>
              
              <View style={styles.sessionTimeBox}>
                <Text style={styles.sessionTimeBoxLabel}>Fin</Text>
                <Text style={styles.sessionTimeBoxValue}>
                  {endDate ? format(endDate, 'HH:mm') : '--:--'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Details Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Détails</Text>
          <View style={styles.detailsCard}>
            {/* Location */}
            <Pressable style={styles.detailRow} onPress={handleOpenMaps}>
              <View style={[styles.detailIcon, { backgroundColor: `${colors.primary}15` }]}>
                <LocationDot size={16} color={colors.primary} />
              </View>
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Adresse</Text>
                <Text style={styles.detailValue}>{formatAddress(booking.studio?.address)}</Text>
              </View>
              <Text style={styles.detailAction}>Voir</Text>
            </Pressable>

            {/* Booking Reference */}
            <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
              <View style={[styles.detailIcon, { backgroundColor: `${colors.dark}10` }]}>
                <Receipt size={16} color={colors.dark} />
              </View>
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Référence</Text>
                <Text style={[styles.detailValue, styles.referenceValue]}>
                  {booking.id.slice(0, 8).toUpperCase()}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Proprietaire Section */}
        {booking.host && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Propriétaire</Text>
            <View style={styles.detailsCard}>
              <View style={{ padding: 16, flexDirection: 'row', alignItems: 'center' }}>
                {booking.host.avatarUrl ? (
                  <Image source={{ uri: booking.host.avatarUrl }} style={styles.hostAvatar} />
                ) : (
                  <View style={styles.hostAvatarPlaceholder}>
                    <Text style={styles.hostAvatarInitial}>
                      {booking.host.name?.charAt(0)?.toUpperCase() ?? 'P'}
                    </Text>
                  </View>
                )}
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={styles.hostName}>{booking.host.name}</Text>
                  {booking.host.email && (
                    <Text style={styles.hostEmail}>{booking.host.email}</Text>
                  )}
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Price Breakdown */}
        {booking.amount && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tarification</Text>
            <View style={styles.priceCard}>
              <View style={styles.priceHeader}>
                <Text style={styles.priceHeaderLabel}>Détails du paiement</Text>
                <View style={styles.pricePaidBadge}>
                  <Check size={12} color={colors.success} />
                  <Text style={styles.pricePaidText}>Payé</Text>
                </View>
              </View>
              <View style={styles.priceBreakdown}>
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Session studio</Text>
                  <Text style={styles.priceValue}>
                    {duration}h × €{booking.studio?.priceHour || 0}
                  </Text>
                </View>
              </View>
              <View style={styles.priceDivider} />
              <View style={styles.priceTotalRow}>
                <Text style={styles.priceTotalLabel}>Total payé</Text>
                <Text style={styles.priceTotalValue}>€{booking.amount}</Text>
              </View>
            </View>
          </View>
        )}

        {/* Review Display (if exists) */}
        {booking.review && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Votre avis</Text>
            <View style={styles.reviewCard}>
              <View style={styles.reviewStars}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={20}
                    color={star <= booking.review!.rating ? colors.warning : `${colors.dark}20`}
                  />
                ))}
              </View>
              <Text style={styles.reviewText}>
                Merci pour votre avis !
              </Text>
            </View>
          </View>
        )}

        {/* Cancellation / Refund Info */}
        {(booking.status === 'cancelled' || booking.status === 'refunded') && (() => {
          const events = booking.paymentHistory?.events ?? [];
          const refundEvent = [...events].reverse().find(e => e.type === 'refund');
          const declineEvent = [...events].reverse().find(e => e.type === 'declined');
          const event = refundEvent || declineEvent;
          const cancelledBy = event?.cancelledBy;
          const percentage = refundEvent?.percentage;
          const refundAmount = refundEvent?.amount != null ? Number(refundEvent.amount).toFixed(2) : null;
          const totalPaid = Number(booking.amount ?? 0);

          let title = '';
          let accentColor: string = colors.muted;

          if (declineEvent && !refundEvent) {
            title = 'Annulée par le propriétaire';
            accentColor = colors.error;
          } else if (cancelledBy === 'host') {
            title = 'Annulée par le propriétaire';
            accentColor = colors.error;
          } else if (cancelledBy === 'artist') {
            title = 'Vous avez annulé cette réservation';
            accentColor = colors.warning;
          } else {
            title = booking.status === 'refunded' ? 'Réservation remboursée' : 'Réservation annulée';
            accentColor = colors.error;
          }

          const cancelNote = event?.cancelNote;
          const hasRefund = refundAmount != null;

          return (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Annulation</Text>
              <View style={styles.cancelCard}>
                {/* Header */}
                <View style={styles.cancelHeader}>
                  <View style={[styles.cancelIconWrap, { backgroundColor: accentColor + '15' }]}>
                    <AlertTriangle size={20} color={accentColor} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 14 }}>
                    <Text style={[styles.cancelTitle, { color: accentColor }]}>{title}</Text>
                    <Text style={styles.cancelDate}>
                      {event?.timestamp ? format(new Date(event.timestamp), 'd MMMM yyyy à HH:mm', { locale: fr }) : ''}
                    </Text>
                  </View>
                </View>

                {/* Cancel Note */}
                {cancelNote ? (
                  <View style={styles.cancelNoteBox}>
                    <Text style={styles.cancelNoteLabel}>Raison</Text>
                    <Text style={styles.cancelNoteText}>« {cancelNote} »</Text>
                  </View>
                ) : null}

                {/* Refund breakdown */}
                {hasRefund && (
                  <View style={styles.cancelRefundBox}>
                    <View style={styles.cancelRefundRow}>
                      <Text style={styles.cancelRefundLabel}>Montant payé</Text>
                      <Text style={styles.cancelRefundValue}>{totalPaid.toFixed(2)} €</Text>
                    </View>
                    <View style={styles.cancelRefundDivider} />
                    <View style={styles.cancelRefundRow}>
                      <Text style={styles.cancelRefundLabel}>Taux de remboursement</Text>
                      <Text style={[styles.cancelRefundValue, { color: colors.accent }]}>{percentage ?? 100}%</Text>
                    </View>
                    <View style={styles.cancelRefundDivider} />
                    <View style={styles.cancelRefundRow}>
                      <Text style={[styles.cancelRefundLabel, { fontFamily: 'Satoshi-Bold', color: colors.dark }]}>Remboursé</Text>
                      <Text style={[styles.cancelRefundValue, { fontFamily: 'Satoshi-Bold', fontSize: 18, color: colors.success }]}>{refundAmount} €</Text>
                    </View>
                  </View>
                )}

                {/* No refund (declined before payment) */}
                {!hasRefund && declineEvent && (
                  <View style={styles.cancelRefundBox}>
                    <View style={styles.cancelRefundRow}>
                      <Text style={styles.cancelRefundLabel}>Remboursement</Text>
                      <Text style={[styles.cancelRefundValue, { color: colors.success }]}>Intégral (100%)</Text>
                    </View>
                  </View>
                )}
              </View>
            </View>
          );
        })()}

        {/* Spacer for bottom buttons */}
        <View style={{ height: 180 }} />
      </ScrollView>

      {/* Compact Floating Action Bar */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.actionBar}>
          {/* Location Button */}
          <Pressable 
            style={styles.actionIconButton} 
            onPress={handleOpenMaps}
          >
            <LocationDot size={18} color={colors.dark} />
          </Pressable>

          {/* Calendar Button */}
          <Pressable 
            style={styles.actionIconButton} 
            onPress={handleAddToCalendar}
          >
            <CalendarPlus size={18} color={colors.dark} />
          </Pressable>

          {/* Primary Action */}
          {showReviewButton && (
            <Pressable 
              style={styles.actionPrimaryButton}
              onPress={() => setShowReviewModal(true)}
            >
              <Star size={16} color="#fff" />
              <Text style={styles.actionPrimaryText}>Laisser un avis</Text>
            </Pressable>
          )}

          {showRefundButton && (
            <Pressable
              style={styles.actionDangerButton}
              onPress={() => setShowRefundModal(true)}
            >
              <AlertTriangle size={16} color="#fff" />
              <Text style={styles.actionPrimaryText}>Remboursement</Text>
            </Pressable>
          )}

          {showCancelButton && (
            <Pressable
              style={styles.actionDangerButton}
              onPress={handleCancelBooking}
              disabled={cancelMutation.isPending}
            >
              {cancelMutation.isPending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <AlertTriangle size={16} color="#fff" />
                  <Text style={styles.actionPrimaryText}>Annuler</Text>
                </>
              )}
            </Pressable>
          )}

          {/* Show a neutral button if no specific action available */}
          {!showReviewButton && !showRefundButton && !showCancelButton && (
            <View style={styles.actionPrimaryButton}>
              <Check size={16} color="#fff" />
              <Text style={styles.actionPrimaryText}>{statusConfig.label}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Modals */}
      <ReviewModal
        visible={showReviewModal}
        booking={booking}
        onClose={() => setShowReviewModal(false)}
        onSuccess={() => {
          setShowReviewModal(false);
          refetch();
          showToast({ title: 'Avis envoyé avec succès !', type: 'success' });
        }}
      />

      <RefundModal
        visible={showRefundModal}
        booking={booking}
        userRole={user?.role || 'artist'}
        onClose={() => setShowRefundModal(false)}
        onSuccess={() => {
          setShowRefundModal(false);
          refetch();
          showToast({ title: 'Remboursement demandé avec succès', type: 'success' });
        }}
      />

      {/* Calendar Added Toast */}
      <CalendarAddedToast
        visible={showCalendarToast}
        onHide={() => setShowCalendarToast(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${colors.dark}08`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  // Hero
  heroContainer: {
    height: 280,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: `${colors.accent}12`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroPlaceholderAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${colors.accent}20`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroPlaceholderInitial: {
    fontFamily: 'Poppins-Bold',
    fontSize: 36,
    color: colors.accent,
  },
  heroGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '70%',
  },
  heroHeaderOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  heroBackButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  heroHeaderTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 18,
    color: '#fff',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 12,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: `${colors.dark}88`,
  },
  heroContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  // Status Badge
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 10,
  },
  statusBadgeSuccess: {
    backgroundColor: colors.success,
  },
  statusBadgeWarning: {
    backgroundColor: colors.warning,
  },
  statusBadgeError: {
    backgroundColor: colors.error,
  },
  statusBadgeInfo: {
    backgroundColor: colors.info,
  },
  statusBadgeDefault: {
    backgroundColor: colors.muted,
  },
  statusBadgeText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 11,
    color: '#fff',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  heroStudioName: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 24,
    color: '#fff',
    marginBottom: 4,
  },
  heroLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroLocationText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
  },
  // Sections
  section: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sectionTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 12,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  // Session Card
  sessionCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  sessionDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  sessionDateText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 15,
    color: colors.dark,
    textTransform: 'capitalize',
  },
  sessionTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sessionTimeBox: {
    flex: 1,
    backgroundColor: colors.light,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  sessionTimeBoxLabel: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 11,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  sessionTimeBoxValue: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 22,
    color: colors.dark,
  },
  sessionDurationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: `${colors.accent}15`,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    marginHorizontal: 12,
  },
  sessionDurationPillText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: colors.accent,
  },
  // Details
  detailsCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailContent: {
    flex: 1,
    marginLeft: 12,
  },
  detailLabel: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 11,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailValue: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 15,
    color: colors.dark,
    marginTop: 2,
  },
  referenceValue: {
    fontFamily: 'Satoshi-Bold',
    letterSpacing: 1,
  },
  detailAction: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 13,
    color: colors.primary,
  },
  // Price
  priceCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  priceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  priceHeaderLabel: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: colors.dark,
  },
  pricePaidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: `${colors.success}15`,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  pricePaidText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 11,
    color: colors.success,
    textTransform: 'uppercase',
  },
  priceBreakdown: {
    marginBottom: 4,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  priceLabel: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.muted,
  },
  priceValue: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.dark,
  },
  priceDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
  },
  priceTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  priceTotalLabel: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: colors.dark,
  },
  priceTotalValue: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 28,
    color: colors.accent,
  },
  // Review
  reviewCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  reviewStars: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 8,
  },
  reviewText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.muted,
  },
  // Host / Proprietaire
  hostAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  hostAvatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: `${colors.accent}15`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hostAvatarInitial: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 20,
    color: colors.accent,
  },
  hostName: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: colors.dark,
  },
  hostEmail: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: colors.muted,
    marginTop: 2,
  },
  // Cancellation Card
  cancelCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  cancelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cancelIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 15,
  },
  cancelDate: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  cancelNoteBox: {
    marginTop: 16,
    backgroundColor: `${colors.dark}06`,
    borderRadius: 12,
    padding: 14,
  },
  cancelNoteLabel: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 11,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  cancelNoteText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.dark,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  cancelRefundBox: {
    marginTop: 16,
    backgroundColor: `${colors.dark}05`,
    borderRadius: 12,
    padding: 14,
  },
  cancelRefundRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  cancelRefundDivider: {
    height: 1,
    backgroundColor: `${colors.dark}10`,
  },
  cancelRefundLabel: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.muted,
  },
  cancelRefundValue: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.dark,
  },
  // Footer - Compact Action Bar
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
  },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  actionIconButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: `${colors.dark}08`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionPrimaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  actionDangerButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    backgroundColor: colors.error,
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  actionPrimaryText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: '#fff',
  },
  // Loading & Error
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.muted,
    marginTop: 12,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  errorEmoji: {
    fontSize: 56,
    marginBottom: 20,
  },
  errorTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 20,
    color: colors.dark,
    textAlign: 'center',
  },
  errorMessage: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 8,
  },
  // Calendar Toast
  calendarToast: {
    position: 'absolute',
    bottom: 160,
    left: 20,
    right: 20,
    backgroundColor: colors.dark,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  calendarToastIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.success,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  calendarToastContent: {
    flex: 1,
  },
  calendarToastTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: '#fff',
    marginBottom: 2,
  },
  calendarToastSubtitle: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
  },
});
