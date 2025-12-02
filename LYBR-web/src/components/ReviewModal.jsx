import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../lib/apiClient';
import { Button, Modal, Textarea, Alert } from './ui';

/**
 * ReviewModal - Modal for submitting a review after a booking
 * @param {Object} props
 * @param {boolean} props.isOpen - Whether modal is open
 * @param {Function} props.onClose - Close callback
 * @param {Object} props.booking - The booking being reviewed
 */
function ReviewModal({ isOpen, onClose, booking }) {
  const { t } = useTranslation();
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const queryClient = useQueryClient();

  const submitReview = useMutation({
    mutationFn: async (data) => {
      const response = await apiClient.post('/reviews', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['studio', booking?.studioId] });
      // Show success animation
      setShowSuccess(true);
      // Close after animation (2s for animation + 2s to admire it)
      setTimeout(() => {
        setShowSuccess(false);
        onClose();
        // Reset form
        setRating(0);
        setComment('');
        setError(null);
      }, 4000);
    },
    onError: (err) => {
      setError(err.response?.data?.message || 'Failed to submit review');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      setError('Please select a rating');
      return;
    }
    submitReview.mutate({
      bookingId: booking.id,
      rating,
      comment: comment.trim() || undefined,
    });
  };

  const handleClose = () => {
    if (showSuccess) return; // Don't close during success animation
    setRating(0);
    setComment('');
    setError(null);
    onClose();
  };

  if (!booking) return null;

  return (
    <Modal isOpen={isOpen} onClose={handleClose}>
      {showSuccess ? (
        <SuccessAnimation rating={rating} studioName={booking.studio?.name} t={t} />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <p className="text-xs uppercase tracking-widest text-primary font-semibold">
              {t('review.shareExperience')}
            </p>
            <h2 className="font-display text-2xl text-dark">
              {t('review.reviewStudio', { studioName: booking.studio?.name || 'Studio' })}
            </h2>
            <p className="text-sm text-muted">
              {t('review.helpOthers')}
            </p>
          </div>

          {error && <Alert variant="error">{error}</Alert>}

          {/* Rating Stars */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-widest text-dark">
              {t('review.rating')}
            </label>
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => {
                const isFilled = star <= (hoveredRating || rating);
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoveredRating(star)}
                    onMouseLeave={() => setHoveredRating(0)}
                    className="p-1 transition-transform hover:scale-110 focus:outline-none"
                  >
                    <svg
                      className={`w-10 h-10 transition-colors ${
                        isFilled ? 'text-warning fill-warning' : 'text-dark/20 fill-transparent'
                      }`}
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.5}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
                      />
                    </svg>
                  </button>
                );
              })}
            </div>
            <p className="text-center text-sm text-muted">
              {rating === 0 && t('review.clickToRate')}
              {rating === 1 && t('review.poor')}
              {rating === 2 && t('review.fair')}
              {rating === 3 && t('review.good')}
              {rating === 4 && t('review.great')}
              {rating === 5 && t('review.excellent')}
            </p>
          </div>

          {/* Comment */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-widest text-dark">
              {t('review.yourReview')} <span className="text-muted font-normal">({t('review.optional')})</span>
            </label>
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t('review.commentPlaceholder')}
              rows={4}
              maxLength={1000}
            />
            <p className="text-xs text-muted text-right">{comment.length}/1000</p>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              onClick={handleClose}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              variant="accent"
              className="flex-1"
              disabled={rating === 0 || submitReview.isPending}
            >
              {submitReview.isPending ? t('review.submitting') : t('review.submit')}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

/**
 * Success Animation Component
 */
function SuccessAnimation({ rating, studioName, t }) {
  return (
    <div className="py-8 text-center space-y-6">
      {/* Animated Checkmark */}
      <div className="relative mx-auto w-24 h-24">
        <svg
          className="w-24 h-24 text-success"
          viewBox="0 0 100 100"
        >
          {/* Circle */}
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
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
            style={{
              animation: 'circle-draw 0.6s ease-out forwards',
            }}
          />
          {/* Checkmark */}
          <path
            d="M30 50 L45 65 L70 35"
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="60"
            strokeDashoffset="60"
            style={{
              animation: 'check-draw 0.4s ease-out 0.5s forwards',
            }}
          />
        </svg>
      </div>

      {/* Success Text */}
      <div className="space-y-2 animate-fade-up" style={{ animationDelay: '0.6s' }}>
        <h3 className="font-display text-2xl text-dark">{t('review.success')}</h3>
        <p className="text-muted">
          {t('review.successMessage')}
        </p>
      </div>

      {/* Rating Display */}
      <div className="flex items-center justify-center gap-1 animate-fade-up" style={{ animationDelay: '0.8s' }}>
        {[1, 2, 3, 4, 5].map((star) => (
          <svg
            key={star}
            className={`w-6 h-6 ${star <= rating ? 'text-warning fill-warning' : 'text-dark/20'}`}
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
            />
          </svg>
        ))}
      </div>
    </div>
  );
}export default ReviewModal;
