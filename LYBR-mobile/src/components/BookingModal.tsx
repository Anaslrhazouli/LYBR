/**
 * BookingModal - Full booking + payment flow for mobile
 * 
 * Step 1: Select time (start/end hours)
 * Step 2: Open Stripe Checkout in browser
 * Step 3: Success animation (after return from payment)
 * 
 * Uses Stripe Checkout via expo-web-browser for Expo Go compatibility
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  Animated,
  Easing,
  StyleSheet,
  Dimensions,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import * as AuthSession from 'expo-auth-session';
import { format, addMinutes, differenceInMinutes } from 'date-fns';
import { fr } from 'date-fns/locale';
import { apiClient } from '../services/api/client';
import { colors } from '../theme';
import { Button } from './ui/Button';
import {
  Xmark,
  CalendarDays,
  ChevronDown,
  Clock,
  ArrowRight,
  CreditCard,
  ArrowLeft,
  Lock,
  Check,
  AlertTriangle,
} from './icons';
import type { Slot, Studio } from '../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Step type
type BookingStep = 'select' | 'confirm' | 'processing' | 'payment' | 'success';

interface BookingModalProps {
  visible: boolean;
  slot: Slot | null;
  studio: Studio | null;
  availableSlots?: Slot[];
  onClose: () => void;
  onSlotChange?: (slot: Slot) => void;
  onSuccess?: (bookingId: string) => void;
}

// Time Picker Component
function TimePicker({
  label,
  options,
  selectedIndex,
  onSelect,
}: {
  label: string;
  options: Date[];
  selectedIndex: number;
  onSelect: (index: number) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);

  const formatTime = (date: Date) => format(date, 'HH:mm', { locale: fr });

  return (
    <View style={styles.timePickerContainer}>
      <Text style={styles.timePickerLabel}>{label}</Text>
      <Pressable
        style={styles.timePickerButton}
        onPress={() => setIsOpen(!isOpen)}
      >
        <Text style={styles.timePickerValue}>
          {options[selectedIndex] ? formatTime(options[selectedIndex]) : '--:--'}
        </Text>
        <ChevronDown size={16} color={colors.muted} />
      </Pressable>

      {isOpen && (
        <View style={styles.timePickerDropdown}>
          <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled>
            {options.map((time, idx) => (
              <Pressable
                key={idx}
                style={[
                  styles.timePickerOption,
                  idx === selectedIndex && styles.timePickerOptionSelected,
                ]}
                onPress={() => {
                  onSelect(idx);
                  setIsOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.timePickerOptionText,
                    idx === selectedIndex && styles.timePickerOptionTextSelected,
                  ]}
                >
                  {formatTime(time)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

// Success Animation Component
function SuccessAnimation({ studioName, slotStart, slotEnd }: { studioName: string; slotStart: Date; slotEnd: Date }) {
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

      {/* Text */}
      <Animated.View style={{ opacity: fadeAnim, alignItems: 'center' }}>
        <Text style={styles.successTitle}>Réservation confirmée !</Text>
        <Text style={styles.successSubtitle}>
          Votre session à <Text style={{ fontFamily: 'Satoshi-Bold' }}>{studioName}</Text> est confirmée
        </Text>

        {/* Booking Details */}
        <View style={styles.successDetails}>
          <View style={styles.successDetailItem}>
            <CalendarDays size={18} color={colors.accent} />
            <Text style={styles.successDetailText}>
              {format(slotStart, 'EEEE d MMMM', { locale: fr })}
            </Text>
          </View>
          <View style={styles.successDetailDivider} />
          <View style={styles.successDetailItem}>
            <Clock size={18} color={colors.accent} />
            <Text style={styles.successDetailText}>
              {format(slotStart, 'HH:mm')} – {format(slotEnd, 'HH:mm')}
            </Text>
          </View>
        </View>

        <Text style={styles.successEmailNote}>
          📧 Un email de confirmation vous a été envoyé
        </Text>
      </Animated.View>
    </View>
  );
}

