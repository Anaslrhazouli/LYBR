/**
 * ReviewModal - Modal for submitting a review after a booking
 *
 * Cloned from web version with React Native adaptations:
 * - 5-star rating system with tap (no hover on mobile)
 * - Comment textarea with character counter
 * - Submit & Cancel buttons
 * - Success animation
 */

import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  ScrollView,
  Animated,
  Easing,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../services/api/client';
import { colors } from '../theme';
import { Button } from './ui/Button';
import { Xmark, Star, StarOutline, Check } from './icons';
import type { Booking } from '../types';

// Rating descriptions
const RATING_LABELS: Record<number, string> = {
  0: 'Appuyez pour noter',
  1: 'Mauvais',
  2: 'Passable',
  3: 'Bien',
  4: 'Très bien',
  5: 'Excellent',
};

interface ReviewModalProps {
  visible: boolean;
  booking: Booking | null;
  onClose: () => void;
  onSuccess?: () => void;
}

// Success Animation Component
function SuccessAnimation({ rating, studioName }: { rating: number; studioName: string }) {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const checkAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.back(1.5)),
        useNativeDriver: true,
      }),
      Animated.timing(checkAnim, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <View style={styles.successContainer}>
      {/* Animated Circle & Check */}
      <Animated.View
        style={[
          styles.successCircle,
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        <Animated.View style={{ opacity: checkAnim }}>
          <Check size={40} color={colors.success} />
        </Animated.View>
      </Animated.View>

      {/* Success Text */}
      <Animated.View style={{ opacity: fadeAnim, alignItems: 'center' }}>
        <Text style={styles.successTitle}>Merci pour votre avis !</Text>
        <Text style={styles.successSubtitle}>
          Votre avis sur <Text style={{ fontFamily: 'Satoshi-Bold' }}>{studioName}</Text> a été publié
        </Text>

        {/* Rating Display */}
        <View style={styles.successStars}>
          {[1, 2, 3, 4, 5].map((star) => (
            star <= rating ? (
              <Star key={star} size={24} color={colors.warning} />
            ) : (
              <StarOutline key={star} size={24} color={`${colors.dark}20`} />
            )
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

export default function ReviewModal({ visible, booking, onClose, onSuccess }: ReviewModalProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const queryClient = useQueryClient();

  // Reset form when modal opens
  useEffect(() => {
    if (visible) {
      setRating(0);
      setComment('');
      setError(null);
      setShowSuccess(false);
    }
  }, [visible]);

  // Submit review mutation
  const submitReview = useMutation({
    mutationFn: async (data: { bookingId: string; rating: number; comment?: string }) => {
      const response = await apiClient.post('/reviews', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['booking', booking?.id] });
      if (booking?.studioId) {
        queryClient.invalidateQueries({ queryKey: ['studio', booking.studioId] });
      }

      // Show success animation
      setShowSuccess(true);

      // Close after animation
      setTimeout(() => {
        setShowSuccess(false);
        onSuccess?.();
      }, 3000);
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || 'Erreur lors de l\'envoi de l\'avis');
    },
  });

  const handleSubmit = () => {
    if (rating < 1 || rating > 5) {
      setError('Veuillez sélectionner une note');
      return;
    }

    if (!booking?.id) {
      setError('Réservation invalide');
      return;
    }

    submitReview.mutate({
      bookingId: booking.id,
      rating,
      comment: comment.trim() || undefined,
    });
  };

  const handleClose = () => {
    if (showSuccess) return; // Don't close during success animation
    onClose();
  };

  if (!booking) return null;

  const studioName = (booking as any).studio?.name || 'Studio';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        {/* Header */}
        {!showSuccess && (
          <View style={styles.header}>
            <View style={styles.headerPlaceholder} />
            <Text style={styles.headerTitle}>Laisser un avis</Text>
            <Pressable style={styles.closeButton} onPress={handleClose}>
              <Xmark size={20} color={colors.dark} />
            </Pressable>
          </View>
        )}

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {showSuccess ? (
            <SuccessAnimation rating={rating} studioName={studioName} />
          ) : (
            <>
              {/* Intro */}
              <View style={styles.introSection}>
                <Text style={styles.introLabel}>Partagez votre expérience</Text>
                <Text style={styles.introTitle}>
                  Comment était votre session à{'\n'}
                  <Text style={styles.studioNameText}>{studioName}</Text> ?
                </Text>
                <Text style={styles.introSubtitle}>
                  Votre avis aide les autres artistes à trouver le studio parfait
                </Text>
              </View>

              {/* Error Alert */}
              {error && (
                <View style={styles.errorContainer}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              {/* Rating Stars */}
              <View style={styles.ratingSection}>
                <Text style={styles.ratingLabel}>Note</Text>
                <View style={styles.starsContainer}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Pressable
                      key={star}
                      onPress={() => setRating(star)}
                      style={({ pressed }) => [
                        styles.starButton,
                        pressed && styles.starButtonPressed,
                      ]}
                    >
                      {star <= rating ? (
                        <Star size={40} color={colors.warning} />
                      ) : (
                        <StarOutline size={40} color={`${colors.dark}20`} />
                      )}
                    </Pressable>
                  ))}
                </View>
                <Text style={styles.ratingDescription}>
                  {RATING_LABELS[rating]}
                </Text>
              </View>

              {/* Comment */}
              <View style={styles.commentSection}>
                <View style={styles.commentLabelRow}>
                  <Text style={styles.commentLabel}>Votre avis</Text>
                  <Text style={styles.commentOptional}>(optionnel)</Text>
                </View>
                <TextInput
                  style={styles.commentInput}
                  value={comment}
                  onChangeText={setComment}
                  placeholder="Partagez votre expérience avec ce studio..."
                  placeholderTextColor={colors.muted}
                  multiline
                  numberOfLines={4}
                  maxLength={1000}
                  textAlignVertical="top"
                />
                <Text style={styles.commentCounter}>{comment.length}/1000</Text>
              </View>
            </>
          )}
        </ScrollView>

        {/* Footer Actions */}
        {!showSuccess && (
          <View style={styles.footer}>
            <Button
              variant="ghost"
              size="lg"
              onPress={handleClose}
              style={styles.cancelButton}
            >
              Annuler
            </Button>
            <Button
              variant="accent"
              size="lg"
              onPress={handleSubmit}
              disabled={rating === 0 || submitReview.isPending}
              loading={submitReview.isPending}
              style={styles.submitButton}
            >
              {submitReview.isPending ? 'Envoi...' : 'Envoyer l\'avis'}
            </Button>
          </View>
        )}
      </KeyboardAvoidingView>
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
  headerTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 18,
    color: colors.dark,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${colors.dark}08`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
  },
  // Intro
  introSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  introLabel: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 10,
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  introTitle: {
    fontFamily: 'KaushanScript-Regular',
    fontSize: 24,
    color: colors.dark,
    textAlign: 'center',
    lineHeight: 34,
  },
  studioNameText: {
    color: colors.primary,
  },
  introSubtitle: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 8,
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
  // Rating
  ratingSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  ratingLabel: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 10,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 16,
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  starButton: {
    padding: 4,
  },
  starButtonPressed: {
    transform: [{ scale: 1.1 }],
  },
  ratingDescription: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.muted,
    marginTop: 12,
  },
  // Comment
  commentSection: {
    marginBottom: 24,
  },
  commentLabelRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  commentLabel: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 10,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  commentOptional: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 10,
    color: colors.muted,
    marginLeft: 6,
  },
  commentInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
    fontFamily: 'Satoshi-Regular',
    fontSize: 15,
    color: colors.dark,
    minHeight: 120,
  },
  commentCounter: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 11,
    color: colors.muted,
    textAlign: 'right',
    marginTop: 6,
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
  submitButton: {
    flex: 2,
  },
  // Success
  successContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  successCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: `${colors.success}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
    borderWidth: 3,
    borderColor: colors.success,
  },
  successTitle: {
    fontFamily: 'KaushanScript-Regular',
    fontSize: 28,
    color: colors.dark,
    marginBottom: 8,
  },
  successSubtitle: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 15,
    color: colors.muted,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  successStars: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 24,
  },
});