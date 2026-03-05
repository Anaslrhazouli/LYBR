import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  isSameMonth,
  isSameDay,
  isToday,
  parseISO,
  getHours,
  getMinutes,
  differenceInMinutes,
} from 'date-fns';
import { getDateLocale } from '../i18n';
import { Card } from './ui';
import { ChevronLeft, ChevronRight, CalendarDays, Clock, User, LocationDot } from './icons';

const statusConfig = {
  confirmed: { bg: 'bg-success/12', text: 'text-success', dot: 'bg-success', border: 'border-success/25', key: 'confirmed' },
  cancelled: { bg: 'bg-coral/10', text: 'text-coral', dot: 'bg-coral', border: 'border-coral/20', key: 'cancelled' },
  refunded: { bg: 'bg-blue-50', text: 'text-blue-600', dot: 'bg-blue-500', border: 'border-blue-200', key: 'refunded' },
};

const legendByRole = {
  host: ['confirmed', 'cancelled', 'refunded'],
  artist: ['confirmed', 'refunded'],
};

const HOUR_HEIGHT = 28; // px per hour
const START_HOUR = 7;
const END_HOUR = 23;

function BookingsCalendar({ bookings = [], onBookingClick, userRole }) {
  const { t } = useTranslation();
  const [viewMode, setViewMode] = useState('week');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [currentWeekStart, setCurrentWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [selectedDate, setSelectedDate] = useState(new Date());

  const getStudioAddress = (studio) => {
    if (!studio?.address) return null;
    const addr = studio.address;
    if (typeof addr === 'string') return addr;
    const parts = [addr.street, addr.city, addr.state].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : null;
  };

  // Group bookings by date
  const bookingsByDate = useMemo(() => {
    const grouped = {};
    bookings.forEach((booking) => {
      const dateKey = format(parseISO(booking.slotStart), 'yyyy-MM-dd');
      if (!grouped[dateKey]) grouped[dateKey] = [];
      grouped[dateKey].push(booking);
    });
    return grouped;
  }, [bookings]);

  // Week days for current week
  const weekDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      days.push(addDays(currentWeekStart, i));
    }
    return days;
  }, [currentWeekStart]);

  // Month calendar days
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const start = startOfWeek(monthStart, { weekStartsOn: 1 });
    const end = endOfWeek(monthEnd, { weekStartsOn: 1 });
    const days = [];
    let day = start;
    while (day <= end) {
      days.push(day);
      day = addDays(day, 1);
    }
    return days;
  }, [currentMonth]);

  // Weekday headers
  const weekDayHeaders = useMemo(() => {
    const days = [];
    const start = startOfWeek(new Date(), { weekStartsOn: 1 });
    for (let i = 0; i < 7; i++) {
      days.push(format(addDays(start, i), 'EEE', { locale: getDateLocale() }));
    }
    return days;
  }, []);

  // Selected date bookings
  const selectedDateBookings = useMemo(() => {
    if (!selectedDate) return [];
    const dateKey = format(selectedDate, 'yyyy-MM-dd');
    return bookingsByDate[dateKey] || [];
  }, [selectedDate, bookingsByDate]);

  // Hours array for time grid
  const hours = useMemo(() => {
    const h = [];
    for (let i = START_HOUR; i <= END_HOUR; i++) h.push(i);
    return h;
  }, []);

  // Navigation
  const goToToday = () => {
    setCurrentMonth(new Date());
    setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }));
    setSelectedDate(new Date());
  };

  const goPrev = () => {
    if (viewMode === 'week') setCurrentWeekStart(subWeeks(currentWeekStart, 1));
    else setCurrentMonth(subMonths(currentMonth, 1));
  };

  const goNext = () => {
    if (viewMode === 'week') setCurrentWeekStart(addWeeks(currentWeekStart, 1));
    else setCurrentMonth(addMonths(currentMonth, 1));
  };

  // Week view title: "Mar 3 - 9, 2026"
  const weekEnd = addDays(currentWeekStart, 6);
  const weekTitle = isSameMonth(currentWeekStart, weekEnd)
    ? `${format(currentWeekStart, 'MMM d', { locale: getDateLocale() })} - ${format(weekEnd, 'd, yyyy', { locale: getDateLocale() })}`
    : `${format(currentWeekStart, 'MMM d', { locale: getDateLocale() })} - ${format(weekEnd, 'MMM d, yyyy', { locale: getDateLocale() })}`;

  // Compute booking position in the time grid
  const getBookingStyle = (booking) => {
    const start = parseISO(booking.slotStart);
    const end = parseISO(booking.slotEnd);
    const startMinutes = getHours(start) * 60 + getMinutes(start);
    const endMinutes = getHours(end) * 60 + getMinutes(end);
    const top = ((startMinutes - START_HOUR * 60) / 60) * HOUR_HEIGHT;
    const height = Math.max(((endMinutes - startMinutes) / 60) * HOUR_HEIGHT, 24);
    return { top: `${top}px`, height: `${height}px` };
  };

  // Handle overlapping bookings in a day column
  const getOverlapGroups = (dayBookings) => {
    if (!dayBookings?.length) return [];
    const sorted = [...dayBookings].sort((a, b) =>
      new Date(a.slotStart) - new Date(b.slotStart)
    );
    const groups = [];
    let currentGroup = [sorted[0]];

    for (let i = 1; i < sorted.length; i++) {
      const prev = currentGroup[currentGroup.length - 1];
      if (new Date(sorted[i].slotStart) < new Date(prev.slotEnd)) {
        currentGroup.push(sorted[i]);
      } else {
        groups.push(currentGroup);
        currentGroup = [sorted[i]];
      }
    }
    groups.push(currentGroup);
    return groups;
  };

  const renderSelectedDayPanel = () => (
    <Card className="sticky top-6">
      <Card.Body className="p-6">
        <h3 className="font-display text-xl text-dark mb-4 flex items-center gap-2">
          <span className="w-1.5 h-6 rounded-full bg-coral inline-block" />
          {selectedDate
            ? format(selectedDate, 'EEEE, MMMM d', { locale: getDateLocale() })
            : t('calendar.selectDate')}
        </h3>

        {!selectedDate ? (
          <p className="text-sm text-muted">{t('calendar.clickToView')}</p>
        ) : selectedDateBookings.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-dark/5 flex items-center justify-center">
              <CalendarDays className="w-8 h-8 text-muted" />
            </div>
            <p className="text-sm text-muted">{t('calendar.noBookings')}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {selectedDateBookings.map((booking) => {
              const status = statusConfig[booking.status] || statusConfig.confirmed;
              return (
                <button
                  key={booking.id}
                  onClick={() => onBookingClick?.(booking)}
                  className="w-full text-left p-4 rounded-xl border-2 border-dark/10 transition-all bg-surface hover:border-dark/20 hover:shadow-md cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className="font-semibold text-dark text-sm line-clamp-1">
                      {booking.studio?.name || t('calendar.unknownStudio')}
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full ${status.bg} ${status.text} shrink-0`}
                    >
                      {t(`bookings.${status.key}`)}
                    </span>
                  </div>
                  <div className="text-xs text-muted space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {format(parseISO(booking.slotStart), 'h:mm a', { locale: getDateLocale() })}
                      {' \u2192 '}
                      {format(parseISO(booking.slotEnd), 'h:mm a', { locale: getDateLocale() })}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {userRole === 'host' ? (
                        <User className="w-3.5 h-3.5" />
                      ) : (
                        <LocationDot className="w-3.5 h-3.5" />
                      )}
                      {userRole === 'host'
                        ? (booking.artist?.name || t('calendar.unknownArtist'))
                        : (getStudioAddress(booking.studio) || t('calendar.noAddress'))
                      }
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </Card.Body>
    </Card>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Main Calendar Area */}
      <div className="lg:col-span-3">
        <Card>
          <Card.Body className="p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div className="w-1 h-8 rounded-full bg-coral" />
                <h2 className="font-display text-2xl text-dark">
                  {viewMode === 'week'
                    ? weekTitle
                    : format(currentMonth, 'MMMM yyyy', { locale: getDateLocale() })
                  }
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {/* Week/Month Toggle */}
                <div className="flex items-center rounded-lg border-2 border-dark/10 bg-surface-raised p-0.5">
                  <button
                    onClick={() => setViewMode('week')}
                    className={`px-3 py-1 rounded-md text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                      viewMode === 'week'
                        ? 'bg-dark text-white shadow-sm'
                        : 'text-muted hover:text-dark'
                    }`}
                  >
                    {t('calendar.week')}
                  </button>
                  <button
                    onClick={() => setViewMode('month')}
                    className={`px-3 py-1 rounded-md text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                      viewMode === 'month'
                        ? 'bg-dark text-white shadow-sm'
                        : 'text-muted hover:text-dark'
                    }`}
                  >
                    {t('calendar.month')}
                  </button>
                </div>

                <button
                  onClick={goToToday}
                  className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-coral border border-coral/30 hover:bg-coral hover:text-white rounded-lg transition-colors cursor-pointer"
                >
                  {t('calendar.today')}
                </button>
                <button
                  onClick={goPrev}
                  className="w-9 h-9 rounded-lg hover:bg-coral/10 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5 text-dark" />
                </button>
                <button
                  onClick={goNext}
                  className="w-9 h-9 rounded-lg hover:bg-coral/10 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5 text-dark" />
                </button>
              </div>
            </div>

            {/* ========== WEEKLY VIEW ========== */}
            {viewMode === 'week' && (
              <div className="overflow-y-auto max-h-[420px]" style={{ scrollbarGutter: 'stable' }}>
                {/* Day Header Row */}
                <div className="grid grid-cols-[42px_repeat(7,1fr)] border-b border-dark/10 sticky top-0 z-30 bg-white">
                  <div /> {/* Empty corner for time gutter */}
                  {weekDays.map((day) => {
                    const isDayToday = isToday(day);
                    const isSelected = selectedDate && isSameDay(day, selectedDate);
                    return (
                      <button
                        key={day.toISOString()}
                        onClick={() => setSelectedDate(day)}
                        className={`text-center py-2 transition-colors cursor-pointer ${
                          isSelected ? 'bg-primary/5' : 'hover:bg-dark/3'
                        }`}
                      >
                        <p className={`text-[10px] font-semibold uppercase tracking-wider ${isDayToday ? 'text-coral' : 'text-muted'}`}>
                          {format(day, 'EEE', { locale: getDateLocale() })}
                        </p>
                        <div className="mt-0.5 flex items-center justify-center">
                          <span
                            className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${
                              isDayToday
                                ? 'bg-coral text-white'
                                : isSelected
                                ? 'bg-primary/10 text-primary'
                                : 'text-dark'
                            }`}
                          >
                            {format(day, 'd')}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Time Grid */}
                <div className="grid grid-cols-[42px_repeat(7,1fr)] relative">
                  {/* Time Labels */}
                  <div className="relative" style={{ height: `${hours.length * HOUR_HEIGHT}px` }}>
                    {hours.map((hour) => (
                      <div
                        key={hour}
                        className="absolute right-0 pr-1.5 text-[9px] text-muted/60 font-medium"
                        style={{ top: `${(hour - START_HOUR) * HOUR_HEIGHT}px`, transform: 'translateY(-50%)' }}
                      >
                        {`${hour}:00`}
                      </div>
                    ))}
                  </div>

                  {/* Day Columns */}
                  {weekDays.map((day) => {
                    const dateKey = format(day, 'yyyy-MM-dd');
                    const dayBookings = bookingsByDate[dateKey] || [];
                    const isDayToday = isToday(day);
                    const overlapGroups = getOverlapGroups(dayBookings);

                    return (
                      <div
                        key={dateKey}
                        className={`relative border-l border-dark/5 ${isDayToday ? 'bg-coral/3' : ''}`}
                        style={{ height: `${hours.length * HOUR_HEIGHT}px` }}
                        onClick={() => setSelectedDate(day)}
                      >
                        {/* Hour grid lines */}
                        {hours.map((hour) => (
                          <div
                            key={hour}
                            className="absolute w-full border-t border-dark/5"
                            style={{ top: `${(hour - START_HOUR) * HOUR_HEIGHT}px` }}
                          />
                        ))}

                        {/* Current time indicator */}
                        {isDayToday && (() => {
                          const now = new Date();
                          const nowMinutes = getHours(now) * 60 + getMinutes(now);
                          const top = ((nowMinutes - START_HOUR * 60) / 60) * HOUR_HEIGHT;
                          if (top < 0 || top > hours.length * HOUR_HEIGHT) return null;
                          return (
                            <div
                              className="absolute left-0 right-0 z-20 pointer-events-none"
                              style={{ top: `${top}px` }}
                            >
                              <div className="flex items-center">
                                <div className="w-2.5 h-2.5 rounded-full bg-coral -ml-1.5 shrink-0" />
                                <div className="h-[2px] flex-1 bg-coral" />
                              </div>
                            </div>
                          );
                        })()}

                        {/* Booking Cards */}
                        {overlapGroups.map((group, gIdx) => {
                          const maxVisible = 2;
                          const visible = group.slice(0, maxVisible);
                          const overflow = group.length - maxVisible;

                          return visible.map((booking, idx) => {
                            const style = getBookingStyle(booking);
                            const status = statusConfig[booking.status] || statusConfig.confirmed;
                            const cols = Math.min(group.length, maxVisible);
                            const colWidth = Math.floor(88 / cols);
                            const width = `${colWidth}%`;
                            const left = `${6 + idx * colWidth}%`;
                            const durationMins = differenceInMinutes(parseISO(booking.slotEnd), parseISO(booking.slotStart));
                            const isCompact = durationMins < 60;

                            return (
                              <button
                                key={booking.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onBookingClick?.(booking);
                                }}
                                className={`absolute z-10 rounded-lg ${status.bg} border ${status.border} p-1.5 overflow-hidden transition-all hover:shadow-md hover:brightness-95 cursor-pointer`}
                                style={{
                                  ...style,
                                  width,
                                  left,
                                }}
                                title={`${booking.studio?.name || 'Studio'} \u2022 ${format(parseISO(booking.slotStart), 'h:mm a')} - ${format(parseISO(booking.slotEnd), 'h:mm a')}`}
                              >
                                {isCompact ? (
                                  <p className={`text-[10px] font-bold ${status.text} truncate`}>
                                    {booking.studio?.name || 'Studio'} \u2022 {format(parseISO(booking.slotStart), 'h:mm', { locale: getDateLocale() })}
                                  </p>
                                ) : (
                                  <>
                                    <p className={`text-xs font-bold ${status.text} truncate leading-tight`}>
                                      {booking.studio?.name || 'Studio'}
                                    </p>
                                    <p className={`text-[10px] ${status.text} opacity-70 mt-0.5`}>
                                      {format(parseISO(booking.slotStart), 'h:mm', { locale: getDateLocale() })} - {format(parseISO(booking.slotEnd), 'h:mm a', { locale: getDateLocale() })}
                                    </p>
                                    {userRole === 'host' && booking.artist?.name && (
                                      <p className={`text-[10px] ${status.text} opacity-50 mt-0.5 truncate`}>
                                        {booking.artist.name}
                                      </p>
                                    )}
                                  </>
                                )}
                                {/* "+N more" badge on the last visible card */}
                                {idx === cols - 1 && overflow > 0 && (
                                  <div className="absolute bottom-0.5 right-1 bg-coral text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full shadow-sm">
                                    +{overflow}
                                  </div>
                                )}
                              </button>
                            );
                          });
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ========== MONTHLY VIEW ========== */}
            {viewMode === 'month' && (
              <>
                {/* Weekday Headers */}
                <div className="grid grid-cols-7 mb-2">
                  {weekDayHeaders.map((day) => (
                    <div
                      key={day}
                      className="text-center text-xs font-semibold uppercase tracking-wider text-muted py-2"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar Days */}
                <div className="grid grid-cols-7 gap-1">
                  {calendarDays.map((day, idx) => {
                    const dateKey = format(day, 'yyyy-MM-dd');
                    const dayBookings = bookingsByDate[dateKey] || [];
                    const isCurrentMonth = isSameMonth(day, currentMonth);
                    const isSelected = selectedDate && isSameDay(day, selectedDate);
                    const isDayToday = isToday(day);

                    const visibleStatuses = legendByRole[userRole] || legendByRole.artist;
                    const countByStatus = {};
                    for (const s of visibleStatuses) {
                      const c = dayBookings.filter((b) => b.status === s).length;
                      if (c > 0) countByStatus[s] = c;
                    }
                    const totalCount = dayBookings.length;

                    return (
                      <button
                        key={idx}
                        onClick={() => setSelectedDate(day)}
                        className={`
                          relative min-h-20 p-2 rounded-xl border-2 transition-all text-left cursor-pointer
                          ${isCurrentMonth ? 'bg-surface' : 'bg-dark/3 opacity-50'}
                          ${isSelected ? 'border-primary ring-2 ring-primary/20' : 'border-transparent hover:border-dark/10'}
                          ${isDayToday && !isSelected ? 'border-coral/30' : ''}
                        `}
                      >
                        <div className="flex items-start justify-between">
                          <span
                            className={`
                              inline-flex items-center justify-center w-7 h-7 rounded-full text-sm font-medium
                              ${isDayToday ? 'bg-coral text-white' : 'text-dark'}
                              ${!isCurrentMonth ? 'text-muted' : ''}
                            `}
                          >
                            {format(day, 'd')}
                          </span>
                          {totalCount > 0 && (
                            <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-coral text-white text-[10px] font-bold">
                              {totalCount}
                            </span>
                          )}
                        </div>

                        {Object.keys(countByStatus).length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {Object.entries(countByStatus).map(([status, count]) => {
                              const cfg = statusConfig[status];
                              return (
                                <div key={status} className={`flex items-center gap-0.5 ${cfg.bg} px-1.5 py-0.5 rounded-full`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`}></span>
                                  <span className={`text-[9px] font-semibold ${cfg.text}`}>{count}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* Legend */}
            <div className="flex items-center gap-6 mt-6 pt-4 border-t-2 border-coral/10">
              {(legendByRole[userRole] || legendByRole.artist).map((status) => {
                const cfg = statusConfig[status];
                return (
                  <div key={status} className="flex items-center gap-2">
                    <span className={`w-3 h-3 rounded-full ${cfg.dot}`}></span>
                    <span className="text-xs text-muted">{t(`calendar.${cfg.key}`)}</span>
                  </div>
                );
              })}
            </div>
          </Card.Body>
        </Card>
      </div>

      {/* Selected Day Details Panel */}
      <div className="lg:col-span-1">
        {renderSelectedDayPanel()}
      </div>
    </div>
  );
}

export default BookingsCalendar;
