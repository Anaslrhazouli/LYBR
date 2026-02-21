import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card } from './ui/Card';
import { Star } from './icons';

/**
 * Reusable StudioCard component for displaying studio previews
 * @param {Object} studio - Studio data object
 * @param {string} [className] - Additional CSS classes for the wrapper
 */
function StudioCard({ studio, className = '' }) {
  const { t } = useTranslation();

  // Compute average rating from reviews array
  const avgRating = studio.reviews?.length
    ? (studio.reviews.reduce((sum, r) => sum + r.rating, 0) / studio.reviews.length).toFixed(1)
    : null;
  const reviewCount = studio.reviews?.length || studio._count?.reviews || 0;

  return (
    <Link to={`/studios/${studio.id}`} className={className}>
      <Card className="group overflow-hidden transition-shadow hover:shadow-lg hover:shadow-primary/10 h-full">
        {studio.images?.length ? (
          <div className="relative h-48 overflow-hidden">
            <img
              src={studio.images[0]}
              alt={studio.name}
              className="h-full w-full object-cover transition-transform group-hover:scale-105"
            />
            {/* Top-right rating badge */}
            {avgRating && (
              <div className="absolute top-3 right-3 flex items-center gap-1 bg-white/90 backdrop-blur-sm rounded-full px-2.5 py-1 shadow-sm">
                <Star className="w-3.5 h-3.5 text-accent" />
                <span className="text-xs font-bold text-dark">{avgRating}</span>
                <span className="text-[10px] text-muted">({reviewCount})</span>
              </div>
            )}
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
              {studio.slots && (
                <span className="rounded-full bg-dark/80 text-surface px-3 py-1 text-xs font-semibold">
                  {studio.slots.length} {t('studio.slots')}
                </span>
              )}
              {studio.priceHour && (
                <span className="rounded-full bg-dark/80 text-surface px-3 py-1 text-xs font-semibold">
                  {studio.priceHour}€{t('discover.perHour')}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="relative h-48 bg-light flex items-center justify-center">
            <span className="text-5xl">🎹</span>
            {avgRating && (
              <div className="absolute top-3 right-3 flex items-center gap-1 bg-white/90 backdrop-blur-sm rounded-full px-2.5 py-1 shadow-sm">
                <Star className="w-3.5 h-3.5 text-accent" />
                <span className="text-xs font-bold text-dark">{avgRating}</span>
                <span className="text-[10px] text-muted">({reviewCount})</span>
              </div>
            )}
          </div>
        )}
        <Card.Body className="space-y-2">
          <h3 className="text-xl font-semibold text-dark group-hover:text-primary transition-colors line-clamp-1">
            {studio.name}
          </h3>
          <p className="text-sm text-muted line-clamp-2">{studio.description}</p>
          <p className="text-xs text-muted/70">
            {t('studio.hostedBy')} {studio.host?.name ?? t('studio.unknown')}
          </p>
        </Card.Body>
      </Card>
    </Link>
  );
}

export default StudioCard;
