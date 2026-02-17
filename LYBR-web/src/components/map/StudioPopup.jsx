import { Star, LocationDot } from '../icons';

/**
 * StudioPopup — rendered inside a MapTiler Popup when a marker is clicked.
 * Shows studio image, name, location, price, rating, and a book button.
 * 
 * Note: Uses inline styles + Tailwind classes. Some styles are inlined
 * because this renders in a MapTiler popup container.
 */
function StudioPopup({ studio, onNavigate }) {
  const image = studio.images?.[0];
  const rating = studio.rating ? Number(studio.rating).toFixed(1) : null;
  const city = studio.address?.city || '';
  const price = studio.priceHour ? Number(studio.priceHour) : null;

  const handleClick = () => {
    if (onNavigate) {
      onNavigate(`/studios/${studio.id}`);
    }
  };

  return (
    <div
      style={{
        width: 260,
        fontFamily: '"Satoshi", ui-sans-serif, system-ui, sans-serif',
        cursor: 'pointer',
      }}
      onClick={handleClick}
    >
      {/* Image */}
      {image ? (
        <div style={{ width: '100%', height: 130, overflow: 'hidden', borderRadius: '12px 12px 0 0' }}>
          <img
            src={image}
            alt={studio.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
      ) : (
        <div
          style={{
            width: '100%',
            height: 130,
            borderRadius: '12px 12px 0 0',
            background: '#29235C',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 40,
          }}
        >
          🎹
        </div>
      )}

      {/* Info */}
      <div style={{ padding: '12px 14px 14px' }}>
        {/* Title + Rating */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <h3
            style={{
              margin: 0,
              fontSize: 15,
              fontWeight: 700,
              color: '#29235C',
              lineHeight: 1.3,
              flex: 1,
            }}
          >
            {studio.name}
          </h3>
          {rating && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 3,
                fontSize: 13,
                fontWeight: 700,
                color: '#29235C',
                whiteSpace: 'nowrap',
              }}
            >
              <Star style={{ width: 12, height: 12, color: '#f59e0b' }} />
              {rating}
            </div>
          )}
        </div>

        {/* City */}
        {city && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              marginTop: 4,
              fontSize: 12,
              color: '#29235C99',
            }}
          >
            <LocationDot style={{ width: 10, height: 10 }} />
            {city}
          </div>
        )}

        {/* Price + CTA */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
          {price ? (
            <span style={{ fontSize: 14, fontWeight: 700, color: '#FB350E' }}>
              {price}€<span style={{ fontWeight: 500, fontSize: 12, color: '#29235C99' }}>/h</span>
            </span>
          ) : (
            <span />
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleClick();
            }}
            style={{
              background: '#29235C',
              color: '#fff',
              border: 'none',
              borderRadius: 20,
              padding: '6px 14px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: '"Satoshi", sans-serif',
              transition: 'background 0.2s',
            }}
            onMouseEnter={(e) => (e.target.style.background = '#FB350E')}
            onMouseLeave={(e) => (e.target.style.background = '#29235C')}
          >
            Réservez
          </button>
        </div>
      </div>
    </div>
  );
}

export default StudioPopup;
