import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
} from 'date-fns';
import { fr } from 'date-fns/locale';

/**
 * Calculate top/height position for a time block in a calendar time grid.
 */
export function getTimeBlockPosition(
  startTime: Date,
  endTime: Date,
  config: { hourHeight: number; startHour: number }
): { top: number; height: number } {
  const startMinutes = startTime.getHours() * 60 + startTime.getMinutes();
  const endMinutes = endTime.getHours() * 60 + endTime.getMinutes();
  const top = ((startMinutes - config.startHour * 60) / 60) * config.hourHeight;
  const height = Math.max(((endMinutes - startMinutes) / 60) * config.hourHeight, config.hourHeight * 0.8);
  return { top, height };
}

/**
 * Group overlapping time items for side-by-side rendering.
 */
export function getOverlapGroups<T>(
  items: T[],
  getStart: (item: T) => Date,
  getEnd: (item: T) => Date
): T[][] {
  if (!items?.length) return [];
  const sorted = [...items].sort((a, b) => getStart(a).getTime() - getStart(b).getTime());
  const groups: T[][] = [];
  let currentGroup = [sorted[0]];

  for (let i = 1; i < sorted.length; i++) {
    const prevEnd = getEnd(currentGroup[currentGroup.length - 1]);
    if (getStart(sorted[i]) < prevEnd) {
      currentGroup.push(sorted[i]);
    } else {
      groups.push(currentGroup);
      currentGroup = [sorted[i]];
    }
  }
  groups.push(currentGroup);
  return groups;
}

/**
 * Generate calendar day grid for a given month (Monday-start weeks).
 */
export function generateCalendarDays(currentMonth: Date): Date[] {
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const start = startOfWeek(monthStart, { weekStartsOn: 1 });
  const end = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days: Date[] = [];
  let day = start;
  while (day <= end) {
    days.push(day);
    day = addDays(day, 1);
  }
  return days;
}

/**
 * Get localized weekday header labels (Lun, Mar, Mer...).
 */
export function getWeekdayHeaders(): string[] {
  const start = startOfWeek(new Date(), { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) =>
    format(addDays(start, i), 'EEE', { locale: fr })
  );
}