// Main Modal Component
export function BookingModal({ visible, slot, studio, availableSlots = [], onClose, onSlotChange, onSuccess }: BookingModalProps) {
  const router = useRouter();
  
  const [step, setStep] = useState<BookingStep>('select');
  const [startIndex, setStartIndex] = useState(0);
  const [endIndex, setEndIndex] = useState(2);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [bookingId, setBookingId] = useState<string | null>(null);
  
  // Selected slot from available slots (for slot switching)
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  
  // Checkout session data
  const [checkoutData, setCheckoutData] = useState<{
    sessionId: string;
    checkoutUrl: string;
    amount: number;
    studioId: string;
    slotId: string;
    requestedStart: string;
    requestedEnd: string;
  } | null>(null);

  // Get the active slot (either from prop or from selection)
  const activeSlot = useMemo(() => {
    if (selectedSlotId && availableSlots.length > 0) {
      const found = availableSlots.find(s => s.id === selectedSlotId);
      if (found) return found;
    }
    return slot;
  }, [slot, selectedSlotId, availableSlots]);

  // Parse slot boundaries
  const slotStart = useMemo(
    () => (activeSlot?.start ? new Date(activeSlot.start) : null),
    [activeSlot?.start]
  );
  const slotEnd = useMemo(
    () => (activeSlot?.end ? new Date(activeSlot.end) : null),
    [activeSlot?.end]
  );

  // Generate 30-min interval timestamps
  const timeSlots = useMemo(() => {
    if (!slotStart || !slotEnd) return [];
    const slots: Date[] = [];
    let current = new Date(slotStart);
    while (current <= slotEnd) {
      slots.push(new Date(current));
      current = addMinutes(current, 30);
    }
    return slots;
  }, [slotStart, slotEnd]);

  // Reset when slot changes or modal opens
  useEffect(() => {
    if (visible) {
      setStartIndex(0);
      setEndIndex(Math.min(2, timeSlots.length - 1));
      setStep('select');
      setCheckoutData(null);
      setPaymentError(null);
      setBookingId(null);
      // Set initial selected slot
      if (slot && !selectedSlotId) {
        setSelectedSlotId(slot.id);
      } else if (availableSlots.length > 0 && !selectedSlotId) {
        setSelectedSlotId(availableSlots[0].id);
      }
    }
  }, [visible, slot?.id, timeSlots.length]);

  // Reset time indices when switching slots
  useEffect(() => {
    setStartIndex(0);
    setEndIndex(Math.min(2, timeSlots.length - 1));
  }, [selectedSlotId, timeSlots.length]);

  // Handle slot change
  const handleSlotChange = (newSlot: Slot) => {
    setSelectedSlotId(newSlot.id);
    onSlotChange?.(newSlot);
  };

  // Ensure endIndex is always after startIndex (min 1 hour = 2 slots)
  useEffect(() => {
    if (endIndex <= startIndex + 1) {
      setEndIndex(Math.min(startIndex + 2, timeSlots.length - 1));
    }
  }, [startIndex, endIndex, timeSlots.length]);

  // Calculate booking details
  const booking = useMemo(() => {
    if (!slotStart || !slotEnd || timeSlots.length < 2) return null;

    const start = timeSlots[startIndex] || slotStart;
    const end = timeSlots[endIndex] || slotEnd;

    const mins = differenceInMinutes(end, start);
    if (mins < 60) return null;

    const hours = mins / 60;
    const price = hours * Number(studio?.priceHour || 0);

    return { start, end, hours, price };
  }, [startIndex, endIndex, timeSlots, slotStart, slotEnd, studio?.priceHour]);

  // Fetch user's existing bookings to check for overlaps
  const { data: userBookings } = useQuery({
    queryKey: ['bookings', 'overlap-check'],
    queryFn: async () => {
      const res = await apiClient.get('/bookings');
      return res.data?.bookings || res.data || [];
    },
    enabled: visible,
    staleTime: 1000 * 30,
  });

  // Check if the selected time overlaps with an existing booking
  const overlapWarning = useMemo(() => {
    if (!booking || !userBookings || !Array.isArray(userBookings)) return false;
    const selStart = booking.start.getTime();
    const selEnd = booking.end.getTime();
    return userBookings.some((b: any) => {
      if (b.status === 'cancelled') return false;
      const bStart = new Date(b.slotStart).getTime();
      const bEnd = new Date(b.slotEnd).getTime();
      return selStart < bEnd && selEnd > bStart;
    });
  }, [booking, userBookings]);

  // Create checkout session mutation
  const createCheckoutMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiClient.post('/payments/create-checkout', data);
      return response.data;
    },
  });

  // Confirm checkout session mutation
  const confirmCheckoutMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await apiClient.post('/payments/confirm-checkout', { sessionId });
      return response.data;
    },
  });

  // Handle proceed to payment - creates checkout session and opens Stripe
  const handleProceedToPayment = async () => {
    if (!booking || !studio || !activeSlot) return;

    setStep('processing');
    setPaymentError(null);

    try {
      // Create the app scheme URL for deep linking - use AuthSession redirect
      const redirectUrl = Linking.createURL('payment-success');
      
      const checkoutPayload = {
        studioId: studio.id,
        slotId: activeSlot.id,
        requestedStart: booking.start.toISOString(),
        requestedEnd: booking.end.toISOString(),
        successUrl: redirectUrl,
        cancelUrl: redirectUrl,
      };

      const checkoutSession = await createCheckoutMutation.mutateAsync(checkoutPayload);

      // Store session data for confirmation after payment
      setCheckoutData({
        sessionId: checkoutSession.sessionId,
        checkoutUrl: checkoutSession.checkoutUrl,
        amount: checkoutSession.amount,
        studioId: studio.id,
        slotId: activeSlot.id,
        requestedStart: booking.start.toISOString(),
        requestedEnd: booking.end.toISOString(),
      });

      setStep('confirm');
    } catch (error: any) {
      console.error('Failed to create checkout session:', error);
      setPaymentError(error?.response?.data?.message || 'Erreur lors de la création de la session de paiement');
      setStep('select');
    }
  };

  // Open Stripe Checkout in browser using AuthSession for proper redirect handling
  const handleOpenPayment = async () => {
    if (!checkoutData?.checkoutUrl || !checkoutData?.sessionId) return;

    setStep('payment');

    try {
      // Get the redirect URI for Expo - this works for both standalone and Expo Go
      const redirectUri = AuthSession.makeRedirectUri({
        native: 'lybr://payment-success',
      });
      
      console.log('Redirect URI:', redirectUri);
      console.log('Opening Stripe Checkout:', checkoutData.checkoutUrl);

      // Use openAuthSessionAsync to properly handle the redirect back to the app
      const result = await WebBrowser.openAuthSessionAsync(
        checkoutData.checkoutUrl,
        redirectUri
      );

      console.log('WebBrowser result:', JSON.stringify(result, null, 2));

      // Handle the result
      if (result.type === 'success' && result.url) {
        // Parse the URL to check for session_id
        console.log('Return URL:', result.url);
        await handleConfirmPayment();
      } else if (result.type === 'cancel' || result.type === 'dismiss') {
        // User dismissed the browser - still try to confirm in case they completed payment
        console.log('Browser dismissed, attempting to confirm payment...');
        await handleConfirmPayment();
      } else {
        // Unknown result, try to confirm anyway
        console.log('Unknown browser result, attempting to confirm payment...');
        await handleConfirmPayment();
      }
    } catch (error: any) {
      console.error('Browser error:', error);
      setPaymentError('Erreur lors de l\'ouverture du paiement');
      setStep('confirm');
    }
  };

  // Confirm payment after browser closes
  const handleConfirmPayment = async () => {
    if (!checkoutData?.sessionId) return;

    setStep('processing');
    setPaymentError(null);

    try {
      const response = await confirmCheckoutMutation.mutateAsync(checkoutData.sessionId);

      setBookingId(response.bookingId);
      setStep('success');
      
      // Auto-navigate to bookings after delay
      setTimeout(() => {
        onSuccess?.(response.bookingId);
        onClose();
        router.push('/(tabs)/bookings');
      }, 4000);
    } catch (error: any) {
      console.error('Payment confirmation failed:', error);
      const errorMessage = error?.response?.data?.message || error.message || 'Erreur lors de la confirmation du paiement';
      
      // Check if it's a "payment not completed" error
      if (errorMessage.includes('not completed') || errorMessage.includes('not paid')) {
        setPaymentError('Le paiement n\'a pas été finalisé. Veuillez réessayer.');
      } else {
        setPaymentError(errorMessage);
      }
      setStep('confirm');
    }
  };

  // Handle back
  const handleBack = () => {
    if (step === 'confirm') {
      setCheckoutData(null);
      setPaymentError(null);
      setStep('select');
    }
  };

  // Format helpers
  const formatDuration = (hours: number) => {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(price);
  };

  const formatPriceCents = (cents: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(cents / 100);
  };

  if (!activeSlot || !studio || !slotStart || !slotEnd) return null;

  const pricePerHour = Number(studio.priceHour || 0);
  const isLoading = createCheckoutMutation.isPending || confirmCheckoutMutation.isPending || step === 'processing';
  const error = createCheckoutMutation.error;

  // Valid start times (all except last 2 slots to ensure min 1h booking)
  const startOptions = timeSlots.slice(0, -2);
  // Valid end times (at least 1 hour after selected start)
  const endOptions = timeSlots.slice(startIndex + 2);

  // Format slot for display
  const formatSlotInfo = (s: Slot) => {
    const start = new Date(s.start);
    const end = new Date(s.end);
    const dateStr = format(start, 'EEE d MMM', { locale: fr });
    const timeStr = `${format(start, 'HH:mm')} - ${format(end, 'HH:mm')}`;
    return { dateStr, timeStr };
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        {step !== 'success' && (
          <View style={styles.header}>
            {step === 'confirm' ? (
              <Pressable style={styles.headerButton} onPress={handleBack}>
                <ArrowLeft size={20} color={colors.dark} />
              </Pressable>
            ) : (
              <View style={styles.headerButton} />
            )}
            
            <View style={styles.headerCenter}>
              <View style={styles.stepBadge}>
                {step === 'select' && <Clock size={12} color={colors.primary} />}
                {(step === 'confirm' || step === 'processing' || step === 'payment') && <CreditCard size={12} color={colors.primary} />}
                <Text style={styles.stepBadgeText}>
                  {step === 'select' ? 'Réservation' : 'Paiement'}
                </Text>
              </View>
              <Text style={styles.studioName} numberOfLines={1}>{studio.name}</Text>
            </View>

            <Pressable style={styles.headerButton} onPress={onClose} disabled={isLoading}>
              <Xmark size={20} color={colors.dark} />
            </Pressable>
          </View>
        )}

        {/* Step Indicator */}
        {step !== 'success' && (
          <View style={styles.stepIndicator}>
            {/* Step 1 */}
            <View style={styles.stepItem}>
              <View style={[styles.stepCircle, styles.stepCircleActive]}>
                <Text style={styles.stepNumber}>1</Text>
              </View>
              <Text style={[styles.stepLabel, step === 'select' && styles.stepLabelActive]}>
                Horaire
              </Text>
            </View>

            {/* Connector */}
            <View style={[styles.stepConnector, step !== 'select' && styles.stepConnectorActive]} />

            {/* Step 2 */}
            <View style={styles.stepItem}>
              <View style={[styles.stepCircle, step !== 'select' && styles.stepCircleActive]}>
                <Text style={[styles.stepNumber, step === 'select' && styles.stepNumberInactive]}>2</Text>
              </View>
              <Text style={[styles.stepLabel, step !== 'select' && styles.stepLabelActive]}>
                Paiement
              </Text>
            </View>
          </View>
        )}

        {/* Slot Info Banner */}
        {step !== 'success' && (
          <View style={styles.slotBanner}>
            <CalendarDays size={14} color={colors.muted} />
            <Text style={styles.slotBannerText}>
              {format(slotStart, 'EEE d MMM', { locale: fr })}
            </Text>
            <View style={styles.slotBannerDot} />
            <Text style={styles.slotBannerText}>
              {format(slotStart, 'HH:mm')} – {format(slotEnd, 'HH:mm')}
            </Text>
          </View>
        )}

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* STEP 1: Time Selection */}
          {step === 'select' && (
            <>
              {/* Slot Selector (if multiple slots available) */}
              {availableSlots.length > 1 && (
                <View style={styles.slotSelectorContainer}>
                  <Text style={styles.slotSelectorTitle}>Choisir un créneau</Text>
                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.slotSelectorScroll}
                  >
                    {availableSlots.map((s) => {
                      const info = formatSlotInfo(s);
                      const isSelected = s.id === activeSlot.id;
                      return (
                        <Pressable
                          key={s.id}
                          style={[
                            styles.slotSelectorCard,
                            isSelected && styles.slotSelectorCardSelected,
                          ]}
                          onPress={() => handleSlotChange(s)}
                        >
                          <Text style={[
                            styles.slotSelectorDate,
                            isSelected && styles.slotSelectorDateSelected,
                          ]}>
                            {info.dateStr}
                          </Text>
                          <Text style={[
                            styles.slotSelectorTime,
                            isSelected && styles.slotSelectorTimeSelected,
                          ]}>
                            {info.timeStr}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {/* Time Pickers */}
              <View style={styles.timePickers}>
                <TimePicker
                  label="Début"
                  options={startOptions}
                  selectedIndex={startIndex}
                  onSelect={setStartIndex}
                />
                <TimePicker
                  label="Fin"
                  options={endOptions}
                  selectedIndex={endIndex - startIndex - 2}
                  onSelect={(idx) => setEndIndex(startIndex + 2 + idx)}
                />
              </View>

              {/* Duration Badge */}
              {booking && (
                <View style={styles.durationBadgeContainer}>
                  <View style={styles.durationBadge}>
                    <Clock size={16} color={colors.primary} />
                    <Text style={styles.durationBadgeText}>
                      {formatDuration(booking.hours)}
                    </Text>
                  </View>
                </View>
              )}

              {/* Overlap Warning */}
              {overlapWarning && (
                <View style={styles.overlapWarning}>
                  <AlertTriangle size={16} color={colors.warning} />
                  <Text style={styles.overlapWarningText}>
                    Attention : vous avez déjà une réservation à ce créneau.
                  </Text>
                </View>
              )}

              {/* Price Summary */}
              {booking && (
                <View style={styles.priceSummary}>
                  <View style={styles.priceSummaryRow}>
                    <View style={styles.priceSummaryLeft}>
                      <View style={styles.priceSummaryIcon}>
                        <Clock size={16} color={colors.primary} />
                      </View>
                      <View>
                        <Text style={styles.priceSummaryLabel}>Session</Text>
                        <Text style={styles.priceSummaryValue}>
                          {format(booking.start, 'HH:mm')} → {format(booking.end, 'HH:mm')}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.priceSummaryCalc}>
                      {booking.hours}h × {formatPrice(pricePerHour)}
                    </Text>
                  </View>

                  <View style={styles.priceSummaryDivider} />

                  <View style={styles.priceSummaryTotal}>
                    <Text style={styles.priceSummaryTotalLabel}>Total</Text>
                    <Text style={styles.priceSummaryTotalValue}>
                      {formatPrice(booking.price)}
                    </Text>
                  </View>
                </View>
              )}

              {/* Error */}
              {(error || paymentError) && (
                <View style={styles.errorContainer}>
                  <Text style={styles.errorText}>
                    {paymentError || (error as any)?.response?.data?.message || 'Une erreur est survenue'}
                  </Text>
                </View>
              )}
            </>
          )}

          {/* STEP 2: Payment Confirmation */}
          {(step === 'confirm' || step === 'processing' || step === 'payment') && checkoutData && (
            <>
              {/* Amount Display */}
              <View style={styles.amountDisplay}>
                <Text style={styles.amountLabel}>Montant total</Text>
                <Text style={styles.amountValue}>{formatPriceCents(checkoutData.amount)}</Text>
              </View>

              {/* Booking Summary */}
              <View style={styles.bookingSummary}>
                <Text style={styles.bookingSummaryTitle}>Récapitulatif</Text>
                
                <View style={styles.bookingSummaryItem}>
                  <Text style={styles.bookingSummaryLabel}>Studio</Text>
                  <Text style={styles.bookingSummaryValue}>{studio.name}</Text>
                </View>
                
                <View style={styles.bookingSummaryItem}>
                  <Text style={styles.bookingSummaryLabel}>Date</Text>
                  <Text style={styles.bookingSummaryValue}>
                    {booking && format(booking.start, 'EEEE d MMMM yyyy', { locale: fr })}
                  </Text>
                </View>
                
                <View style={styles.bookingSummaryItem}>
                  <Text style={styles.bookingSummaryLabel}>Horaire</Text>
                  <Text style={styles.bookingSummaryValue}>
                    {booking && `${format(booking.start, 'HH:mm')} - ${format(booking.end, 'HH:mm')}`}
                  </Text>
                </View>
                
                <View style={styles.bookingSummaryItem}>
                  <Text style={styles.bookingSummaryLabel}>Durée</Text>
                  <Text style={styles.bookingSummaryValue}>
                    {booking && formatDuration(booking.hours)}
                  </Text>
                </View>
              </View>

              {/* Payment Info */}
              <View style={styles.paymentInfo}>
                <Lock size={16} color={colors.success} />
                <Text style={styles.paymentInfoText}>
                  Paiement sécurisé via Stripe
                </Text>
              </View>

              {/* Instructions */}
              {step === 'confirm' && (
                <View style={styles.instructionsContainer}>
                  <Text style={styles.instructionsText}>
                    Vous allez être redirigé vers la page de paiement sécurisée Stripe. 
                    Une fois le paiement effectué, revenez sur l'application.
                  </Text>
                </View>
              )}

              {/* Processing indicator */}
              {(step === 'processing' || step === 'payment') && (
                <View style={styles.processingContainer}>
                  <ActivityIndicator size="large" color={colors.primary} />
                  <Text style={styles.processingText}>
                    {step === 'payment' ? 'En attente du paiement...' : 'Traitement en cours...'}
                  </Text>
                </View>
              )}

              {/* Error */}
              {paymentError && (
                <View style={styles.errorContainer}>
                  <Text style={styles.errorText}>{paymentError}</Text>
                </View>
              )}
            </>
          )}

          {/* STEP 3: Success */}
          {step === 'success' && booking && (
            <SuccessAnimation
              studioName={studio.name}
              slotStart={booking.start}
              slotEnd={booking.end}
            />
          )}
        </ScrollView>

        {/* Bottom Actions */}
        {step !== 'success' && (
          <View style={styles.footer}>
            {step === 'select' && (
              <>
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onPress={handleProceedToPayment}
                  disabled={!booking || isLoading}
                  loading={isLoading}
                  leftIcon={<CreditCard size={18} color="#fff" />}
                  rightIcon={<ArrowRight size={18} color="#fff" />}
                >
                  Continuer vers le paiement
                </Button>
                <Pressable style={styles.cancelButton} onPress={onClose}>
                  <Text style={styles.cancelButtonText}>Annuler</Text>
                </Pressable>
              </>
            )}

            {step === 'confirm' && (
              <View style={styles.paymentActions}>
                <Button
                  variant="secondary"
                  size="lg"
                  onPress={handleBack}
                  disabled={isLoading}
                  leftIcon={<ArrowLeft size={16} color={colors.dark} />}
                  style={{ flex: 1 }}
                >
                  Retour
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  onPress={handleOpenPayment}
                  disabled={isLoading}
                  loading={isLoading}
                  leftIcon={<Lock size={16} color="#fff" />}
                  style={{ flex: 2 }}
                >
                  Payer {formatPriceCents(checkoutData?.amount || 0)}
                </Button>
              </View>
            )}

            {(step === 'processing' || step === 'payment') && (
              <View style={styles.processingFooter}>
                <Text style={styles.processingFooterText}>
                  Ne fermez pas l'application
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Success Footer */}
        {step === 'success' && (
          <View style={styles.footer}>
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onPress={() => {
                onClose();
                router.push('/(tabs)/bookings');
              }}
            >
              Voir mes réservations
            </Button>
          </View>
        )}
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
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${colors.dark}08`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 16,
  },
  stepBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: `${colors.primary}10`,
    borderRadius: 12,
    marginBottom: 4,
  },
  stepBadgeText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 10,
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  studioName: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 18,
    color: colors.dark,
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    backgroundColor: colors.surface,
  },
  stepItem: {
    alignItems: 'center',
    gap: 6,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: `${colors.dark}10`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepCircleActive: {
    backgroundColor: colors.primary,
  },
  stepNumber: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: '#fff',
  },
  stepNumberInactive: {
    color: colors.muted,
  },
  stepLabel: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 12,
    color: colors.muted,
  },
  stepLabelActive: {
    color: colors.dark,
  },
  stepConnector: {
    width: 48,
    height: 2,
    backgroundColor: `${colors.dark}10`,
    marginHorizontal: 12,
    borderRadius: 1,
  },
  stepConnectorActive: {
    backgroundColor: colors.primary,
  },
  slotBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    backgroundColor: `${colors.dark}05`,
  },
  slotBannerText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: colors.muted,
  },
  slotBannerDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.muted,
  },
  // Slot Selector Styles
  slotSelectorContainer: {
    marginBottom: 20,
  },
  slotSelectorTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: colors.dark,
    marginBottom: 12,
  },
  slotSelectorScroll: {
    paddingRight: 20,
  },
  slotSelectorCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12,
    marginRight: 10,
    borderWidth: 2,
    borderColor: colors.border,
    minWidth: 110,
    position: 'relative' as const,
  },
  slotSelectorCardSelected: {
    borderColor: colors.accent,
    backgroundColor: `${colors.accent}08`,
  },
  slotSelectorDate: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 12,
    color: colors.muted,
    marginBottom: 4,
    textTransform: 'capitalize' as const,
  },
  slotSelectorDateSelected: {
    color: colors.dark,
  },
  slotSelectorTime: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 13,
    color: colors.dark,
  },
  slotSelectorTimeSelected: {
    color: colors.accent,
  },
  slotSelectorCheck: {
    position: 'absolute' as const,
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.accent,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  timePickers: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 20,
  },
  timePickerContainer: {
    flex: 1,
  },
  timePickerLabel: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 10,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  timePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  timePickerValue: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: colors.dark,
  },
  timePickerDropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderRadius: 12,
    marginTop: 4,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 1000,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timePickerOption: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  timePickerOptionSelected: {
    backgroundColor: `${colors.accent}10`,
  },
  timePickerOptionText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 15,
    color: colors.dark,
  },
  timePickerOptionTextSelected: {
    color: colors.accent,
    fontFamily: 'Satoshi-Bold',
  },
  durationBadgeContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: `${colors.primary}10`,
    borderRadius: 24,
  },
  durationBadgeText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 18,
    color: colors.primary,
  },
  priceSummary: {
    backgroundColor: `${colors.dark}05`,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  priceSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceSummaryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  priceSummaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: `${colors.primary}10`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  priceSummaryLabel: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 11,
    color: colors.muted,
    textTransform: 'uppercase',
  },
  priceSummaryValue: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.dark,
  },
  priceSummaryCalc: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 12,
    color: colors.muted,
  },
  priceSummaryDivider: {
    height: 1,
    backgroundColor: `${colors.dark}10`,
    marginVertical: 12,
  },
  priceSummaryTotal: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  priceSummaryTotalLabel: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 12,
    color: colors.muted,
  },
  priceSummaryTotalValue: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 28,
    color: colors.dark,
  },
  overlapWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${colors.warning}15`,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  overlapWarningText: {
    flex: 1,
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: colors.warning,
    marginLeft: 10,
    lineHeight: 18,
  },
  errorContainer: {
    backgroundColor: `${colors.error}10`,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: colors.error,
    textAlign: 'center',
  },
  amountDisplay: {
    alignItems: 'center',
    paddingVertical: 20,
    backgroundColor: `${colors.dark}05`,
    borderRadius: 16,
    marginBottom: 24,
  },
  amountLabel: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 10,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  amountValue: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 36,
    color: colors.dark,
  },
  bookingSummary: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bookingSummaryTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: colors.dark,
    marginBottom: 12,
  },
  bookingSummaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  bookingSummaryLabel: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 14,
    color: colors.muted,
  },
  bookingSummaryValue: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.dark,
    textAlign: 'right',
    flex: 1,
    marginLeft: 16,
  },
  paymentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    backgroundColor: `${colors.success}10`,
    borderRadius: 12,
    marginBottom: 12,
  },
  paymentInfoText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: colors.success,
  },
  instructionsContainer: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: `${colors.info}10`,
    borderRadius: 12,
    marginBottom: 12,
  },
  instructionsText: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 13,
    color: colors.info,
    textAlign: 'center',
    lineHeight: 20,
  },
  processingContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  processingText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.muted,
    marginTop: 16,
  },
  footer: {
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  cancelButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.muted,
  },
  paymentActions: {
    flexDirection: 'row',
    gap: 12,
  },
  processingFooter: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  processingFooterText: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 12,
    color: colors.muted,
  },
  successContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  successCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${colors.success}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 3,
    borderColor: colors.success,
  },
  successTitle: {
    fontFamily: 'Poppins-SemiBold',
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
  successDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 24,
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: `${colors.dark}05`,
    borderRadius: 16,
  },
  successDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  successDetailText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.dark,
  },
  successDetailDivider: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.muted,
  },
  successEmailNote: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 12,
    color: colors.muted,
    marginTop: 24,
  },
});

export default BookingModal;
