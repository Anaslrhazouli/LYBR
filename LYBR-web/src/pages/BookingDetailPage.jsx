import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format, isPast } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { getDateLocale } from '../i18n';
import { apiClient } from '../lib/apiClient';
import { useAuth } from '../context/AuthContext';
import { Button, Card, ConfirmDialog } from '../components/ui';
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  User,
  Star,
  StarRating,
  Envelope,
  Phone,
  Euro,
  AlertTriangle,
  CheckCircle,
  CircleXmark,
  LocationDot,
  MusicNote,
  Spinner,
} from '../components/icons';
import RefundModal from '../components/RefundModal';
import ReviewModal from '../components/ReviewModal';

const statusConfig = {
  pending: {
    bg: 'bg-warning/15',
    text: 'text-amber-600',
    border: 'border-warning/30',
    icon: Clock,
    key: 'pending',
  },
  confirmed: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-600',
    border: 'border-emerald-200',
    icon: CheckCircle,
    key: 'confirmed',
  },
  cancelled: {
    bg: 'bg-coral/10',
    text: 'text-coral',
    border: 'border-coral/30',
    icon: CircleXmark,
    key: 'cancelled',
  },
  refunded: {
    bg: 'bg-blue-50',
    text: 'text-blue-600',
    border: 'border-blue-200',
    icon: Euro,
    key: 'refunded',
  },
};

