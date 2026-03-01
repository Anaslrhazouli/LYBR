import { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { format, addMinutes, differenceInMinutes } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery } from '@tanstack/react-query';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { getDateLocale } from '../i18n';
import { apiClient } from '../lib/apiClient';
import { Button, Alert } from './ui';
import {
  Xmark,
  CalendarDays,
  ChevronDown,
  Clock,
  Spinner,
  ArrowRight,
  CreditCard,
  ArrowLeft,
  Lock,
  User,
  AlertTriangle,
} from './icons';

// Initialize Stripe
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

// Stripe Element styles for custom card inputs
const CARD_ELEMENT_OPTIONS = {
  style: {
    base: {
      fontSize: '16px',
      color: '#29235C',
      fontFamily: 'Satoshi, system-ui, sans-serif',
      fontSmoothing: 'antialiased',
      '::placeholder': {
        color: '#9ca3af',
      },
    },
    invalid: {
      color: '#ef4444',
      iconColor: '#ef4444',
    },
  },
};

/**
 * Custom Card Payment Form - Our own design, not Stripe's default
 */
function CustomCardForm({ amount, clientSecret, onSuccess, onError, onBack }) {
  const { t } = useTranslation();
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [cardholderName, setCardholderName] = useState('');
  const [errors, setErrors] = useState({});
  const [cardComplete, setCardComplete] = useState({
    cardNumber: false,
    cardExpiry: false,
    cardCvc: false,
  });

  const handleCardChange = (event, field) => {
    setCardComplete((prev) => ({ ...prev, [field]: event.complete }));
    if (event.error) {
      setErrors((prev) => ({ ...prev, [field]: event.error.message }));
    } else {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const isFormComplete = 
    cardComplete.cardNumber && 
    cardComplete.cardExpiry && 
    cardComplete.cardCvc && 
    cardholderName.trim().length > 0;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements || !isFormComplete) return;

    setIsProcessing(true);
    setErrors({});

    try {
      const cardNumberElement = elements.getElement(CardNumberElement);

      const { error, paymentIntent } = await stripe.confirmCardPayment(
        clientSecret,
        {
          payment_method: {
            card: cardNumberElement,
            billing_details: {
              name: cardholderName,
            },
          },
        }
      );

      if (error) {
        setErrors({ submit: error.message });
        onError?.(error);
        setIsProcessing(false);
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        // Payment succeeded - let parent handle booking creation
        onSuccess?.(paymentIntent);
      }
    } catch (err) {
      setErrors({ submit: err.message || 'Payment failed' });
      onError?.(err);
      setIsProcessing(false);
    }
  };

  const formatPrice = (cents) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(cents / 100);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Amount Display - Compact */}
      <div className="text-center py-4 bg-dark/5 rounded-xl">
        <p className="text-[10px] font-semibold tracking-widest text-dark/50 uppercase mb-1">
          {t('payment.totalAmount')}
        </p>
        <p className="text-3xl font-bold text-dark">
          {formatPrice(amount)}
        </p>
      </div>

      {/* Cardholder Name */}
      <div className="space-y-1.5">
        <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-dark/50">
          <User className="w-2.5 h-2.5" />
          {t('payment.cardholderName')}
        </label>
        <input
          type="text"
          value={cardholderName}
          onChange={(e) => setCardholderName(e.target.value)}
          placeholder="Jean Dupont"
          className="w-full px-3 py-2.5 bg-white border border-dark/10 rounded-lg text-sm text-dark placeholder:text-dark/30 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        />
      </div>

      {/* Card Number */}
      <div className="space-y-1.5">
        <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-dark/50">
          <CreditCard className="w-2.5 h-2.5" />
          {t('payment.cardNumber')}
        </label>
        <div className={`w-full px-3 py-2.5 bg-white border rounded-lg transition-all ${errors.cardNumber ? 'border-red-400' : 'border-dark/10 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20'}`}>
          <CardNumberElement
            options={CARD_ELEMENT_OPTIONS}
            onChange={(e) => handleCardChange(e, 'cardNumber')}
          />
        </div>
        {errors.cardNumber && (
          <p className="text-red-500 text-xs">{errors.cardNumber}</p>
        )}
      </div>

      {/* Expiry & CVC Row */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-[10px] font-semibold uppercase tracking-wider text-dark/50">
            {t('payment.expiry')}
          </label>
          <div className={`w-full px-3 py-2.5 bg-white border rounded-lg transition-all ${errors.cardExpiry ? 'border-red-400' : 'border-dark/10 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20'}`}>
            <CardExpiryElement
              options={CARD_ELEMENT_OPTIONS}
              onChange={(e) => handleCardChange(e, 'cardExpiry')}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[10px] font-semibold uppercase tracking-wider text-dark/50">
            CVC
          </label>
          <div className={`w-full px-3 py-2.5 bg-white border rounded-lg transition-all ${errors.cardCvc ? 'border-red-400' : 'border-dark/10 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20'}`}>
            <CardCvcElement
              options={CARD_ELEMENT_OPTIONS}
              onChange={(e) => handleCardChange(e, 'cardCvc')}
            />
          </div>
        </div>
      </div>

      {/* Error Message */}
      {errors.submit && (
        <Alert variant="error" className="text-xs">
          {errors.submit}
        </Alert>
      )}

      {/* Security Notice */}
      <div className="flex items-center justify-center gap-1.5 text-dark/40 text-[10px]">
        <Lock className="w-2.5 h-2.5" />
        <span>{t('payment.securedByStripe')}</span>
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-1">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={onBack}
          disabled={isProcessing}
          className="flex-1 !rounded-lg !normal-case !tracking-normal"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
          {t('common.back')}
        </Button>
        <Button
          type="submit"
          variant="accent"
          size="sm"
          disabled={!stripe || !isFormComplete || isProcessing}
          className="flex-[2] !rounded-lg !normal-case !tracking-normal"
        >
          {isProcessing ? (
            <>
              <Spinner className="w-4 h-4 mr-1.5" />
              {t('payment.processing')}
            </>
          ) : (
            <>
              <Lock className="w-3.5 h-3.5 mr-1.5" />
              {t('payment.payNow')}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

/**
 * Success Animation - Compact confirmation
 */
function SuccessAnimation({ studioName, slotStart, slotEnd, t }) {
  return (
    <div className="py-8 text-center space-y-5">
      {/* Animated Checkmark */}
      <div className="relative mx-auto w-20 h-20">
        <svg className="w-20 h-20 text-green-500" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            className="opacity-20"
          />
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="283"
            strokeDashoffset="283"
            style={{ animation: 'circle-draw 0.6s ease-out forwards' }}
          />
          <path
            d="M30 50 L45 65 L70 35"
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="60"
            strokeDashoffset="60"
            style={{ animation: 'check-draw 0.4s ease-out 0.5s forwards' }}
          />
        </svg>
      </div>

      {/* Success Text */}
      <div className="space-y-1.5 animate-fade-up" style={{ animationDelay: '0.6s', animationFillMode: 'both' }}>
        <h3 className="font-display text-2xl text-dark">{t('payment.success')}</h3>
        <p className="text-sm text-dark/60">
          {t('payment.bookingConfirmedFor')} <span className="font-medium text-dark">{studioName}</span>
        </p>
      </div>

      {/* Booking Details */}
      <div 
        className="inline-flex items-center gap-3 px-4 py-2.5 bg-dark/5 rounded-xl text-sm animate-fade-up"
        style={{ animationDelay: '0.8s', animationFillMode: 'both' }}
      >
        <div className="flex items-center gap-1.5">
          <CalendarDays className="w-4 h-4 text-primary" />
          <span className="font-medium text-dark">
            {format(new Date(slotStart), 'EEE, MMM d', { locale: getDateLocale() })}
          </span>
        </div>
        <span className="w-1 h-1 rounded-full bg-dark/30" />
        <div className="flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-primary" />
          <span className="font-medium text-dark">
            {format(new Date(slotStart), 'h:mm a')} – {format(new Date(slotEnd), 'h:mm a')}
          </span>
        </div>
      </div>

      {/* Email Notice */}
      <p 
        className="text-xs text-dark/40 animate-fade-up"
        style={{ animationDelay: '1s', animationFillMode: 'both' }}
      >
        📧 {t('payment.emailConfirmation')}
      </p>
    </div>
  );
}

/**
 * BookingWithPaymentModal - Full booking + payment flow
 * Step 1: Select time and see price
 * Step 2: Enter card details (custom form)
 * Step 3: Success animation
 */
export function BookingWithPaymentModal({ slot, studio, onClose, onSuccess }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [step, setStep] = useState('select'); // 'select' | 'payment' | 'success'
  const [startIndex, setStartIndex] = useState(0);
  const [endIndex, setEndIndex] = useState(2);
  const [bookingId, setBookingId] = useState(null);
  const [clientSecret, setClientSecret] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentIntentId, setPaymentIntentId] = useState(null);
  const [confirmError, setConfirmError] = useState(null);

  // Parse slot boundaries
  const slotStart = useMemo(
    () => (slot?.start ? new Date(slot.start) : null),
    [slot?.start]
  );
  const slotEnd = useMemo(
    () => (slot?.end ? new Date(slot.end) : null),
    [slot?.end]
  );

  // Generate 30-min interval timestamps
  const timeSlots = useMemo(() => {
    if (!slotStart || !slotEnd) return [];
    const slots = [];
    let current = new Date(slotStart);
    while (current <= slotEnd) {
      slots.push(new Date(current));
      current = addMinutes(current, 30);
    }
    return slots;
  }, [slotStart, slotEnd]);

  // Reset when slot changes
  useEffect(() => {
    setStartIndex(0);
    setEndIndex(Math.min(2, timeSlots.length - 1));
    setStep('select');
    setBookingId(null);
    setClientSecret(null);
  }, [slot?.id, timeSlots.length]);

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

  // Check for overlapping bookings
  const { data: overlapData } = useQuery({
    queryKey: ['booking-overlap', booking?.start?.toISOString(), booking?.end?.toISOString()],
    queryFn: async () => {
      const res = await apiClient.get('/bookings/check-overlap', {
        params: { start: booking.start.toISOString(), end: booking.end.toISOString() },
      });
      return res.data;
    },
    enabled: !!booking?.start && !!booking?.end && step === 'select',
  });

  // Create payment session mutation (no booking created yet)
  const createPaymentSessionMutation = useMutation({
    mutationFn: async (data) => {
      const response = await apiClient.post('/payments/create-session', data);
      return response.data;
    },
  });

  // Store session data for confirmation
  const [sessionData, setSessionData] = useState(null);

  const handleProceedToPayment = async () => {
    if (!booking) return;

    try {
      // Create payment session WITHOUT creating a booking
      const sessionPayload = {
        studioId: studio.id,
        slotId: slot.id,
        requestedStart: booking.start.toISOString(),
        requestedEnd: booking.end.toISOString(),
      };

      const paymentSession = await createPaymentSessionMutation.mutateAsync(sessionPayload);
      
      // Store session data for later confirmation
      setSessionData(sessionPayload);
      setClientSecret(paymentSession.clientSecret);
      setPaymentAmount(paymentSession.amount);
      setPaymentIntentId(paymentSession.paymentIntentId);
      setStep('payment');
    } catch (error) {
      console.error('Failed to create payment session:', error);
    }
  };

  const handlePaymentSuccess = async (paymentIntent) => {
    try {
      setConfirmError(null);
      setPaymentIntentId(paymentIntent.id);
      // Now confirm the session and create the booking
      const response = await apiClient.post('/payments/confirm-session', {
        paymentIntentId: paymentIntent.id,
        ...sessionData,
      });
      setBookingId(response.data.bookingId);
      setStep('success');
      // Auto-close after viewing success
      setTimeout(() => {
        onSuccess?.({ bookingId: response.data.bookingId, paymentIntent });
        onClose();
      }, 5000);
    } catch (error) {
      console.error('Failed to confirm booking:', error);
      setConfirmError(error?.response?.data?.message || error.message || t('common.error'));
    }
  };

  const handlePaymentError = (error) => {
    console.error('Payment failed:', error);
  };

  const retryConfirm = async () => {
    if (!paymentIntentId || !sessionData) return;
    await handlePaymentSuccess({ id: paymentIntentId });
  };

  const cancelPendingPaymentIntent = async () => {
    if (paymentIntentId && step !== 'success') {
      try {
        await apiClient.post('/payments/cancel-intent', {
          paymentIntentId,
        });
      } catch (err) {
        console.warn('Failed to cancel payment intent', err);
      }
    }
  };

  const handleBack = () => {
    if (step === 'payment') {
      // Clear session data so user can select different times
      cancelPendingPaymentIntent();
      setClientSecret(null);
      setSessionData(null);
      setPaymentIntentId(null);
      setConfirmError(null);
      setStep('select');
    }
  };

  const handleClose = async () => {
    if (step !== 'success') {
      await cancelPendingPaymentIntent();
    }
    onClose();
  };

  const formatDuration = (hours) => {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    if (m === 0) return `${h} ${h > 1 ? t('studio.hours') : t('studio.hour')}`;
    return `${h}h ${m}m`;
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(price);
  };

  if (!slot || !studio || !slotStart || !slotEnd) return null;

  const pricePerHour = Number(studio.priceHour || 0);
  const isLoading = createPaymentSessionMutation.isPending;
  const error = createPaymentSessionMutation.error;

  // Valid start times (all except last 2 slots to ensure min 1h booking)
  const startOptions = timeSlots.slice(0, -2);
  // Valid end times (at least 1 hour after selected start)
  const endOptions = timeSlots.slice(startIndex + 2);

  const modalContent = (
    <div className="fixed inset-0 z-9999">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-dark/70 backdrop-blur-sm"
        onClick={step !== 'success' ? handleClose : undefined}
        style={{ animation: 'modalFadeIn 200ms ease-out' }}
      />

      {/* Modal */}
      <div className="absolute inset-0 flex items-center justify-center p-4 pointer-events-none">
        <div
          className="relative bg-light text-dark rounded-2xl shadow-2xl w-full max-w-md pointer-events-auto overflow-hidden border border-dark/10 max-h-[90vh] overflow-y-auto"
          style={{ animation: 'modalSlideUp 300ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        >
          {/* Close button */}
          {step !== 'success' && (
            <button
              onClick={handleClose}
              className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-dark/5 hover:bg-dark/10 flex items-center justify-center transition-colors"
            >
              <Xmark className="w-4 h-4 text-dark/60" />
            </button>
          )}

          {/* Back button for payment step */}
          {step === 'payment' && (
            <button
              onClick={handleBack}
              className="absolute top-4 left-4 z-10 w-8 h-8 rounded-full bg-dark/5 hover:bg-dark/10 flex items-center justify-center transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-dark/60" />
            </button>
          )}

          {/* Header - Compact */}
          {step !== 'success' && (
            <div className={`px-6 pt-6 pb-4 ${step === 'payment' ? 'pl-14' : ''}`}>
              <div className="flex items-center gap-1.5 mb-1">
                {step === 'payment' && <CreditCard className="w-3.5 h-3.5 text-primary" />}
                <p className="text-[10px] font-semibold tracking-widest text-primary uppercase">
                  {step === 'select' && t('booking.bookSession')}
                  {step === 'payment' && t('payment.securePayment')}
                </p>
              </div>
              <h2 className="text-xl font-display text-dark leading-tight pr-8">
                {studio.name}
              </h2>
              <div className="mt-2 flex items-center gap-2 text-dark/50 text-xs">
                <span className="flex items-center gap-1">
                  <CalendarDays className="w-3 h-3" />
                  {format(slotStart, 'EEE, MMM d', { locale: getDateLocale() })}
                </span>
                <span className="w-1 h-1 rounded-full bg-dark/30" />
                <span>
                  {format(slotStart, 'h:mm a', { locale: getDateLocale() })} – {format(slotEnd, 'h:mm a', { locale: getDateLocale() })}
                </span>
              </div>
            </div>
          )}

          {/* Step Indicator - Clean numbered steps */}
          {step !== 'success' && (
            <div className="px-6 pb-5">
              <div className="flex items-center justify-center gap-3">
                {/* Step 1 */}
                <div className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                    step === 'select' 
                      ? 'bg-primary text-white ring-4 ring-primary/20' 
                      : 'bg-primary text-white'
                  }`}>
                    1
                  </div>
                  <span className={`text-xs font-medium transition-colors duration-300 ${
                    step === 'select' ? 'text-dark' : 'text-dark/40'
                  }`}>
                    {t('booking.selectTime')}
                  </span>
                </div>

                {/* Connector */}
                <div className={`w-8 h-0.5 rounded-full transition-colors duration-300 ${
                  step === 'payment' ? 'bg-primary' : 'bg-dark/10'
                }`} />

                {/* Step 2 */}
                <div className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                    step === 'payment' 
                      ? 'bg-primary text-white ring-4 ring-primary/20' 
                      : 'bg-dark/10 text-dark/40'
                  }`}>
                    2
                  </div>
                  <span className={`text-xs font-medium transition-colors duration-300 ${
                    step === 'payment' ? 'text-dark' : 'text-dark/40'
                  }`}>
                    {t('payment.title')}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 1: Time Selection */}
          {step === 'select' && (
            <>
              {/* Time Selection */}
              <div className="px-6 pb-4">
                <div className="grid grid-cols-2 gap-3">
                  {/* Start Time */}
                  <div>
                    <label className="block text-[10px] font-semibold tracking-wider text-dark/40 uppercase mb-1.5">
                      {t('booking.startAt')}
                    </label>
                    <div className="relative">
                      <select
                        value={startIndex}
                        onChange={(e) => setStartIndex(Number(e.target.value))}
                        className="w-full appearance-none bg-white border border-dark/10 rounded-lg px-3 py-2.5 pr-8 text-dark text-sm font-medium focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary transition-all cursor-pointer"
                      >
                        {startOptions.map((time, idx) => (
                          <option key={idx} value={idx}>
                            {format(time, 'h:mm a', { locale: getDateLocale() })}
                          </option>
                        ))}
                      </select>
                      <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                        <ChevronDown className="w-4 h-4 text-dark/40" />
                      </div>
                    </div>
                  </div>

                  {/* End Time */}
                  <div>
                    <label className="block text-[10px] font-semibold tracking-wider text-dark/40 uppercase mb-1.5">
                      {t('booking.endAt')}
                    </label>
                    <div className="relative">
                      <select
                        value={endIndex}
                        onChange={(e) => setEndIndex(Number(e.target.value))}
                        className="w-full appearance-none bg-white border border-dark/10 rounded-lg px-3 py-2.5 pr-8 text-dark text-sm font-medium focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary transition-all cursor-pointer"
                      >
                        {endOptions.map((time, idx) => {
                          const actualIdx = startIndex + 2 + idx;
                          return (
                            <option key={actualIdx} value={actualIdx}>
                              {format(time, 'h:mm a', { locale: getDateLocale() })}
                            </option>
                          );
                        })}
                      </select>
                      <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                        <ChevronDown className="w-4 h-4 text-dark/40" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Duration Badge */}
                {booking && (
                  <div className="mt-3 flex items-center justify-center">
                    <div className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary/10 text-primary rounded-full">
                      <Clock className="w-4 h-4" />
                      <span className="font-bold text-base">
                        {formatDuration(booking.hours)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Price Summary - Compact */}
              {booking && (
                <div className="mx-6 mb-4 p-4 rounded-xl bg-dark/5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <Clock className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-[10px] text-dark/50 uppercase">{t('booking.session')}</p>
                        <p className="text-sm font-medium text-dark">
                          {format(booking.start, 'h:mm a', { locale: getDateLocale() })} → {format(booking.end, 'h:mm a', { locale: getDateLocale() })}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-dark/40">
                        {booking.hours}h × {formatPrice(pricePerHour)}
                      </p>
                    </div>
                  </div>

                  <div className="h-px bg-dark/10 mb-3" />

                  <div className="flex items-end justify-between">
                    <span className="text-xs text-dark/50">{t('booking.total')}</span>
                    <span className="text-2xl font-bold text-dark">
                      {formatPrice(booking.price)}
                    </span>
                  </div>
                </div>
              )}

              {/* Overlap Warning */}
              {overlapData?.hasOverlap && (
                <div className="mx-6 mb-4 p-3 rounded-xl bg-warning/10 border border-warning/30">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-warning/20 flex items-center justify-center shrink-0">
                      <AlertTriangle className="w-3.5 h-3.5 text-warning" />
                    </div>
                    <span className="text-xs font-medium text-dark/80">{t('booking.overlapWarning')}</span>
                  </div>
                </div>
              )}

              {/* Error */}
              {error && (
                <div className="mx-6 mb-4">
                  <Alert variant="error" className="text-xs">
                    {error.response?.data?.message || error.message || t('common.error')}
                  </Alert>
                </div>
              )}

              {/* Actions */}
              <div className="px-6 pb-6">
                <Button
                  onClick={handleProceedToPayment}
                  variant="accent"
                  disabled={!booking || isLoading}
                  className="w-full !rounded-lg !normal-case !tracking-normal"
                >
                  {isLoading ? (
                    <>
                      <Spinner className="w-4 h-4 mr-2" />
                      {t('booking.processing')}
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4 mr-2" />
                      {t('payment.proceedToPayment')}
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>

                <Button
                  onClick={onClose}
                  variant="ghost"
                  className="w-full mt-2 !normal-case !tracking-normal"
                >
                  {t('common.cancel')}
                </Button>
              </div>
            </>
          )}

          {/* STEP 2: Payment */}
          {step === 'payment' && clientSecret && (
            <div className="px-6 pb-6">
              {confirmError && (
                <div className="mb-3">
                  <Alert variant="error" className="text-xs">
                    {confirmError}
                  </Alert>
                  <div className="mt-2 flex gap-2">
                    <Button
                      variant="accent"
                      size="sm"
                      onClick={retryConfirm}
                      className="flex-1 !rounded-lg !normal-case !tracking-normal"
                    >
                      {t('common.retry', 'Retry confirmation')}
                    </Button>
                  </div>
                </div>
              )}
              <Elements
                stripe={stripePromise}
                options={{
                  clientSecret,
                  appearance: {
                    theme: 'stripe',
                    variables: {
                      colorPrimary: '#29235C',
                      fontFamily: 'Satoshi, system-ui, sans-serif',
                    },
                  },
                }}
              >
                <CustomCardForm
                  amount={paymentAmount}
                  clientSecret={clientSecret}
                  onSuccess={handlePaymentSuccess}
                  onError={handlePaymentError}
                  onBack={handleBack}
                />
              </Elements>
            </div>
          )}

          {/* STEP 3: Success */}
          {step === 'success' && booking && (
            <div className="px-6 pb-6">
              <SuccessAnimation
                studioName={studio.name}
                slotStart={booking.start}
                slotEnd={booking.end}
                t={t}
              />
              <Button
                onClick={() => {
                  onClose();
                  navigate('/bookings');
                }}
                variant="accent"
                className="w-full !rounded-lg !normal-case !tracking-normal"
              >
                {t('payment.viewBookings')}
              </Button>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes modalFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes modalSlideUp {
          from { 
            opacity: 0;
            transform: translateY(40px) scale(0.95);
          }
          to { 
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes circle-draw {
          to {
            stroke-dashoffset: 0;
          }
        }
        @keyframes check-draw {
          to {
            stroke-dashoffset: 0;
          }
        }
        .animate-fade-up {
          opacity: 0;
          transform: translateY(10px);
          animation: fade-up-anim 0.5s ease-out forwards;
        }
        @keyframes fade-up-anim {
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );

  return createPortal(modalContent, document.body);
}

export default BookingWithPaymentModal;
