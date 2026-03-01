import { useRef, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useTranslation } from 'react-i18next';
import * as maptilersdk from '@maptiler/sdk';
import '@maptiler/sdk/dist/maptiler-sdk.css';
import StudioMarker from './StudioMarker';

const MAPTILER_KEY = 'Y8BfEmShFf2LuO7I1ik5';
const MAP_STYLE = `https://api.maptiler.com/maps/streets-v2/style.json?key=${MAPTILER_KEY}`;

/**
 * Extract [lng, lat] from studio location JSON.
 */
function getLngLat(location) {
  if (!location) return null;
  const lng = location.lng ?? location.longitude;
  const lat = location.lat ?? location.latitude;
  if (lng == null || lat == null || isNaN(lng) || isNaN(lat)) return null;
  return [Number(lng), Number(lat)];
}

/**
 * MiniStudioMap — A small, non-interactive preview map showing a single studio marker.
 * Clicking the map navigates to the full map page.
 */
function MiniStudioMap({ studio, onClick }) {
  const { t } = useTranslation();
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const [ready, setReady] = useState(false);

  const lngLat = getLngLat(studio?.location);

  maptilersdk.config.apiKey = MAPTILER_KEY;

  useEffect(() => {
    if (!lngLat || !containerRef.current || mapRef.current) return;

    const map = new maptilersdk.Map({
      container: containerRef.current,
      style: MAP_STYLE,
      center: lngLat,
      zoom: 14,
      interactive: false,
      navigationControl: false,
      geolocateControl: false,
      fullscreenControl: false,
      scaleControl: false,
      terrainControl: false,
      attributionControl: false,
    });

    mapRef.current = map;

    map.on('load', () => {
      setReady(true);

      // Add marker
      const el = document.createElement('div');
      el.style.cursor = 'pointer';
      const root = createRoot(el);
      root.render(<StudioMarker studio={studio} isSelected />);

      new maptilersdk.Marker({
        element: el,
        anchor: 'bottom',
      })
        .setLngLat(lngLat)
        .addTo(map);
    });

    return () => {
      map?.remove();
      mapRef.current = null;
    };
  }, [lngLat, studio]);

  if (!lngLat) return null;

  return (
    <div
      className="relative rounded-2xl overflow-hidden border border-dark/10 cursor-pointer group"
      style={{ height: 200 }}
      onClick={onClick}
    >
      <div
        ref={containerRef}
        style={{ width: '100%', height: '100%' }}
      />

      {/* Hover overlay */}
      <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/10 transition-colors flex items-center justify-center pointer-events-none">
        <span className="opacity-0 group-hover:opacity-100 transition-opacity text-sm font-semibold text-primary bg-white/90 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg">
          {t('map.viewOnMap')} →
        </span>
      </div>

      {/* Loading */}
      {!ready && (
        <div className="absolute inset-0 bg-light flex items-center justify-center">
          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
}

export default MiniStudioMap;
