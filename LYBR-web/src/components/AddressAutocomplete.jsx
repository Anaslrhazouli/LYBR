import { useEffect, useRef, useCallback } from 'react';
import { useGooglePlacesScript } from '../hooks/useGooglePlacesScript';

/**
 * Extract structured address data from a Google Places result.
 */
function extractAddressData(place) {
  const components = place.address_components || [];
  const get = (type) => components.find((c) => c.types.includes(type));

  const streetNumber = get('street_number')?.long_name || '';
  const route = get('route')?.long_name || '';
  const street = [streetNumber, route].filter(Boolean).join(' ');

  return {
    street: street || place.formatted_address || '',
    city: get('locality')?.long_name || get('postal_town')?.long_name || '',
    zipCode: get('postal_code')?.long_name || '',
    country: get('country')?.long_name || '',
    lat: place.geometry?.location?.lat() ?? null,
    lng: place.geometry?.location?.lng() ?? null,
  };
}

/**
 * AddressAutocomplete — Input with Google Places Autocomplete.
 *
 * @param {Object} props
 * @param {string} props.value - Current input value
 * @param {function} props.onChange - Standard input onChange (for typing)
 * @param {function} props.onPlaceSelect - Called with { street, city, zipCode, country, lat, lng }
 * @param {string} [props.label]
 * @param {string} [props.error]
 * @param {string} [props.placeholder]
 * @param {string} [props.name]
 */
function AddressAutocomplete({ value, onChange, onPlaceSelect, label, error, placeholder, name }) {
  const inputRef = useRef(null);
  const autocompleteRef = useRef(null);
  const onPlaceSelectRef = useRef(onPlaceSelect);
  const { isLoaded } = useGooglePlacesScript();

  // Keep callback ref fresh without re-creating autocomplete
  useEffect(() => {
    onPlaceSelectRef.current = onPlaceSelect;
  }, [onPlaceSelect]);

  useEffect(() => {
    if (!isLoaded || !inputRef.current || autocompleteRef.current) return;

    // Lyon bounding box — bias results to the Lyon metro area
    const lyonBounds = new window.google.maps.LatLngBounds(
      { lat: 45.55, lng: 4.65 },  // SW corner
      { lat: 45.95, lng: 5.10 },  // NE corner
    );

    const autocomplete = new window.google.maps.places.Autocomplete(inputRef.current, {
      types: ['address'],
      fields: ['address_components', 'geometry', 'formatted_address'],
      bounds: lyonBounds,
      strictBounds: true,
      componentRestrictions: { country: 'fr' },
    });

    autocomplete.addListener('place_changed', () => {
      const place = autocomplete.getPlace();
      if (!place.geometry) return;

      const data = extractAddressData(place);
      onPlaceSelectRef.current(data);
    });

    autocompleteRef.current = autocomplete;
  }, [isLoaded]);

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-xs font-semibold uppercase tracking-widest text-muted">
          {label}
        </label>
      )}
      <input
        ref={inputRef}
        type="text"
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete="off"
        className={`w-full px-4 py-3 rounded-xl border-2 border-ink/10 bg-surface text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none transition-colors ${
          error ? 'border-coral' : ''
        }`}
      />
      {error && <span className="text-xs text-coral">{error}</span>}
    </div>
  );
}

export default AddressAutocomplete;
