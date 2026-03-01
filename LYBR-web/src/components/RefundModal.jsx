import { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { differenceInHours } from 'date-fns';
import { Button, Alert } from './ui';
import { Xmark, AlertTriangle, CheckCircle } from './icons';

/**
 * RefundModal - Shows cancellation/refund conditions based on user role
 * 
 * For hosts: Full refund to artist, simple confirmation
 * For artists: Tiered refund percentage based on hours until booking
 */
function RefundModal({ isOpen, onClose, booking, userRole, onConfirm, isProcessing, error }) {
  const { t } = useTranslation();
  const [confirmed, setConfirmed] = useState(false);
  const [cancelNote, setCancelNote] = useState('');

  // Calculate refund percentage for artists based on time until booking
  const refundInfo = useMemo(() => {
    if (!booking) return null;

    const hoursUntilBooking = differenceInHours(new Date(booking.slotStart), new Date());
    const amount = Number(booking.amount) || 0;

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
    let percentage;
    let tier;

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

  const handleConfirm = () => {
    if (!confirmed && userRole === 'artist') return;
    if (userRole === 'host' && !cancelNote.trim()) return;
    onConfirm(booking.id, cancelNote.trim() || undefined);
  };

  const handleClose = () => {
    setConfirmed(false);
    setCancelNote('');
    onClose();
  };

  if (!isOpen || !booking) return null;

  // Can't cancel past bookings
  if (refundInfo?.tier === 'past') {
    return createPortal(
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-dark/60 backdrop-blur-sm" onClick={handleClose} />
        <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl animate-fade-up">
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 p-2 rounded-full hover:bg-surface transition-colors"
          >
            <Xmark className="w-5 h-5 text-muted" />
          </button>

          <div className="text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-coral/10 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-coral" />
            </div>
            <h2 className="text-xl font-semibold text-dark">
              {t('payment.refund.cannotCancel', 'Cannot Cancel')}
            </h2>
            <p className="text-muted text-sm">
              {t('payment.refund.bookingStarted', 'This booking has already started or passed. Cancellation is no longer available.')}
            </p>
            <Button variant="secondary" onClick={handleClose} className="rounded-lg! mt-4">
              {t('common.close', 'Close')}
            </Button>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-dark/60 backdrop-blur-sm" onClick={handleClose} />

      {/* Modal */}
      <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl animate-fade-up overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-ink/10 bg-surface">
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/50 transition-colors"
          >
            <Xmark className="w-5 h-5 text-muted" />
          </button>

          <h2 className="text-xl font-semibold text-dark">
            {userRole === 'host'
              ? t('payment.refund.hostTitle', 'Cancel & Refund Booking')
              : t('payment.refund.title')}
          </h2>
          <p className="text-sm text-muted mt-1">
            {booking.studio?.name || 'Studio'}
          </p>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {error && (
            <Alert variant="error">{error}</Alert>
          )}

          {/* Host View */}
          {userRole === 'host' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                    <CheckCircle className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-medium text-blue-900">
                      {t('payment.refund.fullRefundTitle', 'Full Refund to Artist')}
                    </h3>
                    <p className="text-sm text-blue-700 mt-1">
                      {t('payment.refund.hostPolicy')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-surface border border-ink/5">
                <div className="flex justify-between items-center">
                  <span className="text-muted">{t('payment.refund.amountToRefund', 'Amount to refund')}</span>
                  <span className="text-xl font-semibold text-dark">€{refundInfo.refundAmount.toFixed(2)}</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-dark mb-1.5">
                  {t('bookings.cancellationReason')} <span className="text-coral">*</span>
                </label>
                <textarea
                  value={cancelNote}
                  onChange={(e) => setCancelNote(e.target.value)}
                  placeholder={t('bookings.cancellationReasonPlaceholder')}
                  className="w-full rounded-lg border border-ink/15 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary"
                  rows={3}
                  maxLength={500}
                />
              </div>

              <p className="text-xs text-muted text-center">
                {t('payment.refund.hostNote', 'The artist will be notified and fully refunded within 5-10 business days.')}
              </p>
            </div>
          )}

          {/* Artist View */}
          {userRole === 'artist' && (
            <div className="space-y-4">
              {/* Policy breakdown */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-dark uppercase tracking-wider">
                  {t('payment.refund.artistPolicy')}
                </h3>
                <div className="space-y-1.5">
                  <div className={`flex items-center justify-between gap-3 p-3 rounded-lg ${refundInfo.tier === 'moreThan48h' ? 'bg-success/10 border-2 border-success' : 'bg-surface'}`}>
                    <span className={refundInfo.tier === 'moreThan48h' ? 'text-success font-medium' : 'text-muted'}>
                      {t('payment.refund.moreThan48h')}
                    </span>
                    {refundInfo.tier === 'moreThan48h' && (
                      <CheckCircle className="w-6 h-6 text-success shrink-0" />
                    )}
                  </div>
                  <div className={`flex items-center justify-between gap-3 p-3 rounded-lg ${refundInfo.tier === '24to48h' ? 'bg-warning/10 border-2 border-warning' : 'bg-surface'}`}>
                    <span className={refundInfo.tier === '24to48h' ? 'text-warning font-medium' : 'text-muted'}>
                      {t('payment.refund.24to48h')}
                    </span>
                    {refundInfo.tier === '24to48h' && (
                      <CheckCircle className="w-6 h-6 text-warning shrink-0" />
                    )}
                  </div>
                  <div className={`flex items-center justify-between gap-3 p-3 rounded-lg ${refundInfo.tier === 'lessThan24h' ? 'bg-coral/10 border-2 border-coral' : 'bg-surface'}`}>
                    <span className={refundInfo.tier === 'lessThan24h' ? 'text-coral font-medium' : 'text-muted'}>
                      {t('payment.refund.lessThan24h')}
                    </span>
                    {refundInfo.tier === 'lessThan24h' && (
                      <AlertTriangle className="w-6 h-6 text-coral shrink-0" />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-surface">
                    <span className="text-muted">
                      {t('payment.refund.noShow')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Summary */}
              <div className="p-4 rounded-xl bg-surface border border-ink/5 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-muted">{t('payment.refund.hoursRemaining', 'Hours until session')}</span>
                  <span className="font-medium text-dark">{refundInfo.hoursUntilBooking}h</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted">{t('payment.refund.originalAmount', 'Original amount')}</span>
                  <span className="font-medium text-dark">€{Number(booking.amount).toFixed(2)}</span>
                </div>
                <div className="h-px bg-ink/10" />
                <div className="flex justify-between items-center">
                  <span className="text-muted">{t('payment.refund.youWillReceive', "You'll receive")}</span>
                  <span className="text-xl font-semibold text-success">€{refundInfo.refundAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted">{t('payment.refund.refundPercentage', 'Refund rate')}</span>
                  <span className="font-medium text-dark">{refundInfo.percentage}%</span>
                </div>
              </div>

              {/* Confirmation checkbox */}
              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  className="mt-0.5 w-5 h-5 rounded border-2 border-ink/20 text-primary focus:ring-primary/20 cursor-pointer"
                />
                <span className="text-sm text-muted group-hover:text-dark transition-colors">
                  {t('payment.refund.confirmUnderstand', 'I understand the cancellation policy and want to proceed with the refund')}
                </span>
              </label>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-ink/10 bg-surface flex gap-3">
          <Button
            variant="secondary"
            onClick={handleClose}
            disabled={isProcessing}
            className="flex-1 rounded-lg! normal-case! tracking-normal!"
          >
            {t('common.cancel', 'Cancel')}
          </Button>
          <Button
            variant="danger"
            onClick={handleConfirm}
            disabled={isProcessing || (userRole === 'artist' && !confirmed) || (userRole === 'host' && !cancelNote.trim())}
            className="flex-1 rounded-lg! normal-case! tracking-normal!"
          >
            {isProcessing
              ? t('payment.refund.processing')
              : t('payment.refund.confirmCancel')}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default RefundModal;
