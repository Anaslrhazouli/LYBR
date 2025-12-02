import { useMemo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format, isSameDay, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { getDateLocale } from '../i18n';
import { apiClient } from '../lib/apiClient';
import { useAuth } from '../context/AuthContext';
import { Button, Card, Alert, Input, Select } from '../components/ui';
import { MusicNote, Star, StarRating } from '../components/icons';
import BookingModal from '../components/BookingModal';
import EquipmentDisplay from '../components/EquipmentDisplay';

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

  const isHostOwner = user.role === 'host' && studio.hostId === user.id;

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
              title="Edit Studio"
            >
              <svg className="w-5 h-5 text-dark group-hover:text-primary transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
              </svg>
            </button>
          )}
          <button className="w-10 h-10 rounded-xl bg-white/90 backdrop-blur-sm border border-dark/10 flex items-center justify-center hover:bg-white transition-colors">
            <svg className="w-5 h-5 text-dark" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
          </button>
          <button className="w-10 h-10 rounded-xl bg-primary/90 backdrop-blur-sm border border-primary flex items-center justify-center hover:bg-primary transition-colors">
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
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
          {/* Quick Stats Chips */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Rating Chip */}
            {studio.reviews?.length > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/30 text-sm font-medium text-dark">
                <Star className="w-4 h-4 text-primary" />
                {(studio.reviews.reduce((sum, r) => sum + r.rating, 0) / studio.reviews.length).toFixed(1)}
              </span>
            )}
            
            {/* Location Chip */}
            {studio.address?.city && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/30 text-sm text-dark">
                <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                {studio.address.street ? `${studio.address.street}, ${studio.address.city}` : studio.address.city}
              </span>
            )}
            
            {/* Host Chip */}
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/30 text-sm text-dark">
              <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              {studio.host?.name ?? 'Unknown'}
            </span>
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

          {/* Equipment & Amenities */}
          {studio.equipments?.length > 0 && (
            <EquipmentDisplay equipments={studio.equipments} />
          )}

          {/* Reviews Section - Redesigned */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-widest text-primary">{t('studio.whatArtistsSay')}</p>
                <h2 className="font-display text-2xl text-dark">{t('studio.reviews')}</h2>
              </div>
              {studio.reviews?.length > 0 && (
                <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary/10">
                  <Star className="w-5 h-5 text-primary" />
                  <span className="text-xl font-bold text-dark">
                    {(studio.reviews.reduce((sum, r) => sum + r.rating, 0) / studio.reviews.length).toFixed(1)}
                  </span>
                  <span className="text-sm text-muted">
                    ({studio.reviews.length} {studio.reviews.length === 1 ? t('studio.review') : t('studio.reviewsCount')})
                  </span>
                </div>
              )}
            </div>
            
            {studio.reviews?.length ? (
              <div className="space-y-3">
                {studio.reviews.slice(0, 4).map((review) => (
                  <article 
                    key={review.id} 
                    className="p-4 rounded-2xl bg-light border border-dark/5 hover:border-primary/20 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      {/* Reviewer Avatar */}
                      <div className="w-10 h-10 rounded-full bg-linear-to-br from-primary to-dark flex items-center justify-center shrink-0 overflow-hidden">
                        {review.reviewer?.avatarUrl ? (
                          <img 
                            src={review.reviewer.avatarUrl} 
                            alt={review.reviewer.name} 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-sm font-bold text-white uppercase">
                            {(review.reviewer?.name ?? 'A').charAt(0)}
                          </span>
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-dark truncate">
                            {review.reviewer?.name ?? 'Anonymous'}
                          </span>
                          {/* Star Rating Display */}
                          <div className="flex items-center gap-1 shrink-0">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star 
                                key={star}
                                className={`w-4 h-4 ${star <= review.rating ? 'text-primary' : 'text-dark/20'}`}
                              />
                            ))}
                          </div>
                        </div>
                        {review.comment && (
                          <p className="mt-2 text-sm text-muted leading-relaxed">{review.comment}</p>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center rounded-2xl bg-light border border-dashed border-dark/10">
                <Star className="w-8 h-8 text-dark/20 mx-auto mb-2" />
                <p className="text-muted">{t('studio.noReviews')}</p>
                <p className="text-xs text-muted/70 mt-1">{t('studio.firstReview')}</p>
              </div>
            )}
          </div>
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
                <span className="text-2xl font-bold text-primary">${studio.priceHour}</span>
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
        <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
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
                  <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  onClick={handleNext}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-dark/60 hover:bg-dark/80 flex items-center justify-center transition-colors border border-white/10"
                >
                  <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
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

  const bookingMutation = useMutation({
    mutationFn: ({ slotId, requestedStart, requestedEnd }) =>
      apiClient.post('/bookings', { studioId, slotId, requestedStart, requestedEnd }),
    onSuccess: () => {
      onFeedback({ type: 'success', message: t('booking.successMessage') });
      queryClient.invalidateQueries({ queryKey: ['studio', studioId] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      setSelectedDate('');
      setSelectedSlot(null);
      setShowModal(false);
    },
    onError: (error) => {
      const apiMessage = error.response?.data?.message ?? t('booking.unableToRequest');
      onFeedback({ type: 'error', message: apiMessage });
      setShowModal(false);
    },
  });

  const handleBookingConfirm = (bookingData) => {
    bookingMutation.mutate(bookingData);
  };

  return (
    <>
      <Card className="sticky top-6 border-2 border-dark/10 shadow-xl overflow-hidden">
        <Card.Body className="p-0">
          {/* Price Header */}
          <div className="px-6 py-5 border-b border-dark/5">
            <div className="flex items-baseline">
              <span className="text-3xl font-bold text-primary">${studio.priceHour}</span>
              <span className="text-sm text-muted">{t('studio.perHour')}</span>
            </div>
            <p className="text-xs text-muted mt-1">{t('booking.chooseHoursFreely')}</p>
          </div>

          <div className="p-6 space-y-5">
            {/* Date Selection */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-dark">
                <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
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
                  <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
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
                            {durationHours}h {t('booking.available')} • {t('booking.from')} ${Number(studio.priceHour || 0).toFixed(0)}{t('studio.perHour')}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wider text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                            {t('booking.chooseHours')}
                          </span>
                          <svg className="w-5 h-5 text-primary group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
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
                <svg className="w-12 h-12 mx-auto mb-3 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p className="text-sm">{t('booking.selectDateToSee')}</p>
              </div>
            )}

            <p className="text-xs text-center text-muted border-t border-dark/5 pt-4">
              {t('booking.bookOnlyHoursYouNeed')}
            </p>
          </div>
        </Card.Body>
      </Card>

      {/* Booking Modal */}
      {showModal && selectedSlot && (
        <BookingModal
          slot={selectedSlot}
          studio={studio}
          onClose={() => setShowModal(false)}
          onConfirm={handleBookingConfirm}
          isLoading={bookingMutation.isPending}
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

function SlotManager({ studioId }) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const [form, setForm] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    startTime: '09:00',
    endTime: '11:00',
  });
  const [error, setError] = useState(null);

  const createSlot = useMutation({
    mutationFn: (payload) => apiClient.post(`/studios/${studioId}/slots`, payload),
    onSuccess: () => {
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['studio', studioId] });
    },
    onError: (err) => {
      setError(err.response?.data?.message ?? t('studio.unableToCreateSlot'));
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
    
    // Combine date + time into ISO strings
    const startDateTime = `${form.date}T${form.startTime}:00`;
    const endDateTime = `${form.date}T${form.endTime}:00`;
    
    createSlot.mutate({ start: startDateTime, end: endDateTime });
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
              <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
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
                <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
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
                <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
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

          <Button type="submit" variant="accent" disabled={createSlot.isPending} className="w-full">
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
  const studio = queryClient.getQueryData(['studio', studioId]);

  if (!studio?.slots?.length) {
    return <p className="text-sm text-muted">{t('studio.noSlotsYet')}</p>;
  }

  return (
    <ul className="divide-y divide-dark/5">
      {studio.slots.map((slot) => (
        <li key={slot.id} className="flex flex-wrap items-center justify-between gap-4 py-3">
          <p className="text-sm text-dark">
            {format(new Date(slot.start), 'MMM d · h:mm a', { locale: getDateLocale() })} → {format(new Date(slot.end), 'h:mm a', { locale: getDateLocale() })}
          </p>
          <div className="flex items-center gap-3 text-xs">
            <span className={slot.isBooked ? 'text-success font-medium' : 'text-muted'}>
              {slot.isBooked ? t('studio.booked') : t('studio.open')}
            </span>
            {!slot.isBooked && (
              <button
                onClick={() => onDelete(slot.id)}
                disabled={isDeleting}
                className="text-primary hover:text-primary/80 disabled:opacity-50"
              >
                {t('common.delete')}
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export default StudioDetailPage;
