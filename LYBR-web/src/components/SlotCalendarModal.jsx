import { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import {
  format,
  addMonths,
  subMonths,
  isSameMonth,
  isSameDay,
  isToday,
  parseISO,
} from 'date-fns';
import { getDateLocale } from '../i18n';
import { ChevronLeft, ChevronRight, Xmark, CalendarDays } from './icons';
import { generateCalendarDays, getWeekdayHeaders } from '../lib/calendarUtils';
import SlotCard from './SlotCard';

const TEAL = '#14b8a6';
const RED = '#FB350E';

function SlotCalendarModal({ slots = [], pricePerHour, onSlotSelect, onClose }) {
  const { t } = useTranslation();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);

  // Only available (non-booked) slots
  const availableSlots = useMemo(() => slots.filter((s) => !s.isBooked), [slots]);

  const slotsByDate = useMemo(() => {
    const grouped = {};
    availableSlots.forEach((slot) => {
      const dateKey = format(parseISO(slot.start), 'yyyy-MM-dd');
      if (!grouped[dateKey]) grouped[dateKey] = [];
      grouped[dateKey].push(slot);
    });
    return grouped;
  }, [availableSlots]);

  // Auto-select first available date on mount
  useEffect(() => {
    if (!selectedDate && availableSlots.length > 0) {
      const firstDate = parseISO(availableSlots[0].start);
      setSelectedDate(firstDate);
      setCurrentMonth(firstDate);
    }
  }, [availableSlots, selectedDate]);

  // Close on Escape
  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const calendarDays = useMemo(() => generateCalendarDays(currentMonth), [currentMonth]);
  const weekDayHeaders = useMemo(() => getWeekdayHeaders(getDateLocale()), []);

  // Slots for selected date
  const selectedDateSlots = useMemo(() => {
    if (!selectedDate) return [];
    const dateKey = format(selectedDate, 'yyyy-MM-dd');
    return slotsByDate[dateKey] || [];
  }, [selectedDate, slotsByDate]);

  const goToday = () => {
    setCurrentMonth(new Date());
  };

  const modalContent = (
    <div className="fixed inset-0 z-9999">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-dark/80 backdrop-blur-sm"
        onClick={onClose}
        style={{ animation: 'modalFadeIn 200ms ease-out' }}
      />

      {/* Modal Panel */}
      <div className="absolute inset-0 flex items-center justify-center p-4 pointer-events-none">
        <div
          className="relative w-full max-w-md max-h-[85vh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto"
          style={{ animation: 'modalSlideUp 350ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-dark/5 shrink-0">
            <div className="flex items-center gap-2">
              <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="w-8 h-8 rounded-lg hover:bg-dark/5 flex items-center justify-center transition-colors">
                <ChevronLeft className="w-4 h-4 text-dark" />
              </button>
              <h2 className="font-display text-base text-dark min-w-[140px] text-center">
                {format(currentMonth, 'MMMM yyyy', { locale: getDateLocale() })}
              </h2>
              <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="w-8 h-8 rounded-lg hover:bg-dark/5 flex items-center justify-center transition-colors">
                <ChevronRight className="w-4 h-4 text-dark" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={goToday}
                className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider rounded-lg border transition-colors"
                style={{ color: RED, borderColor: `${RED}40` }}
              >
                {t('calendar.today', 'Today')}
              </button>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-dark/8 hover:bg-dark/15 flex items-center justify-center transition-colors"
              >
                <Xmark className="w-4 h-4 text-dark" />
              </button>
            </div>
          </div>

          {/* Month Calendar */}
          <div className="px-4 pt-3 pb-2 shrink-0">
            {/* Weekday headers */}
            <div className="grid grid-cols-7 mb-1">
              {weekDayHeaders.map((day) => (
                <div key={day} className="text-center text-[10px] font-semibold uppercase tracking-wider text-muted py-1">
                  {day}
                </div>
              ))}
            </div>

            {/* Day cells */}
            <div className="grid grid-cols-7 gap-0.5">
              {calendarDays.map((day, idx) => {
                const dateKey = format(day, 'yyyy-MM-dd');
                const daySlots = slotsByDate[dateKey] || [];
                const hasSlots = daySlots.length > 0;
                const isCurrentMonth = isSameMonth(day, currentMonth);
                const isSelected = selectedDate && isSameDay(day, selectedDate);
                const isDayToday = isToday(day);

                return (
                  <button
                    key={idx}
                    onClick={() => hasSlots && setSelectedDate(day)}
                    className={`relative flex flex-col items-center py-1.5 rounded-lg transition-all ${
                      isCurrentMonth ? '' : 'opacity-30'
                    } ${hasSlots ? 'cursor-pointer hover:bg-teal-50' : 'cursor-default'} ${
                      isSelected ? 'bg-teal-50 ring-2 ring-teal-400' : ''
                    }`}
                  >
                    <span
                      className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-sm font-medium ${
                        isDayToday ? 'text-white' : isSelected ? 'text-teal-700 font-bold' : isCurrentMonth ? 'text-dark' : 'text-muted'
                      }`}
                      style={isDayToday ? { backgroundColor: RED } : {}}
                    >
                      {format(day, 'd')}
                    </span>
                    {/* Availability dot */}
                    {hasSlots && (
                      <span
                        className="w-1.5 h-1.5 rounded-full mt-0.5"
                        style={{ backgroundColor: TEAL }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Slot List */}
          <div className="flex-1 overflow-auto border-t border-dark/5">
            {selectedDate ? (
              <div className="p-4">
                <p className="text-xs font-semibold text-dark mb-3">
                  {format(selectedDate, 'EEEE, MMMM d', { locale: getDateLocale() })}
                  {selectedDateSlots.length > 0 && (
                    <span className="text-muted font-normal ml-2">
                      {selectedDateSlots.length} {t('availability.available', 'available')}
                    </span>
                  )}
                </p>

                {selectedDateSlots.length > 0 ? (
                  <div className="space-y-2">
                    {selectedDateSlots.map((slot) => (
                      <SlotCard key={slot.id} slot={slot} pricePerHour={pricePerHour} onClick={onSlotSelect} />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted text-center py-6">
                    {t('booking.noSlotsForDate', 'No available slots on this date')}
                  </p>
                )}
              </div>
            ) : availableSlots.length === 0 ? (
              <div className="text-center py-8 text-muted">
                <CalendarDays className="w-8 h-8 mx-auto mb-2 opacity-20" />
                <p className="text-xs font-medium">{t('booking.noSlotsAvailable', 'No available slots')}</p>
                <p className="text-[11px] mt-1 opacity-70">{t('booking.checkBackLater', 'Check back later for new availability')}</p>
              </div>
            ) : (
              <div className="text-center py-8 text-muted">
                <CalendarDays className="w-8 h-8 mx-auto mb-2 opacity-20" />
                <p className="text-xs">{t('booking.selectDateToSee', 'Select a date to see available slots')}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

export default SlotCalendarModal;
