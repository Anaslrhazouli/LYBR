import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { format, formatDistance } from 'date-fns';
import { fr, enUS } from 'date-fns/locale';
import { apiClient } from '../lib/apiClient';
import { Button, Card, Input, Alert, Modal } from '../components/ui';
import {
  Bank,
  Wallet,
  TrendUp,
  CheckCircle,
  Clock,
  ChevronRight,
  Receipt,
  Spinner,
  CircleXmark,
  User,
  Calendar,
  Euro,
} from '../components/icons';

function HostPayouts() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const locale = i18n.language === 'fr' ? fr : enUS;
  
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutError, setPayoutError] = useState(null);
  const [selectedBooking, setSelectedBooking] = useState(null);

  // Fetch earnings summary
  const { data: earnings, isLoading, error } = useQuery({
    queryKey: ['host-earnings'],
    queryFn: () => apiClient.get('/payouts/earnings').then((r) => r.data),
  });

  // Request payout mutation
  const requestPayoutMutation = useMutation({
    mutationFn: (amount) => apiClient.post('/payouts/request', { amount }),
    onSuccess: () => {
      setShowPayoutModal(false);
      setPayoutAmount('');
      queryClient.invalidateQueries(['host-earnings']);
    },
    onError: (err) => {
      setPayoutError(err.response?.data?.message || t('payouts.errors.requestFailed', 'Failed to request payout'));
    },
  });

  const handleRequestPayout = () => {
    setPayoutError(null);
    const amount = parseFloat(payoutAmount);
    
    if (isNaN(amount) || amount < 50) {
      setPayoutError(t('payouts.errors.minAmount', 'Minimum payout is €50'));
      return;
    }
    
    if (amount > (earnings?.pendingPayout || 0)) {
      setPayoutError(t('payouts.errors.insufficientBalance', 'Insufficient balance'));
      return;
    }
    
    requestPayoutMutation.mutate(amount);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spinner className="w-8 h-8 text-primary" />
      </div>
    );
  }

  // Handle API error
  if (error) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <Alert variant="error">
          {t('payouts.errors.loadFailed', 'Failed to load earnings. Please try again.')}
        </Alert>
      </div>
    );
  }

  // No IBAN set up yet
  if (!earnings?.hasIban) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <Card className="p-8 text-center space-y-6">
          <div className="w-20 h-20 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
            <Bank className="w-10 h-10 text-primary" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold text-dark">
              {t('payouts.setupTitle', 'Set Up Your Payouts')}
            </h1>
            <p className="text-muted max-w-md mx-auto">
              {t('payouts.setupDescription', 'Enter your bank details to receive payments from your studio bookings. You\'ll receive 85% of each booking.')}
            </p>
          </div>
          
          <div className="grid grid-cols-3 gap-4 py-6 border-y border-ink/10">
            <div className="text-center">
              <p className="text-2xl font-bold text-dark">85%</p>
              <p className="text-xs text-muted">{t('payouts.yourShare', 'Your Share')}</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-dark">€50</p>
              <p className="text-xs text-muted">{t('payouts.minPayout', 'Min. Payout')}</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-dark">{t('payouts.weekly', 'Weekly')}</p>
              <p className="text-xs text-muted">{t('payouts.schedule', 'Schedule')}</p>
            </div>
          </div>

          <Button
            variant="primary"
            size="lg"
            onClick={() => navigate('/host/payouts/setup')}
            className="!rounded-lg !normal-case !tracking-normal"
          >
            {t('payouts.startSetup', 'Add Bank Details')}
            <ChevronRight className="w-4 h-4 ml-2" />
          </Button>
        </Card>
      </div>
    );
  }

  // Full dashboard for hosts with IBAN
  return (
    <div className="space-y-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display text-dark">
            {t('payouts.title', 'Payouts')}
          </h1>
          <p className="text-muted mt-1">
            {t('payouts.subtitle', 'Track your earnings and request payouts')}
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => navigate('/host/payouts/setup')}
          className="!rounded-lg !normal-case !tracking-normal"
        >
          <Bank className="w-4 h-4 mr-2" />
          {t('payouts.updateIban', 'Update IBAN')}
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
              <TrendUp className="w-6 h-6 text-success" />
            </div>
            <div>
              <p className="text-sm text-muted">{t('payouts.totalEarnings', 'Total Earnings')}</p>
              <p className="text-2xl font-bold text-dark">€{(earnings?.totalEarnings || 0).toFixed(2)}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-warning/10 flex items-center justify-center">
              <Clock className="w-6 h-6 text-warning" />
            </div>
            <div>
              <p className="text-sm text-muted">{t('payouts.availableBalance', 'Available Balance')}</p>
              <p className="text-2xl font-bold text-dark">€{(earnings?.pendingPayout || 0).toFixed(2)}</p>
            </div>
          </div>
          {(earnings?.pendingPayout || 0) >= 50 && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setPayoutAmount(earnings.pendingPayout.toFixed(2));
                setShowPayoutModal(true);
              }}
              className="w-full mt-4 !rounded-lg !normal-case !tracking-normal"
            >
              {t('payouts.requestPayout', 'Request Payout')}
            </Button>
          )}
          {(earnings?.pendingPayout || 0) > 0 && (earnings?.pendingPayout || 0) < 50 && (
            <p className="text-xs text-muted mt-3">
              {t('payouts.minNotReached', 'Minimum €50 required for payout')}
            </p>
          )}
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <Wallet className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted">{t('payouts.paidOut', 'Paid Out')}</p>
              <p className="text-2xl font-bold text-dark">€{(earnings?.paidOut || 0).toFixed(2)}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Bookings (Earnings) */}
      <Card className="overflow-hidden">
        <div className="p-6 border-b border-ink/10">
          <h2 className="text-lg font-semibold text-dark flex items-center gap-2">
            <Receipt className="w-5 h-5 text-muted" />
            {t('payouts.recentBookings', 'Recent Earnings')}
          </h2>
          <p className="text-sm text-muted mt-1">
            {t('payouts.clickForDetails', 'Click on a booking to see full details')}
          </p>
        </div>

        {earnings?.recentBookings?.length > 0 ? (
          <div className="divide-y divide-ink/5">
            {earnings.recentBookings.map((booking) => (
              <div 
                key={booking.id} 
                onClick={() => setSelectedBooking(booking)}
                className="p-4 flex items-center justify-between hover:bg-surface/50 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    booking.paidOut ? 'bg-success/10' : 'bg-warning/10'
                  }`}>
                    {booking.paidOut ? (
                      <CheckCircle className="w-5 h-5 text-success" />
                    ) : (
                      <Clock className="w-5 h-5 text-warning" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-dark">{booking.studioName}</p>
                    <p className="text-sm text-muted">
                      {booking.artistName} • {format(new Date(booking.slotStart), 'PPP', { locale })}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-success">+€{(booking.hostEarnings || 0).toFixed(2)}</p>
                  <p className="text-xs text-muted">
                    {t('payouts.ofTotal', 'of €{{total}}', { total: (booking.totalPaid || 0).toFixed(2) })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-12 text-center">
            <Receipt className="w-12 h-12 text-ink/20 mx-auto mb-4" />
            <p className="text-muted">{t('payouts.noBookings', 'No bookings yet')}</p>
          </div>
        )}
      </Card>

      {/* Payout History */}
      {earnings?.payoutHistory?.length > 0 && (
        <Card className="overflow-hidden">
          <div className="p-6 border-b border-ink/10">
            <h2 className="text-lg font-semibold text-dark flex items-center gap-2">
              <Bank className="w-5 h-5 text-muted" />
              {t('payouts.payoutHistory', 'Payout History')}
            </h2>
          </div>
          <div className="divide-y divide-ink/5">
            {earnings.payoutHistory.map((payout) => (
              <div key={payout.id} className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    payout.status === 'completed' ? 'bg-success/10' :
                    payout.status === 'rejected' ? 'bg-coral/10' :
                    'bg-warning/10'
                  }`}>
                    {payout.status === 'completed' ? (
                      <CheckCircle className="w-5 h-5 text-success" />
                    ) : payout.status === 'rejected' ? (
                      <CircleXmark className="w-5 h-5 text-coral" />
                    ) : (
                      <Clock className="w-5 h-5 text-warning" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-dark">€{Number(payout.amount).toFixed(2)}</p>
                    <p className="text-sm text-muted">
                      {format(new Date(payout.createdAt), 'PPP', { locale })}
                    </p>
                    {payout.rejectionReason && (
                      <p className="text-xs text-coral mt-1">{payout.rejectionReason}</p>
                    )}
                  </div>
                </div>
                <span className={`text-sm font-medium px-3 py-1 rounded-full ${
                  payout.status === 'completed' ? 'bg-success/10 text-success' :
                  payout.status === 'rejected' ? 'bg-coral/10 text-coral' :
                  'bg-warning/10 text-warning'
                }`}>
                  {t(`payouts.status.${payout.status}`, payout.status)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Payout Request Modal */}
      <Modal
        isOpen={showPayoutModal}
        onClose={() => {
          setShowPayoutModal(false);
          setPayoutError(null);
        }}
        title={t('payouts.requestPayoutTitle', 'Request Payout')}
      >
        <div className="space-y-4">
          <p className="text-muted">
            {t('payouts.requestPayoutDesc', 'Enter the amount you want to withdraw. Minimum €50.')}
          </p>

          {payoutError && <Alert variant="error">{payoutError}</Alert>}

          <div className="space-y-2">
            <label className="block text-sm font-medium text-dark">
              {t('payouts.amount', 'Amount (€)')}
            </label>
            <Input
              type="number"
              min="50"
              step="0.01"
              value={payoutAmount}
              onChange={(e) => setPayoutAmount(e.target.value)}
              placeholder="50.00"
            />
            <p className="text-xs text-muted">
              {t('payouts.availableToWithdraw', 'Available: €{{amount}}', { 
                amount: (earnings?.pendingPayout || 0).toFixed(2) 
              })}
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              variant="secondary"
              onClick={() => setShowPayoutModal(false)}
              className="flex-1 !rounded-lg !normal-case !tracking-normal"
            >
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button
              variant="primary"
              onClick={handleRequestPayout}
              disabled={requestPayoutMutation.isPending}
              className="flex-1 !rounded-lg !normal-case !tracking-normal"
            >
              {requestPayoutMutation.isPending ? (
                <Spinner className="w-4 h-4" />
              ) : (
                t('payouts.confirmRequest', 'Request Payout')
              )}
            </Button>
          </div>

          <p className="text-xs text-center text-muted">
            {t('payouts.processingNote', 'Payouts are processed every Monday via SEPA bank transfer.')}
          </p>
        </div>
      </Modal>

      {/* Booking Details Modal */}
      <Modal
        isOpen={!!selectedBooking}
        onClose={() => setSelectedBooking(null)}
      >
        {selectedBooking && (
          <div className="space-y-6">
            {/* Header */}
            <div className="text-center pb-4 border-b border-ink/10">
              <div className="w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-3 bg-primary/10">
                <Receipt className="w-8 h-8 text-primary" />
              </div>
              <h2 className="text-xl font-semibold text-dark">{selectedBooking.studioName}</h2>
            </div>

            {/* Artist Info */}
            <div className="flex items-center gap-4 p-4 rounded-xl bg-surface">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
                {selectedBooking.artistAvatar ? (
                  <img 
                    src={selectedBooking.artistAvatar} 
                    alt={selectedBooking.artistName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-6 h-6 text-primary" />
                )}
              </div>
              <div>
                <p className="text-xs text-muted uppercase tracking-wider">{t('payouts.detail.artist', 'Artist')}</p>
                <p className="font-medium text-dark">{selectedBooking.artistName}</p>
                <p className="text-sm text-muted">{selectedBooking.artistEmail}</p>
              </div>
            </div>

            {/* Session Details */}
            <div className="p-4 rounded-xl bg-surface space-y-3">
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-muted" />
                <div>
                  <p className="text-xs text-muted">{t('payouts.detail.sessionDate', 'Session Date')}</p>
                  <p className="font-medium text-dark">
                    {format(new Date(selectedBooking.slotStart), 'EEEE d MMMM yyyy', { locale })}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-muted" />
                <div>
                  <p className="text-xs text-muted">{t('payouts.detail.sessionTime', 'Time')}</p>
                  <p className="font-medium text-dark">
                    {format(new Date(selectedBooking.slotStart), 'HH:mm', { locale })} - {format(new Date(selectedBooking.slotEnd), 'HH:mm', { locale })}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Receipt className="w-5 h-5 text-muted" />
                <div>
                  <p className="text-xs text-muted">{t('payouts.detail.bookedOn', 'Booked On')}</p>
                  <p className="font-medium text-dark">
                    {format(new Date(selectedBooking.bookedAt), 'PPP', { locale })}
                    <span className="text-muted text-sm ml-2">
                      ({formatDistance(new Date(selectedBooking.bookedAt), new Date(), { addSuffix: true, locale })})
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* Payment Breakdown */}
            <div className="p-4 rounded-xl border-2 border-dashed border-ink/10 space-y-3">
              <h3 className="font-semibold text-dark flex items-center gap-2">
                <Euro className="w-5 h-5" />
                {t('payouts.detail.paymentBreakdown', 'Payment Breakdown')}
              </h3>
              
              <div className="space-y-2 text-sm">
                <div className="flex justify-between py-2 border-b border-ink/5">
                  <span className="text-muted">{t('payouts.detail.artistPaid', 'Artist Paid')}</span>
                  <span className="font-medium text-dark">€{(selectedBooking.totalPaid || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-ink/5">
                  <span className="text-muted">{t('payouts.detail.platformFee', 'Platform Fee (15%)')}</span>
                  <span className="font-medium text-coral">-€{(selectedBooking.platformFee || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-3 bg-success/5 -mx-4 px-4 rounded-lg">
                  <span className="font-semibold text-dark">{t('payouts.detail.yourEarnings', 'Your Earnings (85%)')}</span>
                  <span className="font-bold text-success text-lg">€{(selectedBooking.hostEarnings || 0).toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Payout Status */}
            {selectedBooking.paidOut && selectedBooking.paidOutAt && (
              <div className="p-3 rounded-lg bg-success/10 text-success text-sm flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                <span>
                  {t('payouts.detail.paidOutOn', 'Paid out on {{date}}', {
                    date: format(new Date(selectedBooking.paidOutAt), 'PPP', { locale })
                  })}
                </span>
              </div>
            )}

            {/* Close Button */}
            <Button
              variant="secondary"
              onClick={() => setSelectedBooking(null)}
              className="w-full !rounded-lg !normal-case !tracking-normal"
            >
              {t('common.close', 'Close')}
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default HostPayouts;
