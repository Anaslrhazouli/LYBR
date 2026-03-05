import { useState, useMemo } from 'react';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, addMonths, subMonths, isSameMonth, isSameDay, isBefore, startOfDay } from 'date-fns';
import { getDateLocale } from '../i18n';
import { ChevronLeft, ChevronRight } from './icons';

export default function MiniCalendar({ selectedDates = [], onToggleDate, slotDates = [], minDate, focusedDate }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const today = startOfDay(new Date());
  const min = minDate ? startOfDay(new Date(minDate)) : today;
  const locale = getDateLocale();

  const dayHeaders = useMemo(() => {
    const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(weekStart, i);
      return format(d, 'EEE', { locale });
    });
  }, [locale]);

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

    const days = [];
    let day = calStart;
    while (day <= calEnd) {
      days.push(new Date(day));
      day = addDays(day, 1);
    }
    return days;
  }, [currentMonth]);

  const isSelected = (d) => selectedDates.includes(format(d, 'yyyy-MM-dd'));
  const isFocused = (d) => focusedDate === format(d, 'yyyy-MM-dd');
  const hasSlot = (d) => slotDates.includes(format(d, 'yyyy-MM-dd'));
  const isPast = (d) => isBefore(d, min);

  return (
    <div className="select-none">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display text-lg text-dark capitalize">
          {format(currentMonth, 'MMMM yyyy', { locale })}
        </h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            className="w-8 h-8 rounded-lg hover:bg-dark/5 flex items-center justify-center transition-colors"
          >
            <ChevronLeft className="w-4 h-4 text-dark" />
          </button>
          <button
            type="button"
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            className="w-8 h-8 rounded-lg hover:bg-dark/5 flex items-center justify-center transition-colors"
          >
            <ChevronRight className="w-4 h-4 text-dark" />
          </button>
        </div>
      </div>

      {/* Day labels */}
      <div className="grid grid-cols-7 mb-1">
        {dayHeaders.map((label, i) => (
          <div
            key={label + i}
            className="text-center text-xs font-semibold uppercase tracking-wider text-muted py-1.5"
          >
            {label}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1">
        {calendarDays.map((d, idx) => {
          const inMonth = isSameMonth(d, currentMonth);
          const selected = isSelected(d);
          const focused = isFocused(d);
          const past = !inMonth || isPast(d);
          const isDayToday = isSameDay(d, today);
          const slot = hasSlot(d);

          return (
            <button
              key={idx}
              type="button"
              disabled={past}
              onClick={() => onToggleDate(format(d, 'yyyy-MM-dd'))}
              className={`
                relative p-1.5 rounded-xl border-2 transition-all text-center min-h-11
                ${inMonth ? '' : 'opacity-0 pointer-events-none'}
                ${past && inMonth ? 'opacity-40 cursor-not-allowed border-transparent' : ''}
                ${!past && !selected && !focused ? 'border-transparent hover:border-dark/10 cursor-pointer' : ''}
                ${selected ? 'border-primary ring-2 ring-primary/20 bg-primary/5' : ''}
                ${focused && !selected ? 'border-primary/40 bg-primary/5' : ''}
                ${isDayToday && !selected && !focused ? 'border-primary/30' : ''}
              `}
            >
              <span
                className={`
                  inline-flex items-center justify-center w-7 h-7 rounded-full text-sm font-medium
                  ${isDayToday ? 'bg-primary text-white' : 'text-dark'}
                  ${selected ? 'text-primary font-semibold' : ''}
                  ${focused && !selected ? 'text-primary font-semibold' : ''}
                `}
              >
                {format(d, 'd')}
              </span>
              {/* Slot dot indicator */}
              {slot && (
                <div className="flex justify-center mt-0.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${selected ? 'bg-coral' : 'bg-coral/60'}`} />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
