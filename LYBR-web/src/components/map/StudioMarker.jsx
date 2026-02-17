import { Star } from '../icons';

/**
 * StudioMarker — rendered into each map marker DOM element.
 * Shows a circular studio image with a colored border ring and rating badge.
 */
function StudioMarker({ studio, isSelected = false }) {
  const image = studio.images?.[0];
  const rating = studio.rating ? Number(studio.rating).toFixed(1) : null;

  return (
    <div
      className="relative cursor-pointer group"
      style={{ width: 56, height: 68 }}
    >
      {/* Marker bubble */}
      <div
        className={`
          w-14 h-14 rounded-full p-[3px] transition-transform duration-200
          ${isSelected
            ? 'bg-gradient-to-br from-primary to-[#d42d0b] scale-110 shadow-lg shadow-primary/40'
            : 'bg-gradient-to-br from-dark/80 to-dark/40 group-hover:scale-110'
          }
        `}
      >
        <div className="w-full h-full rounded-full overflow-hidden bg-surface">
          {image ? (
            <img
              src={image}
              alt={studio.name}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full bg-dark flex items-center justify-center text-white text-lg">
              🎵
            </div>
          )}
        </div>
      </div>

      {/* Rating pill */}
      {rating && (
        <div className={`
          absolute -bottom-1 left-1/2 -translate-x-1/2
          flex items-center gap-0.5 px-1.5 py-0.5
          rounded-full text-[10px] font-bold shadow-md
          ${isSelected
            ? 'bg-primary text-white'
            : 'bg-dark/90 text-white'
          }
        `}>
          <Star className="w-2.5 h-2.5 text-warning" />
          {rating}
        </div>
      )}
    </div>
  );
}

export default StudioMarker;
