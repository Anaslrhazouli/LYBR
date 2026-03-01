import { useState, useEffect } from 'react';

const SCRIPT_ID = 'google-maps-script';

export function useGooglePlacesScript() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Already loaded from a previous mount
    if (window.google?.maps?.places) {
      setIsLoaded(true);
      return;
    }

    // Script tag exists but still loading
    const existing = document.getElementById(SCRIPT_ID);
    if (existing) {
      const onLoad = () => setIsLoaded(true);
      const onError = () => setError(new Error('Failed to load Google Maps'));
      existing.addEventListener('load', onLoad);
      existing.addEventListener('error', onError);
      return () => {
        existing.removeEventListener('load', onLoad);
        existing.removeEventListener('error', onError);
      };
    }

    const key = import.meta.env.VITE_GOOGLE_PLACES_API_KEY;
    if (!key) {
      setError(new Error('Missing VITE_GOOGLE_PLACES_API_KEY'));
      return;
    }

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${key}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onload = () => setIsLoaded(true);
    script.onerror = () => setError(new Error('Failed to load Google Maps'));
    document.head.appendChild(script);
  }, []);

  return { isLoaded, error };
}
