import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Image,
  StyleSheet,
  Dimensions,
} from 'react-native';
import {
  format,
  startOfWeek,
  addDays,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  isSameMonth,
  isSameDay,
  isToday,
  differenceInMinutes,
} from 'date-fns';
import { fr } from 'date-fns/locale';
import { colors } from '../theme';
import { Skeleton } from './ui/Skeleton';
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock,
  LocationDot,
  User,
} from './icons';
import {
  generateCalendarDays,
  getWeekdayHeaders,
  getTimeBlockPosition,
  getOverlapGroups,
} from '../lib/calendarUtils';
// Lightweight booking shape for calendar display — avoids strict type mismatches
// with screen-level interfaces (BookingWithStudio, HostBooking) that extend Booking.
interface CalendarBooking {
  id: string;
  slotStart: string;
  slotEnd: string;
  status: string;
  studio?: {
    name?: string;
    address?: { city?: string; street?: string; [key: string]: any } | string;
    images?: string[];
  };
  artist?: {
    name?: string;
    [key: string]: any;
  };
  [key: string]: any;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// --- Status config (mirrors web) ---
const statusConfig = {
  confirmed: { color: colors.success, bg: `${colors.success}18`, label: 'Confirmée' },
  cancelled: { color: colors.error, bg: `${colors.error}18`, label: 'Annulée' },
  refunded: { color: colors.info, bg: `${colors.info}18`, label: 'Remboursée' },
} as const;

const legendByRole = {
  host: ['confirmed', 'cancelled', 'refunded'] as const,
  artist: ['confirmed', 'refunded'] as const,
};

// --- Week view constants ---
const HOUR_HEIGHT = 28;
const START_HOUR = 7;
const END_HOUR = 23;
const TIME_GUTTER = 36;
const DAY_COL_WIDTH = Math.floor((SCREEN_WIDTH - 32 - TIME_GUTTER) / 7);

interface BookingsCalendarProps {
  bookings: CalendarBooking[];
  role: 'artist' | 'host';
  onBookingPress: (booking: CalendarBooking) => void;
  isLoading?: boolean;
}

type CalendarViewMode = 'week' | 'month';

export default function BookingsCalendar({ bookings, role, onBookingPress, isLoading }: BookingsCalendarProps) {
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [currentWeekStart, setCurrentWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [selectedDate, setSelectedDate] = useState(new Date());

  // Group bookings by date
  const bookingsByDate = useMemo(() => {
    const grouped: Record<string, CalendarBooking[]> = {};
    bookings.forEach((booking) => {
      const dateKey = format(new Date(booking.slotStart), 'yyyy-MM-dd');
      if (!grouped[dateKey]) grouped[dateKey] = [];
      grouped[dateKey].push(booking);
    });
    return grouped;
  }, [bookings]);

  // Week days
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => addDays(currentWeekStart, i));
  }, [currentWeekStart]);

  // Month calendar days
  const calendarDays = useMemo(() => generateCalendarDays(currentMonth), [currentMonth]);

  // Weekday headers
  const weekDayHeaders = useMemo(() => getWeekdayHeaders(), []);

  // Selected date bookings
  const selectedDateBookings = useMemo(() => {
    if (!selectedDate) return [];
    const dateKey = format(selectedDate, 'yyyy-MM-dd');
    return bookingsByDate[dateKey] || [];
  }, [selectedDate, bookingsByDate]);

  // Hours array
  const hours = useMemo(() => {
    const h: number[] = [];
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

  // Studio address helper
  const getStudioAddress = (studio: CalendarBooking['studio']): string | null => {
    if (!studio?.address) return null;
    const addr = studio.address;
    if (typeof addr === 'string') return addr;
    const parts = [addr.street, addr.city].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : null;
  };

  // Week title
  const weekEnd = addDays(currentWeekStart, 6);
  const weekTitle = isSameMonth(currentWeekStart, weekEnd)
    ? `${format(currentWeekStart, 'd', { locale: fr })} - ${format(weekEnd, 'd MMM yyyy', { locale: fr })}`
    : `${format(currentWeekStart, 'd MMM', { locale: fr })} - ${format(weekEnd, 'd MMM yyyy', { locale: fr })}`;

  const visibleStatuses = legendByRole[role] || legendByRole.artist;

  if (isLoading) {
    return (
      <View style={s.container}>
        <View style={s.card}>
          <Skeleton width="60%" height={20} borderRadius={8} />
          <View style={{ marginTop: 16 }}>
            <Skeleton width="100%" height={200} borderRadius={12} />
          </View>
          <View style={{ marginTop: 16 }}>
            <Skeleton width="100%" height={80} borderRadius={12} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={s.container} showsVerticalScrollIndicator={false}>
      {/* ===== CALENDAR CARD ===== */}
      <View style={s.card}>
        {/* Header */}
        <View style={s.header}>
          <View style={s.headerLeft}>
            <View style={s.accentBar} />
            <Text style={s.headerTitle}>
              {viewMode === 'week' ? weekTitle : format(currentMonth, 'MMMM yyyy', { locale: fr })}
            </Text>
          </View>
          <View style={s.headerRight}>
            {/* Week/Month toggle */}
            <View style={s.viewToggle}>
              <Pressable
                onPress={() => setViewMode('week')}
                style={[s.viewToggleBtn, viewMode === 'week' && s.viewToggleBtnActive]}
              >
                <Text style={[s.viewToggleBtnText, viewMode === 'week' && s.viewToggleBtnTextActive]}>Sem.</Text>
              </Pressable>
              <Pressable
                onPress={() => setViewMode('month')}
                style={[s.viewToggleBtn, viewMode === 'month' && s.viewToggleBtnActive]}
              >
                <Text style={[s.viewToggleBtnText, viewMode === 'month' && s.viewToggleBtnTextActive]}>Mois</Text>
              </Pressable>
            </View>
            {/* Today button */}
            <Pressable onPress={goToToday} style={s.todayBtn}>
              <Text style={s.todayBtnText}>Auj.</Text>
            </Pressable>
            {/* Nav arrows */}
            <Pressable onPress={goPrev} style={s.navBtn}>
              <ChevronLeft size={14} color={colors.dark} />
            </Pressable>
            <Pressable onPress={goNext} style={s.navBtn}>
              <ChevronRight size={14} color={colors.dark} />
            </Pressable>
          </View>
        </View>

        {/* ===== MONTH VIEW ===== */}
        {viewMode === 'month' && (
          <View>
            {/* Weekday headers */}
            <View style={s.weekdayRow}>
              {weekDayHeaders.map((day, i) => (
                <View key={i} style={s.weekdayCell}>
                  <Text style={s.weekdayText}>{day}</Text>
                </View>
              ))}
            </View>

            {/* Calendar grid */}
            <View style={s.monthGrid}>
              {calendarDays.map((day, idx) => {
                const dateKey = format(day, 'yyyy-MM-dd');
                const dayBookings = bookingsByDate[dateKey] || [];
                const isCurrentMonth = isSameMonth(day, currentMonth);
                const isSelected = selectedDate && isSameDay(day, selectedDate);
                const isDayToday = isToday(day);

                const countByStatus: Record<string, number> = {};
                for (const st of visibleStatuses) {
                  const c = dayBookings.filter((b) => b.status === st).length;
                  if (c > 0) countByStatus[st] = c;
                }
                const totalCount = dayBookings.length;

                return (
                  <Pressable
                    key={idx}
                    onPress={() => setSelectedDate(day)}
                    style={[
                      s.monthCell,
                      !isCurrentMonth && s.monthCellOutside,
                      isSelected && s.monthCellSelected,
                      isDayToday && !isSelected && s.monthCellToday,
                    ]}
                  >
                    <View style={s.monthCellHeader}>
                      <View style={[s.dayNumber, isDayToday && s.dayNumberToday]}>
                        <Text style={[
                          s.dayNumberText,
                          isDayToday && s.dayNumberTextToday,
                          !isCurrentMonth && s.dayNumberTextMuted,
                        ]}>
                          {format(day, 'd')}
                        </Text>
                      </View>
                      {totalCount > 0 && (
                        <View style={s.totalBadge}>
                          <Text style={s.totalBadgeText}>{totalCount}</Text>
                        </View>
                      )}
                    </View>

                    {Object.keys(countByStatus).length > 0 && (
                      <View style={s.statusDotsRow}>
                        {Object.entries(countByStatus).map(([status, count]) => {
                          const cfg = statusConfig[status as keyof typeof statusConfig];
                          return (
                            <View key={status} style={[s.statusDotPill, { backgroundColor: cfg.bg }]}>
                              <View style={[s.statusDot, { backgroundColor: cfg.color }]} />
                              <Text style={[s.statusDotCount, { color: cfg.color }]}>{count}</Text>
                            </View>
                          );
                        })}
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* ===== WEEK VIEW ===== */}
        {viewMode === 'week' && (
          <View>
            {/* Day header row */}
            <View style={s.weekHeaderRow}>
              <View style={{ width: TIME_GUTTER }} />
              {weekDays.map((day) => {
                const isDayToday = isToday(day);
                const isSelected = selectedDate && isSameDay(day, selectedDate);
                return (
                  <Pressable
                    key={day.toISOString()}
                    onPress={() => setSelectedDate(day)}
                    style={[s.weekDayHeader, isSelected && s.weekDayHeaderSelected]}
                  >
                    <Text style={[s.weekDayLabel, isDayToday && { color: colors.accent }]}>
                      {format(day, 'EEE', { locale: fr }).slice(0, 3)}
                    </Text>
                    <View style={[
                      s.weekDayNumberWrap,
                      isDayToday && s.weekDayNumberToday,
                      isSelected && !isDayToday && s.weekDayNumberSelected,
                    ]}>
                      <Text style={[
                        s.weekDayNumber,
                        isDayToday && { color: '#fff' },
                        isSelected && !isDayToday && { color: colors.dark },
                      ]}>
                        {format(day, 'd')}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {/* Time grid */}
            <ScrollView
              style={{ maxHeight: 340 }}
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled
            >
              <View style={[s.weekGrid, { height: hours.length * HOUR_HEIGHT }]}>
                {/* Time labels */}
                <View style={{ width: TIME_GUTTER, height: hours.length * HOUR_HEIGHT }}>
                  {hours.map((hour) => (
                    <Text
                      key={hour}
                      style={[s.timeLabel, { top: (hour - START_HOUR) * HOUR_HEIGHT - 5 }]}
                    >
                      {`${hour}:00`}
                    </Text>
                  ))}
                </View>

                {/* Day columns */}
                {weekDays.map((day) => {
                  const dateKey = format(day, 'yyyy-MM-dd');
                  const dayBookings = bookingsByDate[dateKey] || [];
                  const isDayToday = isToday(day);
                  const overlapGroups = getOverlapGroups(
                    dayBookings,
                    (b) => new Date(b.slotStart),
                    (b) => new Date(b.slotEnd)
                  );

                  return (
                    <Pressable
                      key={dateKey}
                      onPress={() => setSelectedDate(day)}
                      style={[
                        s.weekDayCol,
                        { width: DAY_COL_WIDTH, height: hours.length * HOUR_HEIGHT },
                        isDayToday && { backgroundColor: `${colors.accent}08` },
                      ]}
                    >
                      {/* Hour grid lines */}
                      {hours.map((hour) => (
                        <View
                          key={hour}
                          style={[s.hourLine, { top: (hour - START_HOUR) * HOUR_HEIGHT }]}
                        />
                      ))}

                      {/* Current time indicator */}
                      {isDayToday && (() => {
                        const now = new Date();
                        const nowMinutes = now.getHours() * 60 + now.getMinutes();
                        const top = ((nowMinutes - START_HOUR * 60) / 60) * HOUR_HEIGHT;
                        if (top < 0 || top > hours.length * HOUR_HEIGHT) return null;
                        return (
                          <View style={[s.nowIndicator, { top }]}>
                            <View style={s.nowDot} />
                            <View style={s.nowLine} />
                          </View>
                        );
                      })()}

                      {/* Booking blocks */}
                      {overlapGroups.map((group, _gIdx) => {
                        const maxVisible = 2;
                        const visible = group.slice(0, maxVisible);
                        const overflow = group.length - maxVisible;

                        return visible.map((booking, idx) => {
                          const pos = getTimeBlockPosition(
                            new Date(booking.slotStart),
                            new Date(booking.slotEnd),
                            { hourHeight: HOUR_HEIGHT, startHour: START_HOUR }
                          );
                          const cfg = statusConfig[booking.status as keyof typeof statusConfig] || statusConfig.confirmed;
                          const cols = Math.min(group.length, maxVisible);
                          const colWidthPct = Math.floor(88 / cols);
                          const leftPct = 6 + idx * colWidthPct;
                          const durationMins = differenceInMinutes(new Date(booking.slotEnd), new Date(booking.slotStart));
                          const isCompact = durationMins < 60;

                          return (
                            <Pressable
                              key={booking.id}
                              onPress={() => onBookingPress(booking)}
                              style={[
                                s.weekBookingBlock,
                                {
                                  top: pos.top,
                                  height: pos.height,
                                  left: `${leftPct}%` as any,
                                  width: `${colWidthPct}%` as any,
                                  backgroundColor: cfg.bg,
                                },
                              ]}
                            >
                              {isCompact ? (
                                <Text style={[s.weekBookingTextSmall, { color: cfg.color }]} numberOfLines={1}>
                                  {booking.studio?.name || 'Studio'} · {format(new Date(booking.slotStart), 'HH:mm')}
                                </Text>
                              ) : (
                                <>
                                  <Text style={[s.weekBookingTitle, { color: cfg.color }]} numberOfLines={1}>
                                    {booking.studio?.name || 'Studio'}
                                  </Text>
                                  <Text style={[s.weekBookingTime, { color: cfg.color }]}>
                                    {format(new Date(booking.slotStart), 'HH:mm')} - {format(new Date(booking.slotEnd), 'HH:mm')}
                                  </Text>
                                  {role === 'host' && booking.artist?.name && (
                                    <Text style={[s.weekBookingArtist, { color: cfg.color }]} numberOfLines={1}>
                                      {booking.artist.name}
                                    </Text>
                                  )}
                                </>
                              )}
                              {idx === cols - 1 && overflow > 0 && (
                                <View style={s.overflowBadge}>
                                  <Text style={s.overflowBadgeText}>+{overflow}</Text>
                                </View>
                              )}
                            </Pressable>
                          );
                        });
                      })}
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        )}

        {/* Legend */}
        <View style={s.legend}>
          {visibleStatuses.map((status) => {
            const cfg = statusConfig[status];
            return (
              <View key={status} style={s.legendItem}>
                <View style={[s.legendDot, { backgroundColor: cfg.color }]} />
                <Text style={s.legendText}>{cfg.label}</Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* ===== SELECTED DAY PANEL ===== */}
      <View style={s.dayPanel}>
        <View style={s.dayPanelHeader}>
          <View style={s.accentBar} />
          <Text style={s.dayPanelTitle}>
            {selectedDate
              ? format(selectedDate, 'EEEE d MMMM', { locale: fr }).replace(/^\w/, (c) => c.toUpperCase())
              : 'Sélectionnez un jour'}
          </Text>
        </View>

        {selectedDateBookings.length === 0 ? (
          <View style={s.emptyState}>
            <View style={s.emptyIcon}>
              <CalendarDays size={28} color={colors.muted} />
            </View>
            <Text style={s.emptyText}>Aucune session ce jour</Text>
          </View>
        ) : (
          selectedDateBookings.map((booking) => {
            const cfg = statusConfig[booking.status as keyof typeof statusConfig] || statusConfig.confirmed;
            return (
              <Pressable
                key={booking.id}
                onPress={() => onBookingPress(booking)}
                style={s.bookingCard}
              >
                <View style={s.bookingCardTop}>
                  <Text style={s.bookingStudioName} numberOfLines={1}>
                    {booking.studio?.name || 'Studio'}
                  </Text>
                  <View style={[s.statusBadge, { backgroundColor: cfg.bg }]}>
                    <Text style={[s.statusBadgeText, { color: cfg.color }]}>{cfg.label}</Text>
                  </View>
                </View>
                <View style={s.bookingCardInfo}>
                  <View style={s.bookingCardRow}>
                    <Clock size={12} color={colors.muted} />
                    <Text style={s.bookingCardInfoText}>
                      {format(new Date(booking.slotStart), 'HH:mm')} → {format(new Date(booking.slotEnd), 'HH:mm')}
                    </Text>
                  </View>
                  <View style={s.bookingCardRow}>
                    {role === 'host' ? (
                      <User size={12} color={colors.muted} />
                    ) : (
                      <LocationDot size={12} color={colors.muted} />
                    )}
                    <Text style={s.bookingCardInfoText} numberOfLines={1}>
                      {role === 'host'
                        ? (booking.artist?.name || 'Artiste')
                        : (getStudioAddress(booking.studio) || 'Adresse non définie')
                      }
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          })
        )}
      </View>

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

// ===== STYLES =====
// 7 cells with 2px margin between each (6 gaps) = 12px total gaps
// Container width = SCREEN_WIDTH - 32 (card padding 16*2)
const MONTH_CELL_SIZE = Math.floor((SCREEN_WIDTH - 32 - 12) / 7);

const s = StyleSheet.create({
  container: {
    flex: 1,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  accentBar: {
    width: 3,
    height: 20,
    borderRadius: 2,
    backgroundColor: colors.accent,
    marginRight: 8,
  },
  headerTitle: {
    fontFamily: 'KaushanScript',
    fontSize: 18,
    color: colors.dark,
    textTransform: 'capitalize',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  // Week/Month toggle
  viewToggle: {
    flexDirection: 'row',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: `${colors.dark}18`,
    backgroundColor: colors.background,
    padding: 2,
    marginRight: 6,
  },
  viewToggleBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  viewToggleBtnActive: {
    backgroundColor: colors.dark,
  },
  viewToggleBtnText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 10,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  viewToggleBtnTextActive: {
    color: '#fff',
  },

  // Today button
  todayBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: `${colors.accent}40`,
    marginRight: 4,
  },
  todayBtnText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 10,
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Nav buttons
  navBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },

  // ===== MONTH VIEW =====
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekdayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
  },
  weekdayText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 10,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  monthCell: {
    width: MONTH_CELL_SIZE,
    minHeight: 68,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'transparent',
    padding: 4,
    marginBottom: 2,
    marginRight: 2,
  },
  monthCellOutside: {
    opacity: 0.35,
  },
  monthCellSelected: {
    borderColor: colors.dark,
    backgroundColor: `${colors.dark}08`,
  },
  monthCellToday: {
    borderColor: `${colors.accent}40`,
  },
  monthCellHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  dayNumber: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumberToday: {
    backgroundColor: colors.accent,
  },
  dayNumberText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 12,
    color: colors.dark,
  },
  dayNumberTextToday: {
    color: '#fff',
    fontFamily: 'Satoshi-Bold',
  },
  dayNumberTextMuted: {
    color: colors.muted,
  },
  totalBadge: {
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  totalBadgeText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 9,
    color: '#fff',
  },
  statusDotsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  statusDotPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 1,
    marginRight: 2,
    marginTop: 2,
  },
  statusDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginRight: 2,
  },
  statusDotCount: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 8,
  },

  // ===== WEEK VIEW =====
  weekHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: `${colors.dark}10`,
    marginBottom: 0,
  },
  weekDayHeader: {
    width: DAY_COL_WIDTH,
    alignItems: 'center',
    paddingVertical: 6,
  },
  weekDayHeaderSelected: {
    backgroundColor: `${colors.dark}08`,
  },
  weekDayLabel: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 9,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  weekDayNumberWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  weekDayNumberToday: {
    backgroundColor: colors.accent,
  },
  weekDayNumberSelected: {
    backgroundColor: `${colors.dark}12`,
  },
  weekDayNumber: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 11,
    color: colors.dark,
  },
  weekGrid: {
    flexDirection: 'row',
  },
  timeLabel: {
    position: 'absolute',
    right: 4,
    fontFamily: 'Satoshi',
    fontSize: 8,
    color: `${colors.muted}80`,
  },
  weekDayCol: {},
  hourLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: `${colors.dark}08`,
  },

  // Current time indicator
  nowIndicator: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 20,
  },
  nowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
    marginLeft: -3,
  },
  nowLine: {
    flex: 1,
    height: 2,
    backgroundColor: colors.accent,
  },

  // Booking blocks in week view
  weekBookingBlock: {
    position: 'absolute',
    borderRadius: 6,
    padding: 3,
    overflow: 'hidden',
    zIndex: 10,
  },
  weekBookingTextSmall: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 8,
  },
  weekBookingTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 9,
  },
  weekBookingTime: {
    fontFamily: 'Satoshi',
    fontSize: 8,
    opacity: 0.7,
    marginTop: 1,
  },
  weekBookingArtist: {
    fontFamily: 'Satoshi',
    fontSize: 8,
    opacity: 0.5,
    marginTop: 1,
  },
  overflowBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  overflowBadgeText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 8,
    color: '#fff',
  },

  // ===== LEGEND =====
  legend: {
    flexDirection: 'row',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1.5,
    borderTopColor: `${colors.accent}15`,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  legendText: {
    fontFamily: 'Satoshi',
    fontSize: 11,
    color: colors.muted,
  },

  // ===== SELECTED DAY PANEL =====
  dayPanel: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  dayPanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  dayPanelTitle: {
    fontFamily: 'KaushanScript',
    fontSize: 16,
    color: colors.dark,
  },

  // Empty state
  emptyState: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: `${colors.dark}08`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyText: {
    fontFamily: 'Satoshi',
    fontSize: 13,
    color: colors.muted,
  },

  // Booking cards in day panel
  bookingCard: {
    borderWidth: 1.5,
    borderColor: `${colors.dark}12`,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    backgroundColor: colors.surface,
  },
  bookingCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  bookingStudioName: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: colors.dark,
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusBadgeText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 9,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  bookingCardInfo: {},
  bookingCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  bookingCardInfoText: {
    fontFamily: 'Satoshi',
    fontSize: 12,
    color: colors.muted,
    marginLeft: 6,
    flex: 1,
  },
});
