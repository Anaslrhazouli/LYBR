import { useMemo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format, isSameDay, parseISO, addDays } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { getDateLocale } from '../i18n';
import { apiClient } from '../lib/apiClient';
import { useAuth } from '../context/AuthContext';
import { Button, Card, Alert, Input, Select, ConfirmDialog } from '../components/ui';
import { MusicNote, Star, StarOutline, StarRating, Pen, Share, Heart, LocationDot, User, Xmark, ChevronLeft, ChevronRight, ChevronDown, CalendarDays, Clock } from '../components/icons';
import BookingWithPaymentModal from '../components/BookingWithPaymentModal';
import EquipmentDisplay from '../components/EquipmentDisplay';
import MiniStudioMap from '../components/map/MiniStudioMap';

const fetchStudio = async (studioId) => {
  const { data } = await apiClient.get(`/studios/${studioId}`);
  return data;
};

function StudioDetailPage() {
  const { studioId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const [feedback, setFeedback] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const { data: studio, isLoading, isError } = useQuery({
    queryKey: ['studio', studioId],
    queryFn: () => fetchStudio(studioId),
    enabled: Boolean(studioId),
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4 text-muted">
        <span className="font-display text-2xl text-dark">LYBR</span>
        <span className="text-xs uppercase tracking-widest animate-pulse">{t('studio.loadingStudio')}</span>
      </div>
    );
  }

  if (isError || !studio) {
    return (
      <section className="animate-fade-up py-24 text-center space-y-4">
        <h2 className="font-display text-3xl text-dark">{t('studio.notFound')}</h2>
        <Link to="/discover" className="text-primary underline underline-offset-4">
          {t('studio.backToDiscover')}
        </Link>
      </section>
    );
  }

  const isHostOwner = user?.role === 'host' && studio.hostId === user?.id;

  const heroImage = studio.images?.[0] ?? null;
  const galleryImages = studio.images?.slice(1) ?? [];

  return (
    <section className="animate-fade-up space-y-10">
      {/* Hero - Full width image */}
      <div className="relative rounded-3xl overflow-hidden border border-dark/10 shadow-lg">
        {heroImage ? (
          <img
            src={heroImage}
            alt={studio.name}
            className="w-full h-[400px] md:h-[500px] object-cover cursor-pointer"
            onClick={() => setLightboxIndex(0)}
          />
        ) : (
          <div className="w-full h-[400px] md:h-[500px] bg-light flex items-center justify-center">
            <MusicNote className="text-primary/40 text-6xl" />
          </div>
        )}

        {/* Hero Action Buttons */}
        <div className="absolute top-6 left-6 z-20 flex gap-3">
          {isHostOwner && (
            <button 
              onClick={() => navigate(`/studios/${studioId}/edit`)}
              className="w-10 h-10 rounded-xl bg-white/90 backdrop-blur-sm border border-dark/10 flex items-center justify-center hover:bg-white transition-colors group"
              title={t('studio.editStudio')}
            >
              <Pen className="w-5 h-5 text-dark group-hover:text-primary transition-colors" />
            </button>
          )}
          <button className="w-10 h-10 rounded-xl bg-white/90 backdrop-blur-sm border border-dark/10 flex items-center justify-center hover:bg-white transition-colors">
            <Share className="w-5 h-5 text-dark" />
          </button>
          <button
            className="w-10 h-10 rounded-xl bg-dark/10 backdrop-blur-sm border border-dark/10 flex items-center justify-center cursor-not-allowed opacity-60"
            disabled
            title={t('common.comingSoon')}
          >
            <Heart className="w-5 h-5 text-muted" />
          </button>
        </div>

        {/* Studio name overlay at bottom */}
        <div className="absolute bottom-0 left-0 right-0 p-8 md:p-12 bg-linear-to-t from-black/60 to-transparent">
          <h1 className="font-display text-4xl md:text-5xl text-white uppercase tracking-wide drop-shadow-lg">
            {studio.name}
          </h1>
        </div>
      </div>

      {feedback && (
        <Alert variant={feedback.type === 'success' ? 'success' : 'error'}>{feedback.message}</Alert>
      )}

      {/* Main content: Details + Booking Widget */}
      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr] items-start">
        {/* Left: Studio Info */}
        <div className="space-y-8">
          {/* Studio info bar: Host + Location + Rating */}
          <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr_auto] gap-3">
            {/* Host card */}
            <div className="flex items-center gap-3 px-4 py-3.5 rounded-xl bg-white border border-dark/8 shadow-sm">
              <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 ring-2 ring-primary/15">
                {studio.host?.avatarUrl ? (
                  <img
                    src={studio.host.avatarUrl}
                    alt={studio.host.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-linear-to-br from-accent to-primary flex items-center justify-center">
                    <span className="text-sm font-bold text-white uppercase">
                      {(studio.host?.name ?? 'H').charAt(0)}
                    </span>
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-muted uppercase tracking-wider leading-tight">{t('studio.hostedBy')}</p>
                <p className="text-sm font-semibold text-dark truncate">{studio.host?.name ?? 'Unknown'}</p>
              </div>
            </div>

            {/* Location */}
            {studio.address?.city ? (
              <div className="flex items-center gap-3 px-4 py-3.5 rounded-xl bg-white border border-dark/8 shadow-sm">
                <div className="w-10 h-10 rounded-full bg-primary/8 flex items-center justify-center shrink-0">
                  <LocationDot className="w-4 h-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] text-muted uppercase tracking-wider leading-tight">{t('studio.location')}</p>
                  <p className="text-sm font-semibold text-dark truncate">
                    {studio.address.street ? `${studio.address.street}, ${studio.address.city}` : studio.address.city}
                  </p>
                </div>
              </div>
            ) : <div />}

            {/* Rating */}
            {studio.reviews?.length > 0 ? (
              <div className="flex items-center gap-3 px-4 py-3.5 rounded-xl bg-white border border-dark/8 shadow-sm">
                <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                  <Star className="w-4 h-4 text-accent" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] text-muted uppercase tracking-wider leading-tight">{t('studio.rating', 'Rating')}</p>
                  <p className="text-sm font-semibold text-dark">
                    {(studio.reviews?.reduce((sum, r) => sum + r.rating, 0) / (studio.reviews?.length || 1)).toFixed(1)}
                    <span className="text-xs text-muted font-normal ml-1">({studio.reviews?.length ?? 0})</span>
                  </p>
                </div>
              </div>
            ) : <div />}
          </div>

          {/* Description */}
          {(studio.description || galleryImages.length > 0) && (
            <Card>
              <Card.Header>
                <h2 className="font-display text-2xl text-dark">{t('studio.details')}</h2>
              </Card.Header>
              <Card.Body className="space-y-6">
                {studio.description && (
                  <p className="text-muted leading-relaxed">{studio.description}</p>
                )}
                {galleryImages.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-xs uppercase tracking-widest text-muted">{t('studio.gallery')}</p>
                    <div className="grid gap-4 md:grid-cols-3">
                      {galleryImages.map((image, index) => (
                        <div
                          key={image}
                          className="rounded-2xl overflow-hidden border border-dark/5 shadow-sm cursor-pointer"
                          onClick={() => setLightboxIndex(index + 1)}
                        >
                          <img
                            src={image}
                            alt={`${studio.name} image ${index + 2}`}
                            className="w-full h-32 md:h-40 object-cover"
                            loading="lazy"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card.Body>
            </Card>
          )}

          {/* Location Map */}
          {studio.location && (
            <div className="space-y-3">
              <div>
                <p className="text-xs uppercase tracking-widest text-primary">{t('studio.location')}</p>
                <h2 className="font-display text-2xl text-dark">{t('studio.whereToFind')}</h2>
              </div>
              <MiniStudioMap
                studio={studio}
                onClick={() => navigate(`/map?studio=${studio.id}`)}
              />
              {studio.address?.city && (
                <p className="text-xs text-muted flex items-center gap-1.5">
                  <LocationDot className="w-3 h-3" />
                  {studio.address.street ? `${studio.address.street}, ${studio.address.city}` : studio.address.city}
                </p>
              )}
            </div>
          )}

          {/* Equipment & Amenities */}
          {studio.equipments?.length > 0 && (
            <EquipmentDisplay equipments={studio.equipments} />
          )}

          {/* Reviews Section */}
          <ReviewsSection reviews={studio.reviews} isHostOwner={isHostOwner} />
        </div>

        {/* Right: Booking Widget (for artists) or Quick Info (for hosts) */}
        {user.role === 'artist' ? (
          <BookingWidget
            studio={studio}
            studioId={studioId}
            onFeedback={setFeedback}
          />
        ) : (
          <Card className="sticky top-6 border-2 border-primary/20">
            <Card.Body className="p-6 space-y-4">
              <div className="flex items-baseline">
                <span className="text-2xl font-bold text-accent">{studio.priceHour}€</span>
                <span className="text-sm text-muted">{t('studio.perHour')}</span>
              </div>
              <p className="text-sm text-muted">
                {isHostOwner ? t('studio.yourStudioManage') : t('studio.loginToBook')}
              </p>
            </Card.Body>
          </Card>
        )}
      </div>

      {/* Host tools */}
      {isHostOwner && <SlotManager studioId={studioId} />}

      {/* Image Lightbox Modal */}
      {lightboxIndex !== null && studio.images?.length > 0 && (
        <ImageLightbox
          images={studio.images}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigate={setLightboxIndex}
        />
      )}
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   REVIEWS SECTION - Expandable review list with rating breakdown
   ───────────────────────────────────────────────────────────────────────────── */
const REVIEWS_PREVIEW_COUNT = 4;

function ReviewsSection({ reviews, isHostOwner }) {
  const { t } = useTranslation();
  const [showAll, setShowAll] = useState(false);

  const avgRating = reviews?.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  const ratingCounts = useMemo(() => {
    if (!reviews?.length) return [0, 0, 0, 0, 0];
    const counts = [0, 0, 0, 0, 0];
    reviews.forEach((r) => { counts[r.rating - 1]++; });
    return counts;
  }, [reviews]);

  const displayedReviews = showAll ? reviews : reviews?.slice(0, REVIEWS_PREVIEW_COUNT);
  const hasMore = (reviews?.length ?? 0) > REVIEWS_PREVIEW_COUNT;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-primary">{t('studio.whatArtistsSay')}</p>
        <h2 className="font-display text-2xl text-dark">{t('studio.reviews')}</h2>
      </div>

      {reviews?.length ? (
        <>
          {/* Rating summary */}
          <div className="flex items-center gap-8 px-6 py-5 rounded-2xl bg-white shadow-sm">
            {/* Big average number */}
            <div className="text-center shrink-0">
              <p className="text-4xl font-bold text-dark leading-none">{avgRating.toFixed(1)}</p>
              <div className="flex items-center gap-0.5 mt-2 justify-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  star <= Math.round(avgRating)
                    ? <Star key={star} className="w-3.5 h-3.5 text-warning" />
                    : <StarOutline key={star} className="w-3.5 h-3.5 text-dark/15" />
                ))}
              </div>
              <p className="text-xs text-muted mt-1">
                {reviews.length} {reviews.length === 1 ? t('studio.review') : t('studio.reviewsCount')}
              </p>
            </div>

            {/* Rating bars */}
            <div className="flex-1 space-y-1.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = ratingCounts[star - 1];
                const pct = reviews.length ? (count / reviews.length) * 100 : 0;
                return (
                  <div key={star} className="flex items-center gap-2">
                    <span className="text-xs text-muted w-3 text-right">{star}</span>
                    <div className="flex-1 h-2 rounded-full bg-dark/5 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-warning transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs text-muted w-5">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Review cards */}
          <div className="space-y-4">
            {displayedReviews.map((review) => (
              <article key={review.id} className="flex gap-4 p-5 rounded-2xl bg-white shadow-sm">
                {/* Avatar */}
                <div className="w-11 h-11 rounded-full shrink-0 overflow-hidden ring-2 ring-dark/5">
                  {review.reviewer?.avatarUrl ? (
                    <img
                      src={review.reviewer.avatarUrl}
                      alt={review.reviewer.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-linear-to-br from-accent to-primary flex items-center justify-center">
                      <span className="text-sm font-bold text-white uppercase">
                        {(review.reviewer?.name ?? 'A').charAt(0)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-semibold text-dark text-sm truncate">
                      {review.reviewer?.name ?? 'Anonymous'}
                    </span>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {[1, 2, 3, 4, 5].map((star) => (
                        star <= review.rating
                          ? <Star key={star} className="w-3.5 h-3.5 text-warning" />
                          : <StarOutline key={star} className="w-3.5 h-3.5 text-dark/15" />
                      ))}
                    </div>
                  </div>
                  {review.comment && (
                    <p className="text-sm text-muted leading-relaxed">{review.comment}</p>
                  )}
                </div>
              </article>
            ))}
          </div>

          {/* View all / Show less toggle */}
          {hasMore && (
            <button
              onClick={() => setShowAll((prev) => !prev)}
              className="flex items-center gap-2 mx-auto px-5 py-2.5 rounded-full text-sm font-medium text-primary bg-primary/5 hover:bg-primary/10 transition-colors"
            >
              {showAll
                ? t('studio.showLessReviews', 'Show less')
                : t('studio.viewAllReviews', `View all ${reviews.length} reviews`).replace('{count}', reviews.length)}
              <ChevronDown className={`w-4 h-4 transition-transform ${showAll ? 'rotate-180' : ''}`} />
            </button>
          )}
        </>
      ) : (
        <div className="py-10 text-center rounded-2xl bg-white shadow-sm">
          <StarOutline className="w-10 h-10 text-dark/15 mx-auto mb-3" />
          <p className="text-muted font-medium">{t('studio.noReviews')}</p>
          <p className="text-xs text-muted/70 mt-1">{isHostOwner ? t('studio.noReviewsHost') : t('studio.firstReview')}</p>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   IMAGE LIGHTBOX - Full-screen gallery with arrow & thumbnail navigation
   ───────────────────────────────────────────────────────────────────────────── */
function ImageLightbox({ images, currentIndex, onClose, onNavigate }) {
  const handlePrev = () => {
    onNavigate(currentIndex === 0 ? images.length - 1 : currentIndex - 1);
  };

  const handleNext = () => {
    onNavigate(currentIndex === images.length - 1 ? 0 : currentIndex + 1);
  };

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex]);

  const modalContent = (
    <div className="fixed inset-0 z-9999">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-dark/90 backdrop-blur-md"
        onClick={onClose}
        style={{ animation: 'modalFadeIn 200ms ease-out' }}
      />

      {/* Close Button - Fixed top right */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-dark/80 hover:bg-dark flex items-center justify-center transition-colors border border-white/10"
      >
        <Xmark className="w-5 h-5 text-white" />
      </button>

      {/* Modal Content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center p-4 pointer-events-none">
        <div
          className="relative flex flex-col items-center justify-center w-full max-w-4xl pointer-events-auto"
          style={{ animation: 'modalSlideUp 350ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        >

          {/* Main Image */}
          <div className="relative w-full flex items-center justify-center">
            <img
              src={images[currentIndex]}
              alt={`Image ${currentIndex + 1}`}
              className="max-h-[75vh] max-w-[90vw] object-contain rounded-2xl shadow-2xl border border-white/10"
            />

            {/* Navigation Arrows */}
            {images.length > 1 && (
              <>
                <button
                  onClick={handlePrev}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-dark/60 hover:bg-dark/80 flex items-center justify-center transition-colors border border-white/10"
                >
                  <ChevronLeft className="w-5 h-5 text-white" />
                </button>
                <button
                  onClick={handleNext}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-dark/60 hover:bg-dark/80 flex items-center justify-center transition-colors border border-white/10"
                >
                  <ChevronRight className="w-5 h-5 text-white" />
                </button>
              </>
            )}
          </div>

          {/* Thumbnail Strip */}
          {images.length > 1 && (
            <div className="flex gap-3 mt-4 justify-center flex-wrap">
              {images.map((image, index) => (
                <button
                  key={image}
                  onClick={() => onNavigate(index)}
                  className={`shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${
                    index === currentIndex
                      ? 'border-primary ring-2 ring-primary/50 scale-105'
                      : 'border-white/20 opacity-50 hover:opacity-100'
                  }`}
                >
                  <img
                    src={image}
                    alt={`Thumbnail ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Image Counter */}
          <p className="text-white/50 text-xs mt-3 tracking-widest uppercase">
            {currentIndex + 1} - {images.length}
          </p>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

/* ─────────────────────────────────────────────────────────────────────────────
   BOOKING WIDGET - The new booking interface with flexible time selection
   ───────────────────────────────────────────────────────────────────────────── */
function BookingWidget({ studio, studioId, onFeedback }) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [showModal, setShowModal] = useState(false);

  // Get available slots (not booked)
  const availableSlots = useMemo(() => {
    if (!studio?.slots) return [];
    return studio.slots
      .filter((slot) => !slot.isBooked)
      .sort((a, b) => new Date(a.start) - new Date(b.start));
  }, [studio]);

  // Extract unique dates from available slots
  const availableDates = useMemo(() => {
    const dateSet = new Set();
    availableSlots.forEach((slot) => {
      const dateKey = format(new Date(slot.start), 'yyyy-MM-dd');
      dateSet.add(dateKey);
    });
    return Array.from(dateSet).sort();
  }, [availableSlots]);

  // Get slots for the selected date
  const slotsForDate = useMemo(() => {
    if (!selectedDate) return [];
    return availableSlots.filter((slot) =>
      isSameDay(new Date(slot.start), parseISO(selectedDate))
    );
  }, [availableSlots, selectedDate]);

  // Reset slot when date changes
  const handleDateChange = (e) => {
    setSelectedDate(e.target.value);
    setSelectedSlot(null);
  };

  // Open modal when selecting a slot
  const handleSlotSelect = (slot) => {
    setSelectedSlot(slot);
    setShowModal(true);
  };

  // Handle successful booking + payment
  const handleBookingSuccess = () => {
    onFeedback({ type: 'success', message: t('payment.successMessage') });
    queryClient.invalidateQueries({ queryKey: ['studio', studioId] });
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
    setSelectedDate('');
    setSelectedSlot(null);
    setShowModal(false);
  };

  const handleModalClose = () => {
    setShowModal(false);
    setSelectedSlot(null);
  };

  return (
    <>
      <Card className="sticky top-6 border-2 border-dark/10 shadow-xl overflow-hidden">
        <Card.Body className="p-0">
          {/* Price Header */}
          <div className="px-6 py-5 border-b border-dark/5">
            <div className="flex items-baseline">
              <span className="text-3xl font-bold text-accent">{studio.priceHour}€</span>
              <span className="text-sm text-muted">{t('studio.perHour')}</span>
            </div>
            <p className="text-xs text-muted mt-1">{t('booking.chooseHoursFreely')}</p>
          </div>

          <div className="p-6 space-y-5">
            {/* Date Selection */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-dark">
                <CalendarDays className="w-4 h-4 text-primary" />
                {t('booking.selectDate')}
              </label>
              <Select
                value={selectedDate}
                onChange={handleDateChange}
                className="border-2"
              >
                <option value="">{t('booking.chooseDate')}</option>
                {availableDates.map((dateStr) => (
                  <option key={dateStr} value={dateStr}>
                    {format(parseISO(dateStr), 'EEE, MMM d, yyyy', { locale: getDateLocale() })}
                  </option>
                ))}
              </Select>
              {availableDates.length === 0 && (
                <p className="text-xs text-muted">{t('booking.noAvailableDates')}</p>
              )}
            </div>

            {/* Time Slots - Show available windows */}
            {selectedDate && slotsForDate.length > 0 && (
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-dark">
                  <Clock className="w-4 h-4 text-primary" />
                  {t('booking.availableWindows')}
                </label>
                <div className="space-y-2">
                  {slotsForDate.map((slot) => {
                    const start = new Date(slot.start);
                    const end = new Date(slot.end);
                    const durationHours = (end - start) / (1000 * 60 * 60);
                    
                    return (
                      <button
                        key={slot.id}
                        onClick={() => handleSlotSelect(slot)}
                        className="w-full flex items-center justify-between p-4 rounded-xl border-2 border-dark/10 hover:border-primary/50 hover:bg-primary/5 transition-all group"
                      >
                        <div className="text-left">
                          <p className="font-semibold text-dark">
                            {format(start, 'h:mm a', { locale: getDateLocale() })} → {format(end, 'h:mm a', { locale: getDateLocale() })}
                          </p>
                          <p className="text-xs text-muted">
                            {durationHours}h {t('booking.available')} • {t('booking.from')} {Number(studio.priceHour || 0).toFixed(0)}€{t('studio.perHour')}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wider text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                            {t('booking.chooseHours')}
                          </span>
                          <ChevronRight className="w-5 h-5 text-primary group-hover:translate-x-1 transition-transform" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {selectedDate && slotsForDate.length === 0 && (
              <p className="text-sm text-muted text-center py-4">
                {t('booking.noSlotsForDate')}
              </p>
            )}

            {!selectedDate && (
              <div className="text-center py-6 text-muted">
                <CalendarDays className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p className="text-sm">{t('booking.selectDateToSee')}</p>
              </div>
            )}

            <p className="text-xs text-center text-muted border-t border-dark/5 pt-4">
              {t('booking.bookOnlyHoursYouNeed')}
            </p>
          </div>
        </Card.Body>
      </Card>

      {/* Booking Modal with Payment */}
      {showModal && selectedSlot && (
        <BookingWithPaymentModal
          slot={selectedSlot}
          studio={studio}
          onClose={handleModalClose}
          onSuccess={handleBookingSuccess}
        />
      )}
    </>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   SLOT MANAGER - For hosts to manage availability
   ───────────────────────────────────────────────────────────────────────────── */
// Generate time options for dropdowns (every 30 minutes)
const generateTimeOptions = () => {
  const times = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 30) {
      const hour = h.toString().padStart(2, '0');
      const minute = m.toString().padStart(2, '0');
      const value = `${hour}:${minute}`;
      const label = format(new Date(2000, 0, 1, h, m), 'h:mm a');
      times.push({ value, label });
    }
  }
  return times;
};

const TIME_OPTIONS = generateTimeOptions();

const getSmartDefaults = () => {
  const now = new Date();
  const nextHour = now.getHours() + 1;
  if (nextHour >= 24) {
    return { date: format(addDays(now, 1), 'yyyy-MM-dd'), startTime: '09:00', endTime: '11:00' };
  }
  const start = `${String(nextHour).padStart(2, '0')}:00`;
  const endHour = Math.min(nextHour + 2, 23);
  const end = `${String(endHour).padStart(2, '0')}:00`;
  return { date: format(now, 'yyyy-MM-dd'), startTime: start, endTime: end };
};

function SlotManager({ studioId }) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const [form, setForm] = useState(getSmartDefaults);
  const [error, setError] = useState(null);

  const createSlot = useMutation({
    mutationFn: (payload) => apiClient.post(`/studios/${studioId}/slots`, payload),
    onSuccess: () => {
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['studio', studioId] });
    },
    onError: (err) => {
      const msg = err.response?.data?.message;
      const errorMap = {
        'This time slot overlaps with an existing slot': t('studio.slotOverlap'),
        'SLOT_IN_PAST': t('studio.slotInPast'),
      };
      setError(errorMap[msg] || t('studio.unableToCreateSlot'));
    },
  });

  const deleteSlot = useMutation({
    mutationFn: (slotId) => apiClient.delete(`/studios/slots/${slotId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studio', studioId] });
    },
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    setError(null);

    // Combine date + time into proper ISO strings (respecting user's local timezone)
    const startDateTime = new Date(`${form.date}T${form.startTime}:00`);
    const endDateTime = new Date(`${form.date}T${form.endTime}:00`);

    if (startDateTime <= new Date()) {
      setError(t('studio.slotInPast'));
      return;
    }

    createSlot.mutate({ start: startDateTime.toISOString(), end: endDateTime.toISOString() });
  };

  // Filter end times to only show times after start time
  const validEndTimes = TIME_OPTIONS.filter((t) => t.value > form.startTime);

  return (
    <Card>
      <Card.Header>
        <p className="text-xs uppercase tracking-widest text-primary">{t('studio.hostTools')}</p>
        <h3 className="font-display text-2xl text-dark">{t('studio.manageAvailability')}</h3>
      </Card.Header>
      <Card.Body className="space-y-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Date Picker */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-dark">
              <CalendarDays className="w-4 h-4 text-primary" />
              {t('studio.date')}
            </label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
              min={format(new Date(), 'yyyy-MM-dd')}
              className="w-full px-4 py-3 rounded-xl border-2 border-dark/10 bg-surface text-dark focus:border-primary focus:outline-none transition-colors cursor-pointer"
              required
            />
          </div>

          {/* Time Selection Row */}
          <div className="grid grid-cols-2 gap-4">
            {/* Start Time */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-dark">
                <Clock className="w-4 h-4 text-primary" />
                {t('studio.start')}
              </label>
              <Select
                value={form.startTime}
                onChange={(e) => {
                  const newStart = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    startTime: newStart,
                    // Auto-adjust end time if it's before new start
                    endTime: prev.endTime <= newStart ? TIME_OPTIONS.find(t => t.value > newStart)?.value || prev.endTime : prev.endTime,
                  }));
                }}
              >
                {TIME_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </Select>
            </div>

            {/* End Time */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-dark">
                <Clock className="w-4 h-4 text-primary" />
                {t('studio.end')}
              </label>
              <Select
                value={form.endTime}
                onChange={(e) => setForm((prev) => ({ ...prev, endTime: e.target.value }))}
              >
                {validEndTimes.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </Select>
            </div>
          </div>

          {/* Duration preview */}
          <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-primary/10 border border-primary/20">
            <span className="text-sm text-muted">{t('studio.slotDuration')}</span>
            <span className="font-semibold text-dark">
              {(() => {
                const [sh, sm] = form.startTime.split(':').map(Number);
                const [eh, em] = form.endTime.split(':').map(Number);
                const mins = (eh * 60 + em) - (sh * 60 + sm);
                const hours = Math.floor(mins / 60);
                const remainingMins = mins % 60;
                if (hours > 0 && remainingMins > 0) return `${hours}h ${remainingMins}m`;
                if (hours > 0) return `${hours} ${hours > 1 ? t('studio.hours') : t('studio.hour')}`;
                return `${remainingMins} ${t('studio.minutes')}`;
              })()}
            </span>
          </div>

          <Button type="submit" variant="primary" disabled={createSlot.isPending} className="w-full">
            {createSlot.isPending ? t('studio.publishing') : t('studio.addAvailabilitySlot')}
          </Button>
        </form>

        {error && <Alert variant="error">{error}</Alert>}

        {/* Existing slots */}
        <div className="border-t border-dark/5 pt-6">
          <h4 className="text-xs font-semibold uppercase tracking-widest text-muted mb-4">{t('studio.currentSlots')}</h4>
          <SlotList studioId={studioId} onDelete={(id) => deleteSlot.mutate(id)} isDeleting={deleteSlot.isPending} />
        </div>
      </Card.Body>
    </Card>
  );
}

function SlotList({ studioId, onDelete, isDeleting }) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const [confirmDeleteSlotId, setConfirmDeleteSlotId] = useState(null);
  const studio = queryClient.getQueryData(['studio', studioId]);

  if (!studio?.slots?.length) {
    return <p className="text-sm text-muted">{t('studio.noSlotsYet')}</p>;
  }

  return (
    <>
    <div className="space-y-2">
      {studio.slots.map((slot) => {
        const start = new Date(slot.start);
        const end = new Date(slot.end);
        const booked = slot.isBooked;
        return (
          <div key={slot.id} className={`flex items-center gap-3 p-3 rounded-xl border ${booked ? 'bg-success/5 border-success/15' : 'bg-primary/5 border-primary/10'}`}>
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${booked ? 'bg-success/10' : 'bg-primary/10'}`}>
              <CalendarDays className={`w-[18px] h-[18px] ${booked ? 'text-success' : 'text-primary'}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-semibold text-dark capitalize leading-tight">
                {format(start, 'EEEE, d MMM', { locale: getDateLocale() })}
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                <Clock className="w-3 h-3 text-muted/50" />
                <span className="text-xs text-muted">
                  {format(start, 'HH:mm')} – {format(end, 'HH:mm')}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${booked ? 'bg-success/15 text-success' : 'bg-primary/10 text-primary/80'}`}>
                {booked ? t('studio.booked') : t('studio.open')}
              </span>
              {!booked && (
                <button
                  onClick={() => setConfirmDeleteSlotId(slot.id)}
                  disabled={isDeleting}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-muted/40 hover:text-coral hover:bg-coral/10 transition-colors disabled:opacity-50"
                >
                  <Xmark className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
    <ConfirmDialog
      isOpen={!!confirmDeleteSlotId}
      onClose={() => setConfirmDeleteSlotId(null)}
      onConfirm={() => {
        onDelete(confirmDeleteSlotId);
        setConfirmDeleteSlotId(null);
      }}
      title={t('confirm.deleteSlot')}
      isProcessing={isDeleting}
    />
    </>
  );
}

export default StudioDetailPage;
