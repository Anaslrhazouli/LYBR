import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { Button, Alert } from './ui';
import { CreditCard, Spinner, CheckCircle, Lock, CircleXmark } from './icons';

// Initialize Stripe with publishable key
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

/**
 * CheckoutForm - The actual payment form with Stripe Elements
 */
function CheckoutForm({ amount, onSuccess, onError, onCancel }) {
  const { t } = useTranslation();
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: window.location.origin + '/bookings',
        },
        redirect: 'if_required',
      });

      if (error) {
        setErrorMessage(error.message);
        onError?.(error);
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        onSuccess?.(paymentIntent);
      }
    } catch (err) {
      setErrorMessage(err.message);
      onError?.(err);
    } finally {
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
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Amount Display */}
      <div className="text-center py-4 bg-gradient-to-br from-primary/5 to-primary/10 rounded-2xl border border-primary/20">
        <p className="text-xs font-semibold tracking-wider text-primary/70 uppercase mb-1">
          {t('payment.totalAmount')}
        </p>
        <p className="text-4xl font-bold text-dark">
          {formatPrice(amount)}
        </p>
      </div>

      {/* Stripe Payment Element */}
      <div className="bg-white rounded-xl p-4 border border-dark/10 shadow-sm">
        <PaymentElement
          options={{
            layout: 'tabs',
            defaultValues: {
              billingDetails: {
                address: {
                  country: 'FR',
                },
              },
            },
          }}
        />
      </div>

      {/* Error Message */}
      {errorMessage && (
        <Alert variant="error">
          {errorMessage}
        </Alert>
      )}

      {/* Security Notice */}
      <div className="flex items-center justify-center gap-2 text-dark/40 text-xs">
        <Lock className="w-3 h-3" />
        <span>{t('payment.securedByStripe')}</span>
      </div>

      {/* Actions */}
      <div className="space-y-2">
        <Button
          type="submit"
          variant="accent"
          disabled={!stripe || isProcessing}
          className="w-full !rounded-xl !normal-case !tracking-normal"
        >
          {isProcessing ? (
            <>
              <Spinner className="w-5 h-5 mr-2" />
              {t('payment.processing')}
            </>
          ) : (
            <>
              <CreditCard className="w-5 h-5 mr-2" />
              {t('payment.payNow')} {formatPrice(amount)}
            </>
          )}
        </Button>

        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          disabled={isProcessing}
          className="w-full !normal-case !tracking-normal"
        >
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  );
}

/**
 * PaymentSuccess - Success state after payment
 */
function PaymentSuccess({ onClose }) {
  const { t } = useTranslation();

  return (
    <div className="text-center py-8">
      <div className="w-20 h-20 mx-auto mb-6 bg-green-100 rounded-full flex items-center justify-center animate-bounce-in">
        <CheckCircle className="w-10 h-10 text-green-600" />
      </div>
      <h3 className="text-2xl font-bold text-dark mb-2">
        {t('payment.success')}
      </h3>
      <p className="text-dark/60 mb-6">
        {t('payment.successMessage')}
      </p>
      <button
        onClick={onClose}
        className="px-8 py-3 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 transition-all"
      >
        {t('payment.viewBookings')}
      </button>
    </div>
  );
}

/**
 * PaymentForm - Main wrapper component
 * Wraps CheckoutForm with Stripe Elements provider
 */
export function PaymentForm({
  clientSecret,
  amount,
  onSuccess,
  onError,
  onCancel,
}) {
  const [paymentComplete, setPaymentComplete] = useState(false);

  const handleSuccess = (paymentIntent) => {
    setPaymentComplete(true);
    onSuccess?.(paymentIntent);
  };

  if (!clientSecret) {
    return (
      <div className="flex items-center justify-center py-8">
        <Spinner className="w-8 h-8 text-primary" />
      </div>
    );
  }

  if (paymentComplete) {
    return <PaymentSuccess onClose={onCancel} />;
  }

  const options = {
    clientSecret,
    appearance: {
      theme: 'stripe',
      variables: {
        colorPrimary: '#FB350E',
        colorBackground: '#ffffff',
        colorText: '#29235C',
        colorDanger: '#df1b41',
        fontFamily: 'Satoshi, system-ui, sans-serif',
        spacingUnit: '4px',
        borderRadius: '12px',
      },
      rules: {
        '.Input': {
          border: '1px solid #e5e7eb',
          boxShadow: 'none',
        },
        '.Input:focus': {
          border: '1px solid #FB350E',
          boxShadow: '0 0 0 2px rgba(251, 53, 14, 0.1)',
        },
        '.Label': {
          fontWeight: '600',
          fontSize: '14px',
          marginBottom: '8px',
        },
        '.Tab': {
          border: '1px solid #e5e7eb',
        },
        '.Tab:hover': {
          border: '1px solid #FB350E',
        },
        '.Tab--selected': {
          border: '1px solid #FB350E',
          backgroundColor: 'rgba(251, 53, 14, 0.05)',
        },
      },
    },
  };

  return (
    <Elements stripe={stripePromise} options={options}>
      <CheckoutForm
        amount={amount}
        onSuccess={handleSuccess}
        onError={onError}
        onCancel={onCancel}
      />
    </Elements>
  );
}

export default PaymentForm;
