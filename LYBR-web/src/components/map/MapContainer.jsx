import { useRef, useState, useEffect, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import * as maptilersdk from '@maptiler/sdk';
import '@maptiler/sdk/dist/maptiler-sdk.css';
import StudioMarker from './StudioMarker';
import StudioPopup from './StudioPopup';

const MAPTILER_KEY = 'Y8BfEmShFf2LuO7I1ik5';
const MAP_STYLE = `https://api.maptiler.com/maps/streets-v2/style.json?key=${MAPTILER_KEY}`;

// Lyon center
const DEFAULT_CENTER = [4.8357, 45.7640];
const DEFAULT_ZOOM = 12;

/**
 * Extract [lng, lat] from studio location JSON.
 * Handles both { lat, lng } and { latitude, longitude } formats.
 */
function getLngLat(location) {
  if (!location) return null;
  const lng = location.lng ?? location.longitude;
  const lat = location.lat ?? location.latitude;
  if (lng == null || lat == null || isNaN(lng) || isNaN(lat)) return null;
  return [Number(lng), Number(lat)];
}

/**
 * MapContainer — initializes a MapTiler (MapLibre) map and renders
 * studio markers with interactive popups.
 */
function MapContainer({ studios = [], onNavigate, initialSelectedId }) {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const markersRef = useRef([]);
  const popupRef = useRef(null);
  const [selectedId, setSelectedId] = useState(null);
  const [mapReady, setMapReady] = useState(false);

  // Set API key
  maptilersdk.config.apiKey = MAPTILER_KEY;

  // Initialize map
  useEffect(() => {
    if (map.current) return;

    map.current = new maptilersdk.Map({
      container: mapContainer.current,
      style: MAP_STYLE,
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      navigationControl: 'top-right',
      geolocateControl: false,
      fullscreenControl: false,
      scaleControl: false,
      terrainControl: false,
    });

    map.current.on('load', () => {
      setMapReady(true);
    });

    // Close popup on map click (not on marker)
    map.current.on('click', () => {
      if (popupRef.current) {
        popupRef.current.remove();
        popupRef.current = null;
        setSelectedId(null);
      }
    });

    return () => {
      // Cleanup markers
      markersRef.current.forEach(({ marker, root }) => {
        marker.remove();
        setTimeout(() => root.unmount(), 0);
      });
      markersRef.current = [];

      map.current?.remove();
      map.current = null;
    };
  }, []);

  // Handle marker click
  const handleMarkerClick = useCallback((studio, lngLat) => {
    if (!map.current) return;

    // Close existing popup
    if (popupRef.current) {
      popupRef.current.remove();
    }

    setSelectedId(studio.id);

    // Create popup content
    const popupContainer = document.createElement('div');
    const popupRoot = createRoot(popupContainer);
    popupRoot.render(<StudioPopup studio={studio} onNavigate={onNavigate} />);

    // Create and add popup
    const popup = new maptilersdk.Popup({
      offset: 35,
      closeButton: true,
      closeOnClick: false,
      maxWidth: '280px',
      className: 'studio-popup',
    })
      .setLngLat(lngLat)
      .setDOMContent(popupContainer)
      .addTo(map.current);

    popup.on('close', () => {
      popupRef.current = null;
      setSelectedId(null);
      setTimeout(() => popupRoot.unmount(), 0);
    });

    popupRef.current = popup;

    // Fly to marker
    map.current.flyTo({
      center: lngLat,
      zoom: Math.max(map.current.getZoom(), 14),
      duration: 600,
    });
  }, [onNavigate]);

  // Render markers when studios change or map is ready
  useEffect(() => {
    if (!mapReady || !map.current) return;

    // Clear previous markers
    markersRef.current.forEach(({ marker, root }) => {
      marker.remove();
      setTimeout(() => root.unmount(), 0);
    });
    markersRef.current = [];

    // Filter studios with valid coordinates
    const validStudios = studios
      .map((s) => ({ studio: s, lngLat: getLngLat(s.location) }))
      .filter(({ lngLat }) => lngLat !== null);

    if (validStudios.length === 0) return;

    // Add markers
    validStudios.forEach(({ studio, lngLat }) => {
      const el = document.createElement('div');
      el.style.cursor = 'pointer';
      const root = createRoot(el);
      root.render(
        <StudioMarker
          studio={studio}
          isSelected={studio.id === selectedId}
        />
      );

      const marker = new maptilersdk.Marker({
        element: el,
        anchor: 'bottom',
      })
        .setLngLat(lngLat)
        .addTo(map.current);

      // Click handler
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        handleMarkerClick(studio, lngLat);
      });

      markersRef.current.push({ marker, root, studioId: studio.id });
    });

    // Fit bounds to show all markers
    if (validStudios.length > 1) {
      const bounds = new maptilersdk.LngLatBounds();
      validStudios.forEach(({ lngLat }) => bounds.extend(lngLat));
      map.current.fitBounds(bounds, {
        padding: { top: 100, bottom: 100, left: 60, right: 60 },
        maxZoom: 15,
        duration: 800,
      });
    } else if (validStudios.length === 1) {
      map.current.flyTo({
        center: validStudios[0].lngLat,
        zoom: 14,
        duration: 800,
      });
    }
  }, [studios, mapReady, handleMarkerClick, selectedId]);

  // Auto-select a studio when initialSelectedId is provided (e.g. from mini map click)
  useEffect(() => {
    if (!initialSelectedId || !mapReady || !map.current || studios.length === 0) return;

    const target = studios.find((s) => String(s.id) === String(initialSelectedId));
    if (!target) return;

    const lngLat = getLngLat(target.location);
    if (!lngLat) return;

    // Small delay to let markers render first
    const timer = setTimeout(() => {
      handleMarkerClick(target, lngLat);
    }, 300);

    return () => clearTimeout(timer);
    // Only run once when data is ready
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSelectedId, mapReady, studios.length]);

  return (
    <>
      {/* Map target — needs explicit dimensions for MapLibre GL */}
      <div
        ref={mapContainer}
        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
      />

      {/* Loading overlay */}
      {!mapReady && (
        <div className="absolute inset-0 bg-surface flex items-center justify-center z-10">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <span className="text-muted text-xs uppercase tracking-widest">
              Loading map...
            </span>
          </div>
        </div>
      )}
    </>
  );
}

export default MapContainer;
