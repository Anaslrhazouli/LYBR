import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
} from 'date-fns';

/**
 * Calculate top/height position for a time block in a calendar time grid.
 * @param {Date} startTime
 * @param {Date} endTime
 * @param {{ hourHeight: number, startHour: number }} config
 */
export function getTimeBlockPosition(startTime, endTime, { hourHeight, startHour }) {
  const startMinutes = startTime.getHours() * 60 + startTime.getMinutes();
  const endMinutes = endTime.getHours() * 60 + endTime.getMinutes();
  const top = ((startMinutes - startHour * 60) / 60) * hourHeight;
  const height = Math.max(((endMinutes - startMinutes) / 60) * hourHeight, hourHeight * 0.8);
  return { top: `${top}px`, height: `${height}px` };
}

/**
 * Group overlapping time items for side-by-side rendering.
 * @param {Array} items - array of time-block objects
 * @param {Function} getStart - accessor returning Date for item start
 * @param {Function} getEnd - accessor returning Date for item end
 */
export function getOverlapGroups(items, getStart, getEnd) {
  if (!items?.length) return [];
  const sorted = [...items].sort((a, b) => getStart(a) - getStart(b));
  const groups = [];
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
 * @param {Date} currentMonth
 */
export function generateCalendarDays(currentMonth) {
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
}

/**
 * Get localized weekday header labels (Mon, Tue, ...).
 * @param {Locale} locale - date-fns locale
 */
export function getWeekdayHeaders(locale) {
  const start = startOfWeek(new Date(), { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) =>
    format(addDays(start, i), 'EEE', { locale })
  );
}