function BookingDetailPage() {
  const { bookingId } = useParams();
  const { user } = useAuth();
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [refundBooking, setRefundBooking] = useState(null);
  const [refundError, setRefundError] = useState(null);
  const [reviewBooking, setReviewBooking] = useState(null);
  const [showDeclineConfirm, setShowDeclineConfirm] = useState(false);

  const { data: booking, isLoading, isError } = useQuery({
    queryKey: ['booking', bookingId],
    queryFn: async () => {
      const { data } = await apiClient.get(`/bookings/${bookingId}`);
      return data;
    },
    enabled: Boolean(bookingId),
  });

  const statusMutation = useMutation({
    mutationFn: ({ status }) =>
      apiClient.patch(`/bookings/${bookingId}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['booking', bookingId] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });

  const refundMutation = useMutation({
    mutationFn: ({ id, reason }) => apiClient.post('/payments/refund', { bookingId: id, ...(reason && { reason }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['booking', bookingId] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['payments', 'history'] });
      setRefundBooking(null);
    },
    onError: (err) => {
      setRefundError(
        err?.response?.data?.message || err?.message || t('common.error'),
      );
    },
  });

  // Loading
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4 text-muted">
        <span className="font-display text-2xl text-dark">LYBR</span>
        <span className="text-xs uppercase tracking-widest animate-pulse">
          {t('bookings.detail.loading')}
        </span>
      </div>
    );
  }

  // Error / Not found
  if (isError || !booking) {
    return (
      <section className="animate-fade-up py-24 text-center space-y-4">
        <AlertTriangle className="mx-auto text-4xl text-coral/60" />
        <h2 className="font-display text-3xl text-dark">
          {t('bookings.detail.notFound')}
        </h2>
        <Link
          to="/bookings"
          className="text-primary underline underline-offset-4 text-sm"
        >
          ← {t('bookings.detail.backToBookings')}
        </Link>
      </section>
    );
  }

  const status = statusConfig[booking.status] || statusConfig.pending;
  const StatusIcon = status.icon;
  const isHost = user.role === 'host';
  const isArtist = user.role === 'artist';
  const slotStart = new Date(booking.slotStart);
  const slotEnd = new Date(booking.slotEnd);
  const durationHours = Math.round(((slotEnd - slotStart) / 3600000) * 10) / 10;
  const isUpcoming = !isPast(slotStart);

  // Amounts are stored as Decimal(10,2) — already in euros, no /100 needed
  const amount = Number(booking.amount) || 0;
  const platformFee = Number(booking.platformFee) || amount * 0.15;
  const hostEarnings = Number(booking.hostEarnings) || amount * 0.85;

  // Other party info
  const otherParty = isHost ? booking.artist : booking.host;
  const otherPartyLabel = isHost
    ? t('bookings.detail.artist')
    : t('bookings.detail.studio');

  // Refund / cancellation info
  const events = booking.paymentHistory?.events ?? [];
  const refundEvent = [...events].reverse().find((e) => e.type === 'refund');
  const declineEvent = [...events].reverse().find((e) => e.type === 'declined');
  const hasRefundInfo =
    booking.status === 'cancelled' || booking.status === 'refunded';

  // cancelNote = new format, reason = old format (filter out auto-generated strings)
  const isAutoReason = (r) => !r || /^(Host cancelled|Artist cancelled)/.test(r);
  const cancellationReason =
    refundEvent?.cancelNote || declineEvent?.cancelNote
    || (!isAutoReason(refundEvent?.reason) ? refundEvent.reason : null)
    || (!isAutoReason(declineEvent?.reason) ? declineEvent.reason : null)
    || null;

  let refundTitle = '';
  let refundSubtitle = '';
  let refundAccent = 'text-muted';
  let refundBg = 'bg-ink/5';

  if (hasRefundInfo) {
    const evt = refundEvent || declineEvent;
    const cancelledBy = evt?.cancelledBy;
    const pct = refundEvent?.percentage;
    const refAmt =
      refundEvent?.amount != null
        ? Number(refundEvent.amount).toFixed(2)
        : null;

    if (declineEvent && !refundEvent) {
      refundTitle = isHost
        ? t('bookings.detail.declinedByHostSelf')
        : t('bookings.detail.declinedByHostOther');
      refundSubtitle = isHost
        ? t('bookings.detail.noPaymentCharged')
        : t('bookings.detail.fullRefund');
      refundAccent = 'text-coral';
      refundBg = 'bg-coral/8';
    } else if (cancelledBy === 'host') {
      refundTitle = isHost
        ? t('bookings.detail.cancelledByHostSelf')
        : t('bookings.detail.cancelledByHostOther');
      refundSubtitle = `${t('bookings.detail.fullRefund')}${refAmt ? ` — ${refAmt} €` : ''}`;
      refundAccent = isHost ? 'text-coral' : 'text-emerald-600';
      refundBg = isHost ? 'bg-coral/8' : 'bg-emerald-50';
    } else if (cancelledBy === 'artist') {
      refundTitle = isHost
        ? t('bookings.detail.cancelledByArtistOther')
        : t('bookings.detail.cancelledByArtistSelf');
      refundSubtitle = `${t('bookings.detail.refundedAt', { percentage: pct ?? 0 })}${refAmt ? ` — ${refAmt} €` : ''}`;
      refundAccent = 'text-amber-600';
      refundBg = 'bg-warning/10';
    } else {
      refundTitle =
        booking.status === 'refunded'
          ? t('bookings.detail.bookingRefunded')
          : isHost
            ? t('bookings.detail.bookingCancelled')
            : t('bookings.detail.cancelledByOwner');
      refundSubtitle =
        booking.status === 'cancelled'
          ? isHost
            ? t('bookings.detail.artistFullRefund')
            : t('bookings.detail.fullRefund')
          : '';
      refundAccent = 'text-coral';
      refundBg = 'bg-coral/8';
    }
  }

  return (
    <section className="animate-fade-up pb-16">
      {/* Back + Status Header */}
      <div className="flex items-center justify-between mb-8">
        <Link
          to="/bookings"
          className="inline-flex items-center gap-2 text-sm text-muted hover:text-primary transition-colors group"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
          <span>{t('bookings.detail.backToBookings')}</span>
        </Link>
        <div
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest ${status.bg} ${status.text} border ${status.border}`}
        >
          <StatusIcon className="w-3.5 h-3.5" />
          {t(`bookings.${status.key}`)}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* LEFT COLUMN — 3/5 */}
        <div className="lg:col-span-3 space-y-6">
          {/* Studio Hero */}
          <div className="relative rounded-3xl overflow-hidden border border-dark/10 shadow-lg group">
            {booking.studio?.images?.[0] ? (
              <img
                src={booking.studio.images[0]}
                alt={booking.studio?.name}
                className="w-full h-64 md:h-72 object-cover group-hover:scale-[1.03] transition-transform duration-700"
              />
            ) : (
              <div className="w-full h-64 md:h-72 bg-linear-to-br from-primary/10 via-surface to-accent/10 flex items-center justify-center">
                <MusicNote className="text-primary/20 text-5xl" />
              </div>
            )}
            {/* Studio info overlay */}
            <div className="absolute bottom-0 left-0 right-0 bg-linear-to-t from-black/70 via-black/30 to-transparent p-6">
              <h2 className="text-xl font-bold text-white drop-shadow-md">
                {booking.studio?.name ?? 'Studio'}
              </h2>
              {booking.studio?.address?.city && (
                <p className="flex items-center gap-1.5 text-sm text-white/80 mt-1">
                  <LocationDot className="w-3 h-3" />
                  {booking.studio.address.city}
                </p>
              )}
            </div>
          </div>

          {/* Other Party Card */}
          <Card>
            <Card.Body className="py-4!">
              <p className="text-xs uppercase tracking-widest text-primary font-bold mb-3">
                {otherPartyLabel}
              </p>
              <div className="flex items-center gap-4 mb-3">
                <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0 ring-2 ring-primary/10">
                  {otherParty?.avatarUrl ? (
                    <img
                      src={otherParty.avatarUrl}
                      alt={otherParty.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-linear-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                      <User className="text-dark/40" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-base font-bold text-ink truncate">
                    {otherParty?.name ?? otherPartyLabel}
                  </h3>
                </div>
              </div>
              {/* Contact info */}
              <div className="space-y-2 pl-1">
                {otherParty?.email && (
                  <a
                    href={`mailto:${otherParty.email}`}
                    className="flex items-center gap-2.5 text-sm text-muted hover:text-primary transition-colors"
                  >
                    <Envelope className="w-3.5 h-3.5 shrink-0" />
                    {otherParty.email}
                  </a>
                )}
                {otherParty?.phone && (
                  <a
                    href={`tel:${otherParty.phone}`}
                    className="flex items-center gap-2.5 text-sm text-muted hover:text-primary transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    {otherParty.phone}
                  </a>
                )}
              </div>
            </Card.Body>
          </Card>

          {/* Review Section */}
          {booking.review && (
            <Card>
              <Card.Body>
                <div className="flex items-center justify-between mb-4">
                  <p className="text-xs uppercase tracking-widest text-primary font-bold">
                    {isArtist ? t('bookings.detail.yourReview') : t('bookings.detail.artistReview')}
                  </p>
                  <span className="text-sm font-bold text-amber-600">
                    {booking.review.rating}/5
                  </span>
                </div>

                <div className="flex items-center gap-1 mb-4">
                  <StarRating rating={booking.review.rating} className="flex gap-1" />
                </div>

                {booking.review.comment && (
                  <p className="text-sm text-ink/70 leading-relaxed">
                    {booking.review.comment}
                  </p>
                )}
              </Card.Body>
            </Card>
          )}

          {/* Refund / Cancellation Info */}
          {hasRefundInfo && (
            <div className={`rounded-3xl ${refundBg} p-6`}>
              <div className="flex items-start gap-4">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${refundAccent} bg-white/60`}
                >
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <p className={`font-bold text-sm ${refundAccent}`}>
                    {refundTitle}
                  </p>
                  {refundSubtitle && (
                    <p className="text-sm text-muted mt-1">{refundSubtitle}</p>
                  )}
                  {cancellationReason && (
                    <div className="mt-3 p-3 rounded-xl bg-white/60 border border-ink/5">
                      <p className="text-[10px] uppercase tracking-widest text-muted font-semibold mb-1">
                        {t('bookings.detail.reason')}
                      </p>
                      <p className="text-sm text-dark/80 italic">
                        « {cancellationReason} »
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN — 2/5 */}
        <div className="lg:col-span-2 space-y-6">
          {/* Session Details */}
          <Card>
            <Card.Body>
              <p className="text-xs uppercase tracking-widest text-primary font-bold mb-4">
                {t('bookings.detail.sessionDetails')}
              </p>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/8 flex items-center justify-center shrink-0">
                    <CalendarDays className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-ink/50">{t('bookings.detail.date')}</p>
                    <p className="text-sm font-semibold text-ink capitalize">
                      {format(slotStart, 'EEEE d MMMM yyyy', {
                        locale: getDateLocale(),
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/8 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-ink/50">{t('bookings.detail.time')}</p>
                    <p className="text-sm font-semibold text-ink">
                      {format(slotStart, 'HH:mm', { locale: getDateLocale() })}{' '}
                      → {format(slotEnd, 'HH:mm', { locale: getDateLocale() })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                    <MusicNote className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-ink/50">{t('bookings.detail.duration')}</p>
                    <p className="text-sm font-semibold text-ink">
                      {durationHours}h
                    </p>
                  </div>
                </div>
              </div>
            </Card.Body>
          </Card>

          {/* Payment Breakdown */}
          {amount > 0 && (
            <Card>
              <Card.Body>
                <p className="text-xs uppercase tracking-widest text-primary font-bold mb-4">
                  {isHost ? t('bookings.detail.payment') : t('bookings.detail.yourPayment')}
                </p>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-ink/50">{t('bookings.detail.totalAmount')}</span>
                    <span className="font-semibold text-ink">
                      {amount.toFixed(2)} €
                    </span>
                  </div>
                  {isHost && (
                    <>
                      <div className="border-t border-ink/5" />
                      <div className="flex justify-between text-sm">
                        <span className="text-ink/50">
                          {t('bookings.detail.commission')}
                        </span>
                        <span className="text-coral font-medium">
                          -{platformFee.toFixed(2)} €
                        </span>
                      </div>
                      <div className="rounded-2xl bg-emerald-50 border border-emerald-100 px-4 py-3 flex justify-between items-center">
                        <div>
                          <p className="text-xs text-emerald-600/70">
                            {t('bookings.detail.yourEarnings')}
                          </p>
                          <p className="text-xs text-ink/50">
                            {t('bookings.detail.earningsPercent')}
                          </p>
                        </div>
                        <p className="text-lg font-bold text-emerald-600">
                          {hostEarnings.toFixed(2)} €
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </Card.Body>
            </Card>
          )}

          {/* Booking Info */}
          <Card>
            <Card.Body>
              <p className="text-xs uppercase tracking-widest text-primary font-bold mb-4">
                {t('bookings.detail.bookingInfo')}
              </p>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-ink/50">{t('bookings.detail.bookingId')}</span>
                  <span className="font-mono text-xs text-ink/60">
                    {booking.id.slice(0, 8)}
                  </span>
                </div>
                <div className="border-t border-ink/5" />
                <div className="flex justify-between text-sm">
                  <span className="text-ink/50">{t('bookings.detail.requestedOn')}</span>
                  <span className="text-ink font-medium">
                    {format(new Date(booking.createdAt), 'd MMM yyyy, HH:mm', {
                      locale: getDateLocale(),
                    })}
                  </span>
                </div>
                <div className="border-t border-ink/5" />
                <div className="flex justify-between text-sm">
                  <span className="text-ink/50">{t('bookings.detail.status')}</span>
                  <span className={`font-semibold ${status.text}`}>
                    {t(`bookings.${status.key}`)}
                  </span>
                </div>
              </div>
            </Card.Body>
          </Card>

          {/* Action Card — Host pending */}
          {booking.status === 'pending' && isHost && (
            <div className="rounded-3xl border-2 border-primary/20 bg-primary/5 p-6 space-y-4">
              <div>
                <p className="text-sm font-bold text-dark">
                  {t('bookings.detail.actionRequired')}
                </p>
                <p className="text-xs text-muted mt-1">
                  {t('bookings.detail.awaitingConfirmation')}
                </p>
              </div>
              <div className="flex gap-3">
                <Button
                  variant="accent"
                  size="md"
                  className="flex-1 rounded-xl! normal-case! tracking-normal!"
                  onClick={() => statusMutation.mutate({ status: 'confirmed' })}
                  disabled={statusMutation.isPending}
                >
                  {statusMutation.isPending ? (
                    <Spinner className="w-4 h-4" />
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      {t('bookings.detail.approve')}
                    </>
                  )}
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  className="flex-1 rounded-xl! normal-case! tracking-normal! border-coral! text-coral! hover:bg-coral/10!"
                  onClick={() => setShowDeclineConfirm(true)}
                  disabled={statusMutation.isPending}
                >
                  <CircleXmark className="w-4 h-4 mr-2" />
                  {t('bookings.detail.decline')}
                </Button>
              </div>
            </div>
          )}

          {/* Cancel Button (confirmed, upcoming) */}
          {booking.status === 'confirmed' &&
            isUpcoming &&
            booking.paymentStatus === 'succeeded' && (
              <Button
                variant="danger"
                size="lg"
                className="w-full rounded-xl! normal-case! tracking-normal!"
                onClick={() => {
                  setRefundError(null);
                  setRefundBooking(booking);
                }}
              >
                {isHost
                  ? t('bookings.detail.cancelBooking')
                  : t('bookings.detail.requestRefund')}
              </Button>
            )}

          {/* Write Review (artist, completed, no review) */}
          {isArtist && booking.canReview && (
            <Button
              variant="accent"
              size="lg"
              className="w-full rounded-xl! normal-case! tracking-normal!"
              onClick={() => setReviewBooking(booking)}
            >
              <Star className="w-4 h-4 mr-2" />
              {t('bookings.detail.writeReview')}
            </Button>
          )}
        </div>
      </div>

      {/* Refund Modal */}
      <RefundModal
        isOpen={!!refundBooking}
        onClose={() => {
          setRefundBooking(null);
          setRefundError(null);
        }}
        booking={refundBooking}
        userRole={user.role}
        onConfirm={(id, reason) => refundMutation.mutate({ id: booking.id, reason })}
        isProcessing={refundMutation.isPending}
        error={refundError}
      />

      {/* Review Modal */}
      {reviewBooking && (
        <ReviewModal
          booking={reviewBooking}
          onClose={() => setReviewBooking(null)}
          onSuccess={() => {
            setReviewBooking(null);
            queryClient.invalidateQueries({ queryKey: ['booking', bookingId] });
            queryClient.invalidateQueries({ queryKey: ['bookings'] });
          }}
        />
      )}

      <ConfirmDialog
        isOpen={showDeclineConfirm}
        onClose={() => setShowDeclineConfirm(false)}
        onConfirm={() => {
          statusMutation.mutate({ status: 'cancelled' });
          setShowDeclineConfirm(false);
        }}
        title={t('confirm.declineBooking')}
        isProcessing={statusMutation.isPending}
      />
    </section>
  );
}

export default BookingDetailPage;
