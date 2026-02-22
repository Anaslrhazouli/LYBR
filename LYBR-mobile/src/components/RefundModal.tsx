/**
 * RefundModal - Shows cancellation/refund conditions based on user role
 *
 * Cloned from web version with React Native adaptations:
 * - For hosts: Full refund to artist, simple confirmation
 * - For artists: Tiered refund percentage based on hours until booking
 *   - >48h: 90% refund
 *   - 24-48h: 50% refund
 *   - <24h: 30% refund
 *   - Past/No-show: 0%
 */

import { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform,
  Switch,
} from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { differenceInHours } from 'date-fns';
import { apiClient } from '../services/api/client';
import { colors } from '../theme';
import { Button } from './ui/Button';
import { Xmark, AlertTriangle, CheckCircle, CircleInfo } from './icons';
import type { Booking, UserRole } from '../types';

interface RefundModalProps {
  visible: boolean;
  booking: Booking | null;
  userRole: UserRole;
  onClose: () => void;
  onSuccess?: () => void;
}

interface RefundInfo {
  percentage: number;
  refundAmount: number;
  keepAmount: number;
  hoursUntilBooking?: number;
  tier: 'full' | 'moreThan48h' | '24to48h' | 'lessThan24h' | 'past';
}

export default function RefundModal({
  visible,
  booking,
  userRole,
  onClose,
  onSuccess,
}: RefundModalProps) {
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Reset state when modal opens
  useEffect(() => {
    if (visible) {
      setConfirmed(false);
      setError(null);
    }
  }, [visible]);

  // Calculate refund percentage for artists based on time until booking
  const refundInfo = useMemo<RefundInfo | null>(() => {
    if (!booking) return null;

    const hoursUntilBooking = differenceInHours(new Date(booking.slotStart), new Date());
    const amount = Number((booking as any).amount) || 0;

    if (userRole === 'host') {
      // Host always gives full refund
      return {
        percentage: 100,
        refundAmount: amount,
        keepAmount: 0,
        tier: 'full',
      };
    }

    // Artist tiered refund
    let percentage: number;
    let tier: RefundInfo['tier'];

    if (hoursUntilBooking > 48) {
      percentage = 90;
      tier = 'moreThan48h';
    } else if (hoursUntilBooking > 24) {
      percentage = 50;
      tier = '24to48h';
    } else if (hoursUntilBooking > 0) {
      percentage = 30;
      tier = 'lessThan24h';
    } else {
      percentage = 0;
      tier = 'past';
    }

    return {
      percentage,
      refundAmount: (amount * percentage) / 100,
      keepAmount: amount - (amount * percentage) / 100,
      hoursUntilBooking: Math.max(0, hoursUntilBooking),
      tier,
    };
  }, [booking, userRole]);

  // Refund mutation
  const refundMutation = useMutation({
    mutationFn: async (bookingId: string) => {
      const response = await apiClient.post('/payments/refund', { bookingId });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['booking', booking?.id] });
      onSuccess?.();
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || 'Erreur lors du remboursement');
    },
  });

  const handleConfirm = () => {
    if (!confirmed && userRole === 'artist') return;
    if (!booking?.id) return;
    refundMutation.mutate(booking.id);
  };

  const handleClose = () => {
    setConfirmed(false);
    setError(null);
    onClose();
  };

  if (!visible || !booking) return null;

  const studioName = (booking as any).studio?.name || 'Studio';
  const amount = Number((booking as any).amount) || 0;

  // Can't cancel past bookings
  if (refundInfo?.tier === 'past') {
    return (
      <Modal
        visible={visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={handleClose}
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <View style={styles.headerPlaceholder} />
            <Text style={styles.headerTitle}>Annulation impossible</Text>
            <Pressable style={styles.closeButton} onPress={handleClose}>
              <Xmark size={20} color={colors.dark} />
            </Pressable>
          </View>

          <View style={styles.pastContent}>
            <View style={styles.pastIconContainer}>
              <AlertTriangle size={40} color={colors.error} />
            </View>
            <Text style={styles.pastTitle}>Session déjà commencée</Text>
            <Text style={styles.pastMessage}>
              Cette réservation a déjà commencé ou est passée. L'annulation n'est plus disponible.
            </Text>
            <Button
              variant="secondary"
              size="lg"
              onPress={handleClose}
              style={{ marginTop: 24 }}
            >
              Fermer
            </Button>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerPlaceholder} />
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>
              {userRole === 'host' ? 'Annuler et rembourser' : 'Demander un remboursement'}
            </Text>
            <Text style={styles.headerSubtitle}>{studioName}</Text>
          </View>
          <Pressable style={styles.closeButton} onPress={handleClose}>
            <Xmark size={20} color={colors.dark} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Error Alert */}
          {error && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Host View */}
          {userRole === 'host' && refundInfo && (
            <View style={styles.hostSection}>
              {/* Info Box */}
              <View style={styles.hostInfoBox}>
                <View style={styles.hostInfoIconContainer}>
                  <CheckCircle size={24} color={colors.info} />
                </View>
                <View style={styles.hostInfoContent}>
                  <Text style={styles.hostInfoTitle}>Remboursement intégral à l'artiste</Text>
                  <Text style={styles.hostInfoText}>
                    L'artiste sera entièrement remboursé. Le montant sera crédité sous 5-10 jours ouvrés.
                  </Text>
                </View>
              </View>

              {/* Amount Card */}
              <View style={styles.amountCard}>
                <Text style={styles.amountLabel}>Montant à rembourser</Text>
                <Text style={styles.amountValue}>€{refundInfo.refundAmount.toFixed(2)}</Text>
              </View>

              {/* Note */}
              <Text style={styles.hostNote}>
                L'artiste sera notifié et remboursé intégralement sous 5-10 jours ouvrés.
              </Text>
            </View>
          )}

          {/* Artist View */}
          {userRole === 'artist' && refundInfo && (
            <View style={styles.artistSection}>
              {/* Policy breakdown */}
              <View style={styles.policySection}>
                <Text style={styles.policySectionTitle}>Politique d'annulation</Text>

                {/* More than 48h */}
                <View style={[
                  styles.policyTier,
                  refundInfo.tier === 'moreThan48h' && styles.policyTierActive,
                  refundInfo.tier === 'moreThan48h' && styles.policyTierSuccess,
                ]}>
                  <Text style={[
                    styles.policyTierText,
                    refundInfo.tier === 'moreThan48h' && styles.policyTierTextActive,
                    refundInfo.tier === 'moreThan48h' && styles.policyTierTextSuccess,
                  ]}>
                    Plus de 48h avant: 90% remboursé
                  </Text>
                  {refundInfo.tier === 'moreThan48h' && (
                    <CheckCircle size={22} color={colors.success} />
                  )}
                </View>

                {/* 24-48h */}
                <View style={[
                  styles.policyTier,
                  refundInfo.tier === '24to48h' && styles.policyTierActive,
                  refundInfo.tier === '24to48h' && styles.policyTierWarning,
                ]}>
                  <Text style={[
                    styles.policyTierText,
                    refundInfo.tier === '24to48h' && styles.policyTierTextActive,
                    refundInfo.tier === '24to48h' && styles.policyTierTextWarning,
                  ]}>
                    24-48h avant: 50% remboursé
                  </Text>
                  {refundInfo.tier === '24to48h' && (
                    <CheckCircle size={22} color={colors.warning} />
                  )}
                </View>

                {/* Less than 24h */}
                <View style={[
                  styles.policyTier,
                  refundInfo.tier === 'lessThan24h' && styles.policyTierActive,
                  refundInfo.tier === 'lessThan24h' && styles.policyTierDanger,
                ]}>
                  <Text style={[
                    styles.policyTierText,
                    refundInfo.tier === 'lessThan24h' && styles.policyTierTextActive,
                    refundInfo.tier === 'lessThan24h' && styles.policyTierTextDanger,
                  ]}>
                    Moins de 24h: 30% remboursé
                  </Text>
                  {refundInfo.tier === 'lessThan24h' && (
                    <AlertTriangle size={22} color={colors.error} />
                  )}
                </View>

                {/* No-show */}
                <View style={styles.policyTier}>
                  <Text style={styles.policyTierText}>
                    Absence le jour J : Aucun remboursement
                  </Text>
                </View>
              </View>

              {/* Summary Card */}
              <View style={styles.summaryCard}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Heures avant la session</Text>
                  <Text style={styles.summaryValue}>{refundInfo.hoursUntilBooking}h</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Montant original</Text>
                  <Text style={styles.summaryValue}>€{amount.toFixed(2)}</Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Vous recevrez</Text>
                  <Text style={styles.summaryValueHighlight}>€{refundInfo.refundAmount.toFixed(2)}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabelSmall}>Taux de remboursement</Text>
                  <Text style={styles.summaryValueSmall}>{refundInfo.percentage}%</Text>
                </View>
              </View>

              {/* Confirmation Toggle */}
              <Pressable
                style={styles.confirmationRow}
                onPress={() => setConfirmed(!confirmed)}
              >
                <Switch
                  value={confirmed}
                  onValueChange={setConfirmed}
                  trackColor={{ false: colors.border, true: `${colors.accent}40` }}
                  thumbColor={confirmed ? colors.accent : colors.muted}
                  ios_backgroundColor={colors.border}
                />
                <Text style={styles.confirmationText}>
                  Je comprends la politique d'annulation et je souhaite procéder au remboursement
                </Text>
              </Pressable>
            </View>
          )}
        </ScrollView>

        {/* Footer Actions */}
        <View style={styles.footer}>
          <Button
            variant="ghost"
            size="lg"
            onPress={handleClose}
            disabled={refundMutation.isPending}
            style={styles.cancelButton}
          >
            Annuler
          </Button>
          <Button
            variant="danger"
            size="lg"
            onPress={handleConfirm}
            disabled={refundMutation.isPending || (userRole === 'artist' && !confirmed)}
            loading={refundMutation.isPending}
            style={styles.confirmButton}
          >
            {refundMutation.isPending ? 'Traitement...' : 'Confirmer le remboursement'}
          </Button>
        </View>
      </View>
    </Modal>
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
  headerPlaceholder: {
    width: 40,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 18,
    color: colors.dark,
  },
  headerSubtitle: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 13,
    color: colors.muted,
    marginTop: 2,
  },
  closeButton: {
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
    padding: 20,
  },
  // Error
  errorContainer: {
    backgroundColor: `${colors.error}10`,
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
  },
  errorText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: colors.error,
    textAlign: 'center',
  },
  // Host Section
  hostSection: {
    gap: 20,
  },
  hostInfoBox: {
    flexDirection: 'row',
    backgroundColor: `${colors.info}10`,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    alignItems: 'flex-start',
  },
  hostInfoIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: `${colors.info}15`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hostInfoContent: {
    flex: 1,
  },
  hostInfoTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: colors.info,
    marginBottom: 4,
  },
  hostInfoText: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 13,
    color: colors.info,
    lineHeight: 18,
  },
  amountCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  amountLabel: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 13,
    color: colors.muted,
    marginBottom: 4,
  },
  amountValue: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 32,
    color: colors.dark,
  },
  hostNote: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
  },
  // Artist Section
  artistSection: {
    gap: 20,
  },
  policySection: {
    gap: 8,
  },
  policySectionTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 10,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  policyTier: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  policyTierActive: {
    borderWidth: 2,
  },
  policyTierSuccess: {
    backgroundColor: `${colors.success}10`,
    borderColor: colors.success,
  },
  policyTierWarning: {
    backgroundColor: `${colors.warning}10`,
    borderColor: colors.warning,
  },
  policyTierDanger: {
    backgroundColor: `${colors.error}10`,
    borderColor: colors.error,
  },
  policyTierText: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 14,
    color: colors.muted,
  },
  policyTierTextActive: {
    fontFamily: 'Satoshi-Medium',
  },
  policyTierTextSuccess: {
    color: colors.success,
  },
  policyTierTextWarning: {
    color: colors.warning,
  },
  policyTierTextDanger: {
    color: colors.error,
  },
  // Summary Card
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 14,
    color: colors.muted,
  },
  summaryLabelSmall: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 12,
    color: colors.muted,
  },
  summaryValue: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.dark,
  },
  summaryValueSmall: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 12,
    color: colors.dark,
  },
  summaryValueHighlight: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 20,
    color: colors.success,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  // Confirmation
  confirmationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  confirmationText: {
    flex: 1,
    fontFamily: 'Satoshi-Regular',
    fontSize: 13,
    color: colors.muted,
    lineHeight: 18,
  },
  // Footer
  footer: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  cancelButton: {
    flex: 1,
  },
  confirmButton: {
    flex: 2,
  },
  // Past booking state
  pastContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  pastIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${colors.error}10`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  pastTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 20,
    color: colors.dark,
    textAlign: 'center',
    marginBottom: 8,
  },
  pastMessage: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
});