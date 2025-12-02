import { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { format, addMinutes, differenceInMinutes } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { getDateLocale } from '../i18n';

/**
 * BookingModal - Clean booking experience with dropdowns
 * Single interface: Start time + End time selectors
 */
export function BookingModal({ slot, studio, onClose, onConfirm, isLoading }) {
  const { t } = useTranslation();
  const [startIndex, setStartIndex] = useState(0);
  const [endIndex, setEndIndex] = useState(2);

  // Parse slot boundaries
  const slotStart = useMemo(() => slot?.start ? new Date(slot.start) : null, [slot?.start]);
  const slotEnd = useMemo(() => slot?.end ? new Date(slot.end) : null, [slot?.end]);

  // Generate 30-min interval timestamps
  const timeSlots = useMemo(() => {
    if (!slotStart || !slotEnd) return [];
    const slots = [];
    let current = new Date(slotStart);
    while (current <= slotEnd) {
      slots.push(new Date(current));
      current = addMinutes(current, 30);
    }
    return slots;
  }, [slotStart, slotEnd]);

  // Reset when slot changes
  useEffect(() => {
    setStartIndex(0);
    setEndIndex(Math.min(2, timeSlots.length - 1));
  }, [slot?.id, timeSlots.length]);

  // Ensure endIndex is always after startIndex (min 1 hour = 2 slots)
  useEffect(() => {
    if (endIndex <= startIndex + 1) {
      setEndIndex(Math.min(startIndex + 2, timeSlots.length - 1));
    }
  }, [startIndex, endIndex, timeSlots.length]);

  // Calculate booking details
  const booking = useMemo(() => {
    if (!slotStart || !slotEnd || timeSlots.length < 2) return null;
    
    const start = timeSlots[startIndex] || slotStart;
    const end = timeSlots[endIndex] || slotEnd;
    
    const mins = differenceInMinutes(end, start);
    if (mins < 60) return null;
    
    const hours = mins / 60;
    const price = hours * Number(studio?.priceHour || 0);
    
    return { start, end, hours, price };
  }, [startIndex, endIndex, timeSlots, slotStart, slotEnd, studio?.priceHour]);

  const handleConfirm = () => {
    if (!booking) return;
    onConfirm({
      slotId: slot.id,
      requestedStart: booking.start.toISOString(),
      requestedEnd: booking.end.toISOString(),
    });
  };

  const formatDuration = (hours) => {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    if (m === 0) return `${h} ${h > 1 ? t('studio.hours') : t('studio.hour')}`;
    return `${h}h ${m}m`;
  };

  if (!slot || !studio || !slotStart || !slotEnd) return null;

  const pricePerHour = Number(studio.priceHour || 0);
  
  // Valid start times (all except last 2 slots to ensure min 1h booking)
  const startOptions = timeSlots.slice(0, -2);
  // Valid end times (at least 1 hour after selected start)
  const endOptions = timeSlots.slice(startIndex + 2);

  const modalContent = (
    <div className="fixed inset-0 z-9999">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-dark/70 backdrop-blur-md"
        onClick={onClose}
        style={{ animation: 'modalFadeIn 200ms ease-out' }}
      />
      
      {/* Modal */}
      <div className="absolute inset-0 flex items-center justify-center p-4 pointer-events-none">
        <div 
          className="relative bg-light text-dark rounded-3xl shadow-2xl w-full max-w-md pointer-events-auto overflow-hidden border border-dark/10"
          style={{ animation: 'modalSlideUp 350ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        >
          {/* Close */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-dark/5 hover:bg-dark/10 flex items-center justify-center transition-colors"
          >
            <svg className="w-4 h-4 text-dark" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Header */}
          <div className="px-6 pt-7 pb-5">
            <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase mb-1">
              {t('booking.bookSession')}
            </p>
            <h2 className="text-2xl font-display text-dark leading-tight">
              {studio.name}
            </h2>
            <div className="mt-2 flex items-center gap-3 text-dark/50 text-sm">
              <span className="flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
                </svg>
                {format(slotStart, 'EEE, MMM d', { locale: getDateLocale() })}
              </span>
              <span className="w-1 h-1 rounded-full bg-dark/30" />
              <span>{format(slotStart, 'h:mm a', { locale: getDateLocale() })} – {format(slotEnd, 'h:mm a', { locale: getDateLocale() })}</span>
            </div>
          </div>

          {/* Time Selection - Clean Dropdowns */}
          <div className="px-6 pb-5">
            <div className="grid grid-cols-2 gap-4">
              {/* Start Time Dropdown */}
              <div>
                <label className="block text-xs font-semibold tracking-wider text-dark/40 uppercase mb-2">
                  {t('booking.startAt')}
                </label>
                <div className="relative">
                  <select
                    value={startIndex}
                    onChange={(e) => setStartIndex(Number(e.target.value))}
                    className="w-full appearance-none bg-dark/5 border border-dark/10 rounded-xl px-4 py-3 pr-10 text-dark font-medium focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all cursor-pointer"
                  >
                    {startOptions.map((time, idx) => (
                      <option key={idx} value={idx}>
                        {format(time, 'h:mm a', { locale: getDateLocale() })}
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                    <svg className="w-5 h-5 text-dark/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* End Time Dropdown */}
              <div>
                <label className="block text-xs font-semibold tracking-wider text-dark/40 uppercase mb-2">
                  {t('booking.endAt')}
                </label>
                <div className="relative">
                  <select
                    value={endIndex}
                    onChange={(e) => setEndIndex(Number(e.target.value))}
                    className="w-full appearance-none bg-dark/5 border border-dark/10 rounded-xl px-4 py-3 pr-10 text-dark font-medium focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all cursor-pointer"
                  >
                    {endOptions.map((time, idx) => {
                      const actualIdx = startIndex + 2 + idx;
                      return (
                        <option key={actualIdx} value={actualIdx}>
                          {format(time, 'h:mm a', { locale: getDateLocale() })}
                        </option>
                      );
                    })}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                    <svg className="w-5 h-5 text-dark/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Duration Badge */}
            {booking && (
              <div className="mt-4 flex items-center justify-center">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-full">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="font-semibold">{formatDuration(booking.hours)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Price Summary */}
          {booking && (
            <div className="mx-6 mb-5 p-4 rounded-xl bg-dark/5 border border-dark/10">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs text-dark/50">{t('booking.session')}</p>
                    <p className="text-sm font-medium text-dark">
                      {format(booking.start, 'h:mm a', { locale: getDateLocale() })} → {format(booking.end, 'h:mm a', { locale: getDateLocale() })}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-dark/40">{booking.hours}h × ${pricePerHour}</p>
                </div>
              </div>
              
              <div className="h-px bg-dark/10 mb-3" />
              
              <div className="flex items-end justify-between">
                <span className="text-sm text-dark/50">{t('booking.total')}</span>
                <div className="text-right">
                  <span className="text-3xl font-bold text-dark">${Math.floor(booking.price)}</span>
                  {booking.price % 1 !== 0 && (
                    <span className="text-lg font-bold text-dark/60">.{((booking.price % 1) * 100).toFixed(0).padStart(2, '0')}</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="px-6 pb-7">
            <button
              onClick={handleConfirm}
              disabled={!booking || isLoading}
              className="w-full py-3.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  {t('booking.processing')}
                </>
              ) : (
                <>
                  {t('booking.confirmBooking')}
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </>
              )}
            </button>
            
            <button
              onClick={onClose}
              className="w-full mt-2 py-2 text-dark/50 hover:text-dark text-sm font-medium transition-colors"
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes modalFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes modalSlideUp {
          from { 
            opacity: 0;
            transform: translateY(30px) scale(0.95);
          }
          to { 
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>
    </div>
  );

  return createPortal(modalContent, document.body);
}

export default BookingModal;
