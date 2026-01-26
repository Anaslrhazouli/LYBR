import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { format, formatDistanceToNow, isToday, isTomorrow, isPast } from 'date-fns';
import { getDateLocale } from '../i18n';
import { apiClient } from '../lib/apiClient';
import { useAuth } from '../context/AuthContext';
import { Alert, Button, Card, Select } from '../components/ui';
import { MusicNote, Star, List, CalendarDays } from '../components/icons';
import ReviewModal from '../components/ReviewModal';
import RefundModal from '../components/RefundModal';
import BookingsCalendar from '../components/BookingsCalendar';

const fetchBookings = async ({ queryKey }) => {
  const [, params] = queryKey;
  const { page, status, limit } = params;
  const { data } = await apiClient.get('/bookings', {
    params: { page, limit: limit || 10, status: status || undefined },
  });
  return data;
};

// Fetch all bookings for calendar view (paginated, max 100 per request)
const fetchAllBookings = async () => {
  // Fetch first page to get total
  const { data: firstPage } = await apiClient.get('/bookings', {
    params: { page: 1, limit: 100 },
  });
  
  const allBookings = [...firstPage.data];
  const totalPages = Math.ceil(firstPage.meta.total / 100);
  
  // Fetch remaining pages if any
  if (totalPages > 1) {
    const promises = [];
    for (let page = 2; page <= totalPages; page++) {
      promises.push(
        apiClient.get('/bookings', { params: { page, limit: 100 } })
      );
    }
    const results = await Promise.all(promises);
    results.forEach(res => allBookings.push(...res.data.data));
  }
  
  return { data: allBookings, meta: firstPage.meta };
};

const statusConfig = {
  pending: { bg: 'bg-warning/15', text: 'text-warning', key: 'pending' },
  confirmed: { bg: 'bg-success/15', text: 'text-success', key: 'confirmed' },
  cancelled: { bg: 'bg-coral/15', text: 'text-coral', key: 'cancelled' },
  refunded: { bg: 'bg-blue-50 text-blue-600', text: 'text-blue-600', key: 'refunded' },
};

// Helper to format date in a friendly way
const formatSlotDate = (dateStr, t) => {
  const date = new Date(dateStr);
  if (isToday(date)) return t('bookings.today');
  if (isTomorrow(date)) return t('bookings.tomorrow');
  return format(date, 'EEE, MMM d', { locale: getDateLocale() });
};

const formatSlotTime = (start, end) => {
  return `${format(new Date(start), 'h:mm a', { locale: getDateLocale() })} → ${format(new Date(end), 'h:mm a', { locale: getDateLocale() })}`;
};

