import { useMemo, useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, isSameDay, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { getDateLocale } from '../i18n';
import { apiClient } from '../lib/apiClient';
import { useAuth } from '../context/AuthContext';
import { Button, Card, Alert, Input, ConfirmDialog, Skeleton } from '../components/ui';
import { MusicNote, Star, StarOutline, StarRating, Pen, Share, Heart, LocationDot, User, Xmark, ChevronLeft, ChevronRight, ChevronDown, CalendarDays, Clock } from '../components/icons';
import FavoriteButton from '../components/FavoriteButton';
import SaveToListModal, { ICON_MAP } from '../components/SaveToListModal';
import { useFavorites } from '../hooks/useFavorites';
import { removeStudioFromList } from '../lib/listsApi';
import { useToast } from '../context/ToastContext';
import BookingWithPaymentModal from '../components/BookingWithPaymentModal';
import EquipmentDisplay from '../components/EquipmentDisplay';
import MiniStudioMap from '../components/map/MiniStudioMap';
import SlotManager from '../components/SlotManager';
import SlotCalendarModal from '../components/SlotCalendarModal';
import SlotCard from '../components/SlotCard';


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
  const [saveToListOpen, setSaveToListOpen] = useState(false);

  const { data: studio, isLoading, isError } = useQuery({
    queryKey: ['studio', studioId],
    queryFn: () => fetchStudio(studioId),
    enabled: Boolean(studioId),
  });

  const { isFavorited, getListIcon, getLists, toggleFavorite, removeFromList } = useFavorites(studioId ? [studioId] : []);
  const { addToast } = useToast();

  const removeListItemMutation = useMutation({
    mutationFn: ({ studioId, listId }) => removeStudioFromList(studioId, listId),
    onSuccess: (_, { listName }) => {
      addToast({ message: t('lists.removedFrom', { list: listName }), variant: 'success' });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      queryClient.invalidateQueries({ queryKey: ['studio-list-status'] });
    },
  });

  const removeListItem = (studioId, listId, listName) => {
    removeListItemMutation.mutate({ studioId, listId, listName });
  };

  if (isLoading) {
    return (
      <div className="animate-fade-up space-y-8 py-4">
        <Skeleton className="h-[400px] w-full rounded-3xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </div>
          <div className="space-y-4">
            <Skeleton className="h-48 w-full rounded-2xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        </div>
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
        <div className="absolute top-6 left-6 z-20 flex gap-2">
          {isHostOwner && (
            <button
              onClick={() => navigate(`/studios/${studioId}/edit`)}
              className="w-9 h-9 rounded-lg bg-white/92 backdrop-blur-sm shadow-sm flex items-center justify-center hover:bg-white hover:shadow-md transition-all group"
              title={t('studio.editStudio')}
            >
              <Pen className="w-4 h-4 text-dark group-hover:text-primary transition-colors" />
            </button>
          )}
          {user && (
            <>
              <FavoriteButton
                isFavorited={isFavorited(studioId)}
                onToggle={() => toggleFavorite(studioId)}
                onSaveToList={() => setSaveToListOpen(true)}
                size="md"
              />
              {getLists(studioId).filter((l) => !l.isDefault).map((list) => {
                const ListIcon = ICON_MAP[list.icon] || Heart;
                return (
                  <button
                    key={list.id}
                    type="button"
                    onClick={() => removeListItem(studioId, list.id, list.name)}
                    className="w-9 h-9 rounded-lg bg-white/92 backdrop-blur-sm shadow-sm flex items-center justify-center hover:bg-white hover:shadow-md active:scale-90 transition-all"
                    title={list.name}
                  >
                    <ListIcon className="w-4 h-4 text-primary" />
                  </button>
                );
              })}
            </>
          )}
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

        {/* Right: Booking Widget (for artists) or Quick Info (for hosts/guests) */}
        {user?.role === 'artist' ? (
          <BookingWidget
            studio={studio}
            studioId={studioId}
            onFeedback={setFeedback}
          />
        ) : !user ? (
          <Card className="sticky top-6 border-2 border-primary/20">
            <Card.Body className="p-6 space-y-4">
              <div className="flex items-baseline">
                <span className="text-2xl font-bold text-accent">{studio.priceHour}€</span>
                <span className="text-sm text-muted">{t('studio.perHour')}</span>
              </div>
              <p className="text-sm text-muted">
                {t('studio.guestLoginPrompt')}
              </p>
              <Button variant="accent" className="w-full justify-center" onClick={() => navigate('/auth')}>
                {t('studio.guestLoginButton')}
              </Button>
            </Card.Body>
          </Card>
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

      {user && (
        <SaveToListModal
          isOpen={saveToListOpen}
          onClose={() => setSaveToListOpen(false)}
          studioId={studioId}
        />
      )}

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
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const calendarWasOpen = useRef(false);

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
    calendarWasOpen.current = false;
  };

  const handleModalClose = () => {
    setShowModal(false);
    setSelectedSlot(null);
    // If calendar modal was open before payment, restore it
    if (calendarWasOpen.current) {
      setShowCalendarModal(true);
      calendarWasOpen.current = false;
    }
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

          {/* Date chips — horizontal scroll */}
          <div className="px-4 py-3 border-b border-dark/5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted mb-2">
              {t('booking.selectDate')}
            </p>
            {availableDates.length === 0 ? (
              <p className="text-xs text-muted py-2">{t('booking.noAvailableDates')}</p>
            ) : (
              <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
                {availableDates.slice(0, 5).map((dateStr) => {
                  const d = parseISO(dateStr);
                  const isSelected = selectedDate === dateStr;
                  return (
                    <button
                      key={dateStr}
                      onClick={() => { setSelectedDate(dateStr); setSelectedSlot(null); }}
                      className={`shrink-0 flex flex-col items-center px-3 py-2 rounded-xl border-2 transition-all ${
                        isSelected
                          ? 'border-primary bg-primary/8 text-primary'
                          : 'border-dark/8 hover:border-dark/20 text-dark'
                      }`}
                    >
                      <span className="text-[10px] uppercase font-medium opacity-60">
                        {format(d, 'EEE', { locale: getDateLocale() })}
                      </span>
                      <span className="text-lg font-bold leading-tight">{format(d, 'd')}</span>
                      <span className="text-[10px] opacity-60">
                        {format(d, 'MMM', { locale: getDateLocale() })}
                      </span>
                    </button>
                  );
                })}
                {availableDates.length > 5 && (
                  <button
                    onClick={() => setShowCalendarModal(true)}
                    className="shrink-0 flex flex-col items-center justify-center px-3 py-2 rounded-xl border-2 border-dashed border-dark/15 hover:border-primary/40 hover:bg-primary/5 transition-all text-dark"
                  >
                    <CalendarDays className="w-4 h-4 mb-0.5 text-primary" />
                    <span className="text-[11px] font-semibold text-primary">+{availableDates.length - 5}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Time slots for selected date */}
          <div className="p-4 space-y-2">
            {availableDates.length === 0 ? (
              <div className="text-center py-6 text-muted">
                <CalendarDays className="w-10 h-10 mx-auto mb-2 opacity-20" />
                <p className="text-xs font-medium">{t('booking.noSlotsAvailable', 'No available slots')}</p>
                <p className="text-[11px] mt-1 opacity-70">{t('booking.checkBackLater', 'Check back later for new availability')}</p>
              </div>
            ) : selectedDate && slotsForDate.length > 0 ? (
              <>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-muted mb-2">
                  <Clock className="w-3 h-3 inline mr-1" />
                  {t('booking.availableWindows')}
                </p>
                {slotsForDate.map((slot) => (
                    <SlotCard key={slot.id} slot={slot} pricePerHour={studio.priceHour} onClick={handleSlotSelect} />
                ))}
              </>
            ) : selectedDate ? (
              <p className="text-sm text-muted text-center py-4">{t('booking.noSlotsForDate')}</p>
            ) : (
              <div className="text-center py-4 text-muted">
                <CalendarDays className="w-10 h-10 mx-auto mb-2 opacity-20" />
                <p className="text-xs">{t('booking.selectDateToSee')}</p>
              </div>
            )}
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

      {/* Full Calendar Modal */}
      {showCalendarModal && (
        <SlotCalendarModal
          slots={studio.slots || []}
          pricePerHour={studio.priceHour}
          onSlotSelect={(slot) => {
            calendarWasOpen.current = true;
            setShowCalendarModal(false);
            handleSlotSelect(slot);
          }}
          onClose={() => setShowCalendarModal(false)}
        />
      )}
    </>
  );
}

export default StudioDetailPage;
