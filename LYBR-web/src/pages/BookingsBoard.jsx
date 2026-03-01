import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { format, formatDistanceToNow, isToday, isTomorrow, isPast } from 'date-fns';
import { getDateLocale } from '../i18n';
import { apiClient } from '../lib/apiClient';
import { useAuth } from '../context/AuthContext';
import { Alert, Button, Select, ConfirmDialog } from '../components/ui';
import { MusicNote, Star, List, CalendarDays, User as UserIcon, Clock } from '../components/icons';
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
  confirmed: { bg: 'bg-[#65ac4347]', text: 'text-green-500', key: 'confirmed' },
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
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'calendar'
  const [filters, setFilters] = useState({ page: 1, status: '' });
  const [reviewBooking, setReviewBooking] = useState(null);
  const [refundBooking, setRefundBooking] = useState(null);
  const [refundError, setRefundError] = useState(null);
  const [processingRefundId, setProcessingRefundId] = useState(null);
  const [confirmDeclineId, setConfirmDeclineId] = useState(null);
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
    mutationFn: ({ bookingId, reason }) => apiClient.post('/payments/refund', { bookingId, ...(reason && { reason }) }),
    onMutate: ({ bookingId }) => {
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
          <p className="text-xs uppercase tracking-widest text-accent font-semibold">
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
          <div className="flex items-center rounded-xl border-2 border-primary/10 bg-surface-raised p-1">
            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                viewMode === 'list'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-muted hover:text-primary'
              }`}
            >
              <List className="w-4 h-4" />
              {t('bookings.listView')}
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                viewMode === 'calendar'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-muted hover:text-primary'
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
      {isFetching && !isLoading && (
        <div className="h-1 w-full animate-pulse bg-linear-to-r from-accent via-primary to-accent rounded-full" />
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

      {!isLoading && !isError && (() => {
        const upcomingBookings = bookings.filter(b => !isPast(new Date(b.slotStart)));
        const pastBookings = bookings.filter(b => isPast(new Date(b.slotStart)));

        const renderBookingCard = (booking) => {
          const status = statusConfig[booking.status] || statusConfig.pending;
          const slotStart = new Date(booking.slotStart);
          const isUpcoming = !isPast(slotStart);

          return (
            <div
              key={booking.id}
              onClick={() => navigate(`/bookings/${booking.id}`)}
              className="group bg-white rounded-2xl border-2 border-ink/5 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/8 transition-all duration-300 overflow-hidden cursor-pointer"
            >
              {/* Card Header: Studio Image Banner */}
              <div className="relative h-32 bg-linear-to-br from-primary/5 to-accent/5 overflow-hidden">
                {booking.studio?.images?.[0] ? (
                  <img
                    src={booking.studio.images[0]}
                    alt={booking.studio.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <MusicNote className="text-dark/10 text-4xl" />
                  </div>
                )}
                {/* Status Badge overlay */}
                <span
                  className={`absolute top-3 right-3 text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full backdrop-blur-sm ${status.bg} ${status.text}`}
                >
                  {t(`bookings.${status.key}`)}
                </span>
                {/* Reviewed Badge overlay */}
                {booking.review && (
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-warning/90 text-white backdrop-blur-sm">
                    <Star className="w-3 h-3" />
                    {booking.review.rating}/5
                  </span>
                )}
              </div>

              {/* Card Body */}
              <div className="p-4 space-y-3">
                {/* Studio name + date */}
                <div>
                  <h3 className="text-base font-bold text-ink leading-tight truncate">
                    {booking.studio?.name ?? 'Studio'}
                  </h3>
                  <div className="flex items-center gap-2 mt-1 text-sm">
                    <Clock className="w-3.5 h-3.5 text-accent" />
                    <span className={`font-medium ${isUpcoming ? 'text-ink' : 'text-muted'}`}>
                      {formatSlotDate(booking.slotStart, t)}
                    </span>
                    <span className="text-muted text-xs">
                      {formatSlotTime(booking.slotStart, booking.slotEnd)}
                    </span>
                  </div>
                </div>

                {/* Artist info (for host view) */}
                {user.role === 'host' && (
                  <div className="flex items-center gap-3 py-2.5 px-3 rounded-xl bg-primary/5 border border-primary/10">
                    <div className="w-9 h-9 rounded-full overflow-hidden shrink-0 bg-dark/10 ring-2 ring-white">
                      {booking.artist?.avatarUrl ? (
                        <img
                          src={booking.artist.avatarUrl}
                          alt={booking.artist.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-linear-to-br from-accent/20 to-primary/20">
                          <UserIcon className="text-dark/40 text-xs" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">
                        {booking.artist?.name ?? 'Artist'}
                      </p>
                      <p className="text-[11px] text-muted">
                        {t('bookings.requested')}{' '}
                        {formatDistanceToNow(new Date(booking.createdAt || booking.slotStart), { addSuffix: true, locale: getDateLocale() })}
                      </p>
                    </div>
                  </div>
                )}

                {/* Artist view subtitle */}
                {user.role === 'artist' && (
                  <p className="text-xs text-muted">
                    {booking.status === 'pending' 
                      ? t('bookings.awaitingConfirmation')
                      : booking.status === 'confirmed'
                      ? isUpcoming 
                        ? t('bookings.youreBooked')
                        : booking.review 
                          ? t('bookings.thanksFeedback')
                          : t('bookings.sessionComplete')
                      : t('bookings.bookingCancelled')}
                  </p>
                )}

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                  {/* Refund/Cancel button */}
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
                      className="rounded-lg! text-xs!"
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
                      className="rounded-lg! text-xs!"
                    >
                      <Star className="w-3.5 h-3.5 mr-1" />
                      {t('bookings.writeReview')}
                    </Button>
                  )}

                  {/* Host: Approve/Decline buttons */}
                  {user.role === 'host' && booking.status === 'pending' && (
                    <>
                      <Button
                        size="sm"
                        variant="accent"
                        onClick={() =>
                          statusMutation.mutate({ bookingId: booking.id, status: 'confirmed' })
                        }
                        disabled={statusMutation.isPending}
                        className="rounded-lg! text-xs! flex-1"
                      >
                        {t('bookings.approve')}
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="border-coral text-coral hover:bg-coral/10 rounded-lg! text-xs! flex-1"
                        onClick={() => setConfirmDeclineId(booking.id)}
                        disabled={statusMutation.isPending}
                      >
                        {t('bookings.decline')}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        };

        return (
          <div className="space-y-10">
            {/* Upcoming Bookings */}
            <div>
              <div className="flex items-center gap-3 mb-5">
                <div className="w-2.5 h-2.5 rounded-full bg-accent animate-pulse" />
                <h2 className="text-lg font-bold text-primary uppercase tracking-wide">
                  {t('bookings.upcomingBookings')}
                </h2>
                {upcomingBookings.length > 0 && (
                  <span className="text-xs font-bold text-white bg-accent px-2.5 py-0.5 rounded-full">
                    {upcomingBookings.length}
                  </span>
                )}
              </div>
              {upcomingBookings.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {upcomingBookings.map(renderBookingCard)}
                </div>
              ) : (
                <div className="py-12 text-center rounded-2xl border-2 border-dashed border-ink/10 bg-surface/50">
                  <p className="text-muted text-sm">{t('bookings.noUpcomingBookings')}</p>
                  {user.role === 'artist' && (
                    <a href="/discover" className="text-accent underline underline-offset-4 text-sm mt-2 inline-block">
                      {t('discover.discoverStudios')}
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Past Bookings */}
            <div>
              <div className="flex items-center gap-3 mb-5">
                <div className="w-2 h-2 rounded-full bg-muted/40" />
                <h2 className="text-lg font-bold text-muted uppercase tracking-wide">
                  {t('bookings.pastBookings')}
                </h2>
                {pastBookings.length > 0 && (
                  <span className="text-xs font-bold text-muted/80 bg-ink/5 px-2 py-0.5 rounded-full">
                    {pastBookings.length}
                  </span>
                )}
              </div>
              {pastBookings.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pastBookings.map((b) => (
                    <div key={b.id} className="opacity-75 hover:opacity-100 transition-opacity">
                      {renderBookingCard(b)}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center rounded-2xl border-2 border-dashed border-ink/10 bg-surface/50">
                  <p className="text-muted text-sm">{t('bookings.noPastBookings')}</p>
                </div>
              )}
            </div>
          </div>
        );
      })()}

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
        onConfirm={(bookingId, reason) => refundMutation.mutate({ bookingId, reason })}
        isProcessing={refundMutation.isPending}
        error={refundError}
      />

      <ConfirmDialog
        isOpen={!!confirmDeclineId}
        onClose={() => setConfirmDeclineId(null)}
        onConfirm={() => {
          statusMutation.mutate({ bookingId: confirmDeclineId, status: 'cancelled' });
          setConfirmDeclineId(null);
        }}
        title={t('confirm.declineBooking')}
        isProcessing={statusMutation.isPending}
      />
    </section>
  );
}

export default BookingsBoard;
