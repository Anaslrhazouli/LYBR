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
  isSameMonth,
  isSameDay,
  isToday,
  parseISO,
} from 'date-fns';
import { getDateLocale } from '../i18n';
import { Card } from './ui';
import { ChevronLeft, ChevronRight, CalendarDays, Clock, User, LocationDot } from './icons';

// Same style as BookingsBoard list view
const statusConfig = {
  pending: { bg: 'bg-warning/15', text: 'text-warning', key: 'pending' },
  confirmed: { bg: 'bg-success/15', text: 'text-success', key: 'confirmed' },
  cancelled: { bg: 'bg-coral/15', text: 'text-coral', key: 'cancelled' },
  refunded: { bg: 'bg-blue-50', text: 'text-blue-600', key: 'refunded' },
};

function BookingsCalendar({ bookings = [], onBookingClick, userRole }) {
  const { t } = useTranslation();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);

  // Helper to get studio address as string
  const getStudioAddress = (studio) => {
    if (!studio?.address) return null;
    const addr = studio.address;
    if (typeof addr === 'string') return addr;
    // If address is an object with city, street, etc.
    const parts = [addr.street, addr.city, addr.state].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : null;
  };

  // Group bookings by date
  const bookingsByDate = useMemo(() => {
    const grouped = {};
    bookings.forEach((booking) => {
      const dateKey = format(parseISO(booking.slotStart), 'yyyy-MM-dd');
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(booking);
    });
    return grouped;
  }, [bookings]);

  // Generate calendar days
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart, { weekStartsOn: 1 }); // Monday start
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

    const days = [];
    let day = startDate;

    while (day <= endDate) {
      days.push(day);
      day = addDays(day, 1);
    }

    return days;
  }, [currentMonth]);

  // Get bookings for selected date
  const selectedDateBookings = useMemo(() => {
    if (!selectedDate) return [];
    const dateKey = format(selectedDate, 'yyyy-MM-dd');
    return bookingsByDate[dateKey] || [];
  }, [selectedDate, bookingsByDate]);

  const weekDays = useMemo(() => {
    const days = [];
    const start = startOfWeek(new Date(), { weekStartsOn: 1 });
    for (let i = 0; i < 7; i++) {
      days.push(format(addDays(start, i), 'EEE', { locale: getDateLocale() }));
    }
    return days;
  }, []);

  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const goToToday = () => {
    setCurrentMonth(new Date());
    setSelectedDate(new Date());
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Calendar Grid */}
      <div className="lg:col-span-2">
        <Card>
          <Card.Body className="p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-2xl text-dark">
                {format(currentMonth, 'MMMM yyyy', { locale: getDateLocale() })}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={goToToday}
                  className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary hover:bg-primary/10 rounded-lg transition-colors"
                >
                  {t('calendar.today')}
                </button>
                <button
                  onClick={prevMonth}
                  className="w-9 h-9 rounded-lg hover:bg-dark/5 flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-5 h-5 text-dark" />
                </button>
                <button
                  onClick={nextMonth}
                  className="w-9 h-9 rounded-lg hover:bg-dark/5 flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-5 h-5 text-dark" />
                </button>
              </div>
            </div>

            {/* Weekday Headers */}
            <div className="grid grid-cols-7 mb-2">
              {weekDays.map((day) => (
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

                // Count by status
                const confirmedCount = dayBookings.filter((b) => b.status === 'confirmed').length;
                const pendingCount = dayBookings.filter((b) => b.status === 'pending').length;
                const cancelledCount = dayBookings.filter((b) => b.status === 'cancelled').length;
                const totalCount = dayBookings.length;

                return (
                  <button
                    key={idx}
                    onClick={() => setSelectedDate(day)}
                    className={`
                      relative min-h-20 p-2 rounded-xl border-2 transition-all text-left
                      ${isCurrentMonth ? 'bg-surface' : 'bg-dark/3 opacity-50'}
                      ${isSelected ? 'border-primary ring-2 ring-primary/20' : 'border-transparent hover:border-dark/10'}
                      ${isDayToday && !isSelected ? 'border-primary/30' : ''}
                    `}
                  >
                    {/* Day Number */}
                    <div className="flex items-start justify-between">
                      <span
                        className={`
                          inline-flex items-center justify-center w-7 h-7 rounded-full text-sm font-medium
                          ${isDayToday ? 'bg-primary text-white' : 'text-dark'}
                          ${!isCurrentMonth ? 'text-muted' : ''}
                        `}
                      >
                        {format(day, 'd')}
                      </span>
                      {/* Total badge */}
                      {totalCount > 0 && (
                        <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-dark text-white text-[10px] font-bold">
                          {totalCount}
                        </span>
                      )}
                    </div>

                    {/* Booking Status Dots */}
                    {dayBookings.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {confirmedCount > 0 && (
                          <div className="flex items-center gap-0.5 bg-success/15 px-1.5 py-0.5 rounded-full">
                            <span className="w-1.5 h-1.5 rounded-full bg-success"></span>
                            <span className="text-[9px] font-semibold text-success">{confirmedCount}</span>
                          </div>
                        )}
                        {pendingCount > 0 && (
                          <div className="flex items-center gap-0.5 bg-warning/15 px-1.5 py-0.5 rounded-full">
                            <span className="w-1.5 h-1.5 rounded-full bg-warning"></span>
                            <span className="text-[9px] font-semibold text-warning">{pendingCount}</span>
                          </div>
                        )}
                        {cancelledCount > 0 && (
                          <div className="flex items-center gap-0.5 bg-coral/15 px-1.5 py-0.5 rounded-full">
                            <span className="w-1.5 h-1.5 rounded-full bg-coral"></span>
                            <span className="text-[9px] font-semibold text-coral">{cancelledCount}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="flex items-center gap-6 mt-6 pt-4 border-t border-dark/5">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-success"></span>
                <span className="text-xs text-muted">{t('calendar.confirmed')}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-warning"></span>
                <span className="text-xs text-muted">{t('calendar.pending')}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-coral"></span>
                <span className="text-xs text-muted">{t('calendar.cancelled')}</span>
              </div>
            </div>
          </Card.Body>
        </Card>
      </div>

      {/* Selected Day Details */}
      <div className="lg:col-span-1">
        <Card className="sticky top-6">
          <Card.Body className="p-6">
            <h3 className="font-display text-xl text-dark mb-4">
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
                  const status = statusConfig[booking.status] || statusConfig.pending;
                  return (
                    <button
                      key={booking.id}
                      onClick={() => onBookingClick?.(booking)}
                      className="w-full text-left p-4 rounded-xl border-2 border-dark/10 transition-all bg-surface hover:border-dark/20 hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <span className="font-semibold text-dark text-sm line-clamp-1">
                          {booking.studio?.name || t('calendar.unknownStudio')}
                        </span>
                        {/* Status badge - same style as list view */}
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
                          {' → '}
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
      </div>
    </div>
  );
}

export default BookingsCalendar;