function BookingsBoard() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'calendar'
  const [filters, setFilters] = useState({ page: 1, status: '' });
  const [reviewBooking, setReviewBooking] = useState(null);
  const [refundBooking, setRefundBooking] = useState(null);
  const [refundError, setRefundError] = useState(null);
  const [processingRefundId, setProcessingRefundId] = useState(null);
  const queryClient = useQueryClient();

  // List view query (paginated)
  const { data, isLoading, isFetching, isError, error } = useQuery({
    queryKey: ['bookings', filters],
    queryFn: fetchBookings,
    keepPreviousData: true,
    enabled: viewMode === 'list',
  });

  // Calendar view query (all bookings)
  const { data: allBookingsData, isLoading: calendarLoading } = useQuery({
    queryKey: ['bookings', 'calendar'],
    queryFn: fetchAllBookings,
    enabled: viewMode === 'calendar',
  });

  const bookings = data?.data ?? [];
  const meta = data?.meta;

  const statusMutation = useMutation({
    mutationFn: ({ bookingId, status }) =>
      apiClient.patch(`/bookings/${bookingId}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['studio'] });
    },
  });

  const refundMutation = useMutation({
    mutationFn: (bookingId) => apiClient.post('/payments/refund', { bookingId }),
    onMutate: (bookingId) => {
      setRefundError(null);
      setProcessingRefundId(bookingId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['payments', 'history'] });
      setRefundBooking(null);
    },
    onError: (err) => {
      setRefundError(
        err?.response?.data?.message || err?.message || t('common.error'),
      );
    },
    onSettled: () => {
      setProcessingRefundId(null);
    },
  });

  return (
    <section className="animate-fade-up space-y-10">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-primary font-semibold">
            {user.role === 'artist' ? t('bookings.mySessions') : t('bookings.incomingRequests')}
          </p>
          <h1 className="font-display text-4xl text-dark">{t('bookings.title')}</h1>
          <p className="text-sm text-muted mt-1">
            {user.role === 'artist'
              ? t('bookings.artistDescription')
              : t('bookings.hostDescription')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* View Mode Toggle */}
          <div className="flex items-center rounded-xl border-2 border-dark/10 bg-surface-raised p-1">
            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                viewMode === 'list'
                  ? 'bg-dark text-white shadow-sm'
                  : 'text-muted hover:text-dark'
              }`}
            >
              <List className="w-4 h-4" />
              {t('bookings.listView')}
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                viewMode === 'calendar'
                  ? 'bg-dark text-white shadow-sm'
                  : 'text-muted hover:text-dark'
              }`}
            >
              <CalendarDays className="w-4 h-4" />
              {t('bookings.calendarView')}
            </button>
          </div>
          
          {/* Status Filter (only for list view) */}
          {viewMode === 'list' && (
            <Select
              value={filters.status}
              onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value, page: 1 }))}
              className="w-40"
            >
              <option value="">{t('bookings.allStatus')}</option>
              <option value="pending">{t('bookings.pending')}</option>
              <option value="confirmed">{t('bookings.confirmed')}</option>
              <option value="cancelled">{t('bookings.cancelled')}</option>
              <option value="refunded">{t('bookings.refunded', 'Refunded')}</option>
            </Select>
          )}
        </div>
      </header>

      {/* Calendar View */}
      {viewMode === 'calendar' && (
        calendarLoading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-muted">
            <span className="text-xs uppercase tracking-widest animate-pulse">
              {t('bookings.loadingBookings')}
            </span>
          </div>
        ) : (
          <BookingsCalendar 
            bookings={allBookingsData?.data || []} 
            userRole={user.role}
            onBookingClick={(booking) => {
              // Could open a modal or navigate to booking details
              console.log('Booking clicked:', booking);
            }}
          />
        )
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <>
      {/* Bookings list */}
      <Card className="overflow-hidden">
        {isFetching && !isLoading && (
          <div className="h-1 w-full animate-pulse bg-linear-to-r from-primary via-dark to-primary" />
        )}

        {isLoading && (
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-muted">
            <span className="text-xs uppercase tracking-widest animate-pulse">
              {t('bookings.loadingBookings')}
            </span>
          </div>
        )}

        {isError && !isLoading && (
          <div className="p-6 space-y-4">
            <Alert variant="error">
              {t('bookings.unableToLoad')} —{' '}
              {error?.response?.data?.message || error?.message || t('common.tryAgain')}
            </Alert>
            <Button
              variant="secondary"
              onClick={() => queryClient.invalidateQueries({ queryKey: ['bookings', filters] })}
            >
              {t('bookings.retry')}
            </Button>
          </div>
        )}

        {!isLoading && !isError && (
          <ul className="divide-y divide-ink/5">
            {bookings.map((booking) => {
              const status = statusConfig[booking.status] || statusConfig.pending;
              const slotStart = new Date(booking.slotStart);
              const isUpcoming = !isPast(slotStart);

              return (
                <li
                  key={booking.id}
                  className="px-6 py-5 hover:bg-surface transition-colors"
                >
                  <div className="flex items-start gap-4">
                    {/* Studio Image */}
                    {booking.studio && (
                      <div className="hidden sm:block w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-peach/20">
                        {booking.studio.images?.[0] ? (
                          <img
                            src={booking.studio.images[0]}
                            alt={booking.studio.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <MusicNote className="text-coral/60 text-2xl" />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Main content */}
                    <div className="flex-1 flex flex-wrap items-start justify-between gap-4">
                      {/* Left: Info */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-3 flex-wrap">
                          <h3 className="text-lg font-semibold text-ink">
                            {booking.studio?.name ?? 'Studio'}
                          </h3>
                          <span
                            className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full ${status.bg} ${status.text}`}
                          >
                            {t(`bookings.${status.key}`)}
                          </span>
                          {/* Reviewed Badge */}
                          {user.role === 'artist' && booking.review && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-warning/15 text-warning">
                              <Star className="w-3 h-3" />
                              {booking.review.rating}/5 {t('bookings.reviewed')}
                            </span>
                          )}
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                          <span className={`font-medium ${isUpcoming ? 'text-ink' : 'text-muted'}`}>
                            {formatSlotDate(booking.slotStart, t)}
                          </span>
                          <span className="text-muted">
                            {formatSlotTime(booking.slotStart, booking.slotEnd)}
                          </span>
                        </div>

                        <p className="text-xs text-muted/80">
                          {user.role === 'host' ? (
                            <>
                              <span className="text-ink font-medium">{booking.artist?.name ?? 'Artist'}</span>
                              {' '}{t('bookings.requested')}{' '}
                              {formatDistanceToNow(new Date(booking.createdAt || booking.slotStart), { addSuffix: true, locale: getDateLocale() })}
                            </>
                          ) : (
                            booking.status === 'pending' 
                              ? t('bookings.awaitingConfirmation')
                              : booking.status === 'confirmed'
                              ? isUpcoming 
                                ? t('bookings.youreBooked')
                                : booking.review 
                                  ? t('bookings.thanksFeedback')
                                  : t('bookings.sessionComplete')
                              : t('bookings.bookingCancelled')
                          )}
                        </p>
                      </div>

                      {/* Right: Actions */}
                      {/* Refund/Cancel button for paid bookings - only before session date */}
                      {booking.paymentStatus === 'succeeded' && 
                       booking.status === 'confirmed' && 
                       new Date(booking.slotStart) > new Date() && (
                        <Button
                          size="sm"
                          variant={user.role === 'host' ? 'danger' : 'secondary'}
                          onClick={() => {
                            setRefundError(null);
                            setRefundBooking(booking);
                          }}
                          disabled={refundMutation.isPending && processingRefundId === booking.id}
                          className="shrink-0"
                        >
                          {refundMutation.isPending && processingRefundId === booking.id
                            ? t('payment.processing')
                            : user.role === 'host'
                              ? t('payment.refund.cancelBooking')
                              : t('payment.refund.title')}
                        </Button>
                      )}

                      {/* Artist: Write Review button */}
                      {user.role === 'artist' && booking.canReview && (
                        <Button
                          size="sm"
                          variant="accent"
                          onClick={() => setReviewBooking(booking)}
                          className="shrink-0"
                        >
                          <Star className="w-4 h-4 mr-1.5" />
                          {t('bookings.writeReview')}
                        </Button>
                      )}

                      {/* Host: Approve/Decline buttons */}
                      {user.role === 'host' && booking.status === 'pending' && (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="accent"
                            onClick={() =>
                              statusMutation.mutate({ bookingId: booking.id, status: 'confirmed' })
                            }
                            disabled={statusMutation.isPending}
                          >
                            {t('bookings.approve')}
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            className="border-coral text-coral hover:bg-coral/10"
                            onClick={() =>
                              statusMutation.mutate({ bookingId: booking.id, status: 'cancelled' })
                            }
                            disabled={statusMutation.isPending}
                          >
                            {t('bookings.decline')}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
            {!bookings.length && (
              <li className="py-20 text-center">
                <p className="text-muted mb-2">{t('bookings.noBookings')}</p>
                {user.role === 'artist' && (
                  <a href="/discover" className="text-coral underline underline-offset-4 text-sm">
                    {t('discover.discoverStudios')}
                  </a>
                )}
              </li>
            )}
          </ul>
        )}
      </Card>

      {/* Pagination */}
      {meta && (
        <div className="flex items-center justify-end gap-4">
          <Button
            variant="ghost"
            size="sm"
            disabled={filters.page === 1}
            onClick={() => setFilters((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
          >
            ← {t('bookings.prev')}
          </Button>
          <span className="text-sm text-muted">
            {t('bookings.page')} {filters.page} / {Math.max(1, Math.ceil(meta.total / meta.limit))}
          </span>
          <Button
            variant="ghost"
            size="sm"
            disabled={!meta.hasNextPage}
            onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
          >
            {t('bookings.next')} →
          </Button>
        </div>
      )}
        </>
      )}

      {/* Review Modal */}
      <ReviewModal
        isOpen={!!reviewBooking}
        onClose={() => setReviewBooking(null)}
        booking={reviewBooking}
      />

      {/* Refund Modal */}
      <RefundModal
        isOpen={!!refundBooking}
        onClose={() => {
          setRefundBooking(null);
          setRefundError(null);
        }}
        booking={refundBooking}
        userRole={user.role}
        onConfirm={(bookingId) => refundMutation.mutate(bookingId)}
        isProcessing={refundMutation.isPending}
        error={refundError}
      />
    </section>
  );
}

export default BookingsBoard;
