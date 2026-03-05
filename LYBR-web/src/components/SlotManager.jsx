import { useState, useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format, addDays, addWeeks, addMonths, startOfDay } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { getDateLocale } from '../i18n';
import { apiClient } from '../lib/apiClient';
import { Button, Card, Alert, Select, ConfirmDialog } from './ui';
import { CalendarDays, Clock, Xmark, ChevronDown, ChevronUp } from './icons';
import MiniCalendar from './MiniCalendar';

/* ────────────────────────────────────────────────────────────────────────── */
/*  Shared helpers                                                           */
/* ────────────────────────────────────────────────────────────────────────── */

const generateTimeOptions = () => {
  const times = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 30) {
      const hour = h.toString().padStart(2, '0');
      const minute = m.toString().padStart(2, '0');
      const value = `${hour}:${minute}`;
      const label = format(new Date(2000, 0, 1, h, m), 'h:mm a');
      times.push({ value, label });
    }
  }
  return times;
};

const TIME_OPTIONS = generateTimeOptions();

const STORAGE_KEY_DEFAULTS = 'lybr-slot-defaults';
const STORAGE_KEY_TEMPLATE = 'lybr-weekly-template';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function loadDefaults() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DEFAULTS);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveDefaults(startTime, endTime) {
  localStorage.setItem(STORAGE_KEY_DEFAULTS, JSON.stringify({ startTime, endTime }));
}

function loadTemplate() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TEMPLATE);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveTemplate(template) {
  localStorage.setItem(STORAGE_KEY_TEMPLATE, JSON.stringify(template));
}

function getSmartDefaults() {
  const saved = loadDefaults();
  const now = new Date();
  const nextHour = now.getHours() + 1;

  if (nextHour >= 24) {
    return {
      date: format(addDays(now, 1), 'yyyy-MM-dd'),
      startTime: saved?.startTime || '09:00',
      endTime: saved?.endTime || '11:00',
    };
  }

  const start = saved?.startTime || `${String(nextHour).padStart(2, '0')}:00`;
  const endHour = Math.min(nextHour + 2, 23);
  const end = saved?.endTime || `${String(endHour).padStart(2, '0')}:00`;
  return { date: format(now, 'yyyy-MM-dd'), startTime: start, endTime: end };
}

function getDefaultTemplate() {
  const saved = loadTemplate();
  if (saved) {
    // Migrate old format (single startTime/endTime) to new format (slots array)
    return saved.map((d) => {
      if (d.slots) return d; // already new format
      return {
        day: d.day,
        enabled: d.enabled,
        slots: [{ startTime: d.startTime || '09:00', endTime: d.endTime || '18:00' }],
      };
    });
  }
  return DAY_NAMES.map((_, i) => ({
    day: i,
    enabled: i >= 1 && i <= 5, // Mon-Fri
    slots: [{ startTime: '09:00', endTime: '18:00' }],
  }));
}

function durationLabel(startTime, endTime, t) {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  const mins = (eh * 60 + em) - (sh * 60 + sm);
  if (mins <= 0) return '';
  const hours = Math.floor(mins / 60);
  const remainingMins = mins % 60;
  if (hours > 0 && remainingMins > 0) return `${hours}h ${remainingMins}m`;
  if (hours > 0) return `${hours} ${hours > 1 ? t('studio.hours') : t('studio.hour')}`;
  return `${remainingMins} ${t('studio.minutes')}`;
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  Tab: Quick Add                                                           */
/* ────────────────────────────────────────────────────────────────────────── */

function QuickAddTab({ studioId }) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const [form, setForm] = useState(getSmartDefaults);
  const [error, setError] = useState(null);

  const createSlot = useMutation({
    mutationFn: (payload) => apiClient.post(`/studios/${studioId}/slots`, payload),
    onSuccess: () => {
      setError(null);
      saveDefaults(form.startTime, form.endTime);
      queryClient.invalidateQueries({ queryKey: ['studio', studioId] });
    },
    onError: (err) => {
      const data = err.response?.data;
      const msg = typeof data?.message === 'string' ? data.message : data?.message?.message;
      const details = typeof data?.message === 'object' ? data.message : null;
      if (msg === 'SLOT_OVERLAP_EXISTING' && details?.existingSlot) {
        const exStart = format(new Date(details.existingSlot.start), 'HH:mm');
        const exEnd = format(new Date(details.existingSlot.end), 'HH:mm');
        const exDate = format(new Date(details.existingSlot.start), 'EEEE, d MMM', { locale: getDateLocale() });
        setError(t('studio.slotOverlapDetail', { date: exDate, start: exStart, end: exEnd }));
      } else if (msg === 'SLOT_IN_PAST') {
        setError(t('studio.slotInPast'));
      } else if (msg === 'This time slot overlaps with an existing slot') {
        setError(t('studio.slotOverlap'));
      } else {
        setError(t('studio.unableToCreateSlot'));
      }
    },
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    setError(null);
    const startDateTime = new Date(`${form.date}T${form.startTime}:00`);
    const endDateTime = new Date(`${form.date}T${form.endTime}:00`);
    if (startDateTime <= new Date()) {
      setError(t('studio.slotInPast'));
      return;
    }
    createSlot.mutate({ start: startDateTime.toISOString(), end: endDateTime.toISOString() });
  };

  const validEndTimes = TIME_OPTIONS.filter((opt) => opt.value > form.startTime);

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Date */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-dark">
            <CalendarDays className="w-4 h-4 text-coral" />
            {t('studio.date')}
          </label>
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
            min={format(new Date(), 'yyyy-MM-dd')}
            className="w-full px-4 py-3 rounded-xl border-2 border-dark/10 bg-surface text-dark focus:border-primary focus:outline-none transition-colors cursor-pointer"
            required
          />
        </div>

        {/* Time */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-dark">
              <Clock className="w-4 h-4 text-coral" />
              {t('studio.start')}
            </label>
            <Select
              value={form.startTime}
              onChange={(e) => {
                const newStart = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  startTime: newStart,
                  endTime: prev.endTime <= newStart ? TIME_OPTIONS.find((opt) => opt.value > newStart)?.value || prev.endTime : prev.endTime,
                }));
              }}
            >
              {TIME_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-dark">
              <Clock className="w-4 h-4 text-coral" />
              {t('studio.end')}
            </label>
            <Select
              value={form.endTime}
              onChange={(e) => setForm((prev) => ({ ...prev, endTime: e.target.value }))}
            >
              {validEndTimes.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </Select>
          </div>
        </div>

        {/* Duration preview */}
        <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-coral/10 border border-coral/20">
          <span className="text-sm text-muted">{t('studio.slotDuration')}</span>
          <span className="font-semibold text-coral">{durationLabel(form.startTime, form.endTime, t)}</span>
        </div>

        <Button type="submit" variant="primary" disabled={createSlot.isPending} className="w-full">
          {createSlot.isPending ? t('studio.publishing') : t('studio.addAvailabilitySlot')}
        </Button>
      </form>

      {error && <Alert variant="error">{error}</Alert>}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  Tab: Weekly Schedule                                                     */
/* ────────────────────────────────────────────────────────────────────────── */

function WeeklyScheduleTab({ studioId }) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const [template, setTemplate] = useState(getDefaultTemplate);
  const [rangePreset, setRangePreset] = useState('2w');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const tomorrow = format(addDays(new Date(), 1), 'yyyy-MM-dd');
  const rangeEndMap = {
    '1w': format(addWeeks(addDays(new Date(), 1), 1), 'yyyy-MM-dd'),
    '2w': format(addWeeks(addDays(new Date(), 1), 2), 'yyyy-MM-dd'),
    '1m': format(addMonths(addDays(new Date(), 1), 1), 'yyyy-MM-dd'),
  };

  const [rangeStart, setRangeStart] = useState(tomorrow);
  const [rangeEnd, setRangeEnd] = useState(rangeEndMap['2w']);

  const handlePresetChange = (preset) => {
    setRangePreset(preset);
    setRangeStart(tomorrow);
    setRangeEnd(rangeEndMap[preset]);
  };

  const updateDayField = (dayIndex, field, value) => {
    setTemplate((prev) => {
      const updated = prev.map((d) =>
        d.day === dayIndex ? { ...d, [field]: value } : d,
      );
      saveTemplate(updated);
      return updated;
    });
  };

  const updateSlotInDay = (dayIndex, slotIndex, field, value) => {
    setTemplate((prev) => {
      const updated = prev.map((d) => {
        if (d.day !== dayIndex) return d;
        const newSlots = d.slots.map((s, si) =>
          si === slotIndex ? { ...s, [field]: value } : s,
        );
        return { ...d, slots: newSlots };
      });
      saveTemplate(updated);
      return updated;
    });
  };

  const addSlotToDay = (dayIndex) => {
    setTemplate((prev) => {
      const updated = prev.map((d) => {
        if (d.day !== dayIndex) return d;
        const lastSlot = d.slots[d.slots.length - 1];
        // Default new slot: start 1h after last end, duration 2h
        const lastEndMins = parseInt(lastSlot.endTime.split(':')[0]) * 60 + parseInt(lastSlot.endTime.split(':')[1]);
        const newStartMins = Math.min(lastEndMins + 60, 23 * 60);
        const newEndMins = Math.min(newStartMins + 120, 23 * 60 + 30);
        const newStart = `${String(Math.floor(newStartMins / 60)).padStart(2, '0')}:${newStartMins % 60 === 0 ? '00' : '30'}`;
        const newEnd = `${String(Math.floor(newEndMins / 60)).padStart(2, '0')}:${newEndMins % 60 === 0 ? '00' : '30'}`;
        return { ...d, slots: [...d.slots, { startTime: newStart, endTime: newEnd }] };
      });
      saveTemplate(updated);
      return updated;
    });
  };

  const removeSlotFromDay = (dayIndex, slotIndex) => {
    setTemplate((prev) => {
      const updated = prev.map((d) => {
        if (d.day !== dayIndex) return d;
        return { ...d, slots: d.slots.filter((_, si) => si !== slotIndex) };
      });
      saveTemplate(updated);
      return updated;
    });
  };

  // Compute preview count (total slots = sum of slots per enabled day per matching date)
  const previewCount = useMemo(() => {
    const start = new Date(rangeStart);
    const end = new Date(rangeEnd);
    const enabledDays = template.filter((d) => d.enabled);
    const daySlotCounts = new Map(enabledDays.map((d) => [d.day, d.slots.length]));
    let count = 0;
    const current = new Date(start);
    while (current <= end) {
      count += daySlotCounts.get(current.getDay()) || 0;
      current.setDate(current.getDate() + 1);
    }
    return count;
  }, [template, rangeStart, rangeEnd]);

  const bulkCreate = useMutation({
    mutationFn: (payload) => apiClient.post(`/studios/${studioId}/slots/bulk`, payload),
    onSuccess: (res) => {
      const data = res.data;
      setResult(data);
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['studio', studioId] });
    },
    onError: (err) => {
      const data = err.response?.data;
      const msg = typeof data?.message === 'string' ? data.message : data?.message?.message;
      setError(msg || t('studio.unableToCreateSlot'));
      setResult(null);
    },
  });

  const handleGenerate = () => {
    setError(null);
    setResult(null);

    const enabledDays = template.filter((d) => d.enabled);
    if (enabledDays.length === 0) return;

    const dayMap = new Map();
    for (const d of enabledDays) {
      dayMap.set(d.day, d);
    }

    const slots = [];
    const start = new Date(rangeStart);
    const end = new Date(rangeEnd);
    const current = new Date(start);

    while (current <= end) {
      const sched = dayMap.get(current.getDay());
      if (sched) {
        for (const s of sched.slots) {
          const [sh, sm] = s.startTime.split(':').map(Number);
          const [eh, em] = s.endTime.split(':').map(Number);
          const slotStart = new Date(current);
          slotStart.setHours(sh, sm, 0, 0);
          const slotEnd = new Date(current);
          slotEnd.setHours(eh, em, 0, 0);
          slots.push({ start: slotStart.toISOString(), end: slotEnd.toISOString() });
        }
      }
      current.setDate(current.getDate() + 1);
    }

    if (slots.length > 0) {
      bulkCreate.mutate({ slots, skipOverlaps: true });
    }
  };

  const dayLabels = useMemo(() => {
    // Generate localized day names starting from Sunday
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(2024, 0, i); // Jan 2024: 0=Mon? No — Jan 1 2024 is Monday...
      // Use a known Sunday: Jan 7 2024
      const base = new Date(2024, 0, 7 + i); // 7=Sun, 8=Mon, ..., 13=Sat
      return format(base, 'EEEE', { locale: getDateLocale() });
    });
  }, []);

  return (
    <div className="space-y-5">
      {/* Day rows */}
      <div className="space-y-2">
        {template.map((day) => (
          <div key={day.day} className={`p-3 rounded-xl border transition-colors ${day.enabled ? 'bg-surface border-coral/15' : 'bg-dark/3 border-dark/5'}`}>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={day.enabled}
                  onChange={(e) => updateDayField(day.day, 'enabled', e.target.checked)}
                  className="w-4 h-4 rounded accent-primary cursor-pointer"
                />
                <span className={`text-sm font-semibold capitalize w-24 ${day.enabled ? 'text-dark' : 'text-muted'}`}>
                  {dayLabels[day.day]}
                </span>
              </label>

              {!day.enabled && (
                <span className="text-sm text-muted/50 italic">{t('studio.closed') || 'Closed'}</span>
              )}
            </div>

            {day.enabled && (
              <div className="mt-2 ml-10 space-y-1.5">
                {day.slots.map((slot, si) => (
                  <div key={si} className="flex items-center gap-2">
                    <select
                      value={slot.startTime}
                      onChange={(e) => updateSlotInDay(day.day, si, 'startTime', e.target.value)}
                      className="px-2 py-1.5 rounded-lg border border-dark/10 bg-surface text-dark text-sm focus:border-primary focus:outline-none cursor-pointer"
                    >
                      {TIME_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                    <span className="text-muted text-sm">—</span>
                    <select
                      value={slot.endTime}
                      onChange={(e) => updateSlotInDay(day.day, si, 'endTime', e.target.value)}
                      className="px-2 py-1.5 rounded-lg border border-dark/10 bg-surface text-dark text-sm focus:border-primary focus:outline-none cursor-pointer"
                    >
                      {TIME_OPTIONS.filter((opt) => opt.value > slot.startTime).map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                    {day.slots.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeSlotFromDay(day.day, si)}
                        className="w-6 h-6 rounded-md flex items-center justify-center text-muted/40 hover:text-coral hover:bg-coral/10 transition-colors"
                      >
                        <Xmark className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => addSlotToDay(day.day)}
                  className="text-xs font-semibold text-coral hover:text-coral/80 transition-colors mt-1"
                >
                  + {t('studio.addSlot') || 'Add slot'}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Range selection */}
      <div className="space-y-3">
        <label className="text-xs font-semibold uppercase tracking-widest text-dark">
          {t('studio.generateFor')}
        </label>
        <div className="flex gap-2">
          {[
            { key: '1w', label: t('studio.oneWeek') },
            { key: '2w', label: t('studio.twoWeeks') },
            { key: '1m', label: t('studio.oneMonth') },
          ].map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => handlePresetChange(p.key)}
              className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-colors ${
                rangePreset === p.key
                  ? 'bg-coral text-white'
                  : 'bg-dark/5 text-muted hover:bg-dark/10'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <span className="text-xs text-muted">{t('studio.from')}</span>
            <input
              type="date"
              value={rangeStart}
              onChange={(e) => setRangeStart(e.target.value)}
              min={tomorrow}
              className="w-full px-3 py-2 rounded-xl border-2 border-dark/10 bg-surface text-dark text-sm focus:border-primary focus:outline-none cursor-pointer"
            />
          </div>
          <div className="space-y-1">
            <span className="text-xs text-muted">{t('studio.to')}</span>
            <input
              type="date"
              value={rangeEnd}
              onChange={(e) => setRangeEnd(e.target.value)}
              min={rangeStart}
              className="w-full px-3 py-2 rounded-xl border-2 border-dark/10 bg-surface text-dark text-sm focus:border-primary focus:outline-none cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Preview + Generate */}
      <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-coral/10 border border-coral/20">
        <span className="text-sm text-muted">{t('studio.preview') || 'Preview'}</span>
        <span className="font-semibold text-coral">
          {t('studio.slotsPreview', { count: previewCount })}
        </span>
      </div>

      <Button
        type="button"
        variant="primary"
        disabled={bulkCreate.isPending || previewCount === 0}
        onClick={handleGenerate}
        className="w-full"
      >
        {bulkCreate.isPending ? (t('studio.generating') || 'Generating...') : t('studio.generateSlots')}
      </Button>

      {result && (
        <Alert variant="success">
          <span>{t('studio.bulkSuccess', { created: result.created, skipped: result.skipped })}</span>
          {result.skipBreakdown?.overlap > 0 && (
            <span className="block text-xs mt-1 opacity-80">{t('studio.skippedOverlap', { count: result.skipBreakdown.overlap })}</span>
          )}
          {result.skipBreakdown?.past > 0 && (
            <span className="block text-xs mt-1 opacity-80">{t('studio.skippedPast', { count: result.skipBreakdown.past })}</span>
          )}
          {result.skipBreakdown?.invalid > 0 && (
            <span className="block text-xs mt-1 opacity-80">{t('studio.skippedInvalid', { count: result.skipBreakdown.invalid })}</span>
          )}
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  Tab: Copy Day                                                            */
/* ────────────────────────────────────────────────────────────────────────── */

function CopyDayTab({ studioId }) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const studio = queryClient.getQueryData(['studio', studioId]);
  const slots = studio?.slots || [];
  const [sourceDateStr, setSourceDateStr] = useState('');
  const [targetDates, setTargetDates] = useState([]);
  const [focusedDate, setFocusedDate] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // Group ALL slots by date (for showing day info in the panel)
  const allSlotsByDate = useMemo(() => {
    const map = {};
    for (const slot of slots) {
      const d = format(new Date(slot.start), 'yyyy-MM-dd');
      if (!map[d]) map[d] = [];
      map[d].push(slot);
    }
    return map;
  }, [slots]);

  // Only future dates for source selection
  const slotsByDate = useMemo(() => {
    const map = {};
    const today = startOfDay(new Date());
    for (const slot of slots) {
      const d = format(new Date(slot.start), 'yyyy-MM-dd');
      if (new Date(d) < today) continue;
      if (!map[d]) map[d] = [];
      map[d].push(slot);
    }
    return map;
  }, [slots]);

  const availableDates = Object.keys(slotsByDate).sort();
  const sourceSlots = sourceDateStr ? (slotsByDate[sourceDateStr] || []) : [];
  const slotDates = Object.keys(allSlotsByDate).sort();

  const handleToggleDate = (dateStr) => {
    setFocusedDate(dateStr);
    if (dateStr === sourceDateStr) return; // can't copy to self
    setTargetDates((prev) =>
      prev.includes(dateStr)
        ? prev.filter((d) => d !== dateStr)
        : [...prev, dateStr],
    );
  };

  const bulkCreate = useMutation({
    mutationFn: (payload) => apiClient.post(`/studios/${studioId}/slots/bulk`, payload),
    onSuccess: (res) => {
      setResult(res.data);
      setError(null);
      setTargetDates([]);
      queryClient.invalidateQueries({ queryKey: ['studio', studioId] });
    },
    onError: (err) => {
      const data = err.response?.data;
      const msg = typeof data?.message === 'string' ? data.message : data?.message?.message;
      setError(msg || t('studio.unableToCreateSlot'));
      setResult(null);
    },
  });

  const handleCopy = () => {
    if (sourceSlots.length === 0 || targetDates.length === 0) return;
    setError(null);
    setResult(null);

    const slots = [];
    for (const targetDate of targetDates) {
      for (const slot of sourceSlots) {
        const srcStart = new Date(slot.start);
        const srcEnd = new Date(slot.end);
        const start = new Date(`${targetDate}T${format(srcStart, 'HH:mm')}:00`);
        const end = new Date(`${targetDate}T${format(srcEnd, 'HH:mm')}:00`);
        slots.push({ start: start.toISOString(), end: end.toISOString() });
      }
    }

    bulkCreate.mutate({ slots, skipOverlaps: true });
  };

  return (
    <div className="space-y-5">
      {/* Source day */}
      <div className="space-y-2">
        <label className="text-xs font-semibold uppercase tracking-widest text-dark">
          {t('studio.sourceDay')}
        </label>
        {availableDates.length === 0 ? (
          <p className="text-sm text-muted">{t('studio.noSlotsYet')}</p>
        ) : (
          <select
            value={sourceDateStr}
            onChange={(e) => { setSourceDateStr(e.target.value); setTargetDates([]); }}
            className="w-full px-4 py-3 rounded-xl border-2 border-dark/10 bg-surface text-dark focus:border-primary focus:outline-none cursor-pointer"
          >
            <option value="">—</option>
            {availableDates.map((d) => {
              const timeRanges = slotsByDate[d]
                .map((s) => `${format(new Date(s.start), 'HH:mm')}-${format(new Date(s.end), 'HH:mm')}`)
                .join(', ');
              return (
                <option key={d} value={d}>
                  {format(new Date(d + 'T12:00:00'), 'EEEE, d MMM', { locale: getDateLocale() })} · {timeRanges}
                </option>
              );
            })}
          </select>
        )}
      </div>

      {/* Source slots preview */}
      {sourceSlots.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {sourceSlots.map((slot) => (
            <span key={slot.id} className="text-xs font-semibold px-3 py-1.5 rounded-full bg-coral/10 text-coral">
              {format(new Date(slot.start), 'HH:mm')} – {format(new Date(slot.end), 'HH:mm')}
            </span>
          ))}
        </div>
      )}

      {/* Target dates calendar + day info */}
      {sourceDateStr && (
        <>
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-widest text-dark">
              {t('studio.copyTo')}
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-dark/10 rounded-xl p-3">
                <MiniCalendar
                  selectedDates={targetDates}
                  focusedDate={focusedDate}
                  onToggleDate={handleToggleDate}
                  slotDates={slotDates}
                  minDate={format(addDays(new Date(), 1), 'yyyy-MM-dd')}
                />
              </div>
              <DaySlotPanel
                dateStr={focusedDate}
                slots={focusedDate ? allSlotsByDate[focusedDate] || [] : []}
                readOnly
              />
            </div>
          </div>

          <Button
            type="button"
            variant="primary"
            disabled={bulkCreate.isPending || targetDates.length === 0}
            onClick={handleCopy}
            className="w-full"
          >
            {bulkCreate.isPending
              ? (t('studio.generating') || 'Copying...')
              : t('studio.copyToCount', { count: targetDates.length })}
          </Button>
        </>
      )}

      {result && (
        <Alert variant="success">
          <span>{t('studio.bulkSuccess', { created: result.created, skipped: result.skipped })}</span>
          {result.skipBreakdown?.overlap > 0 && (
            <span className="block text-xs mt-1 opacity-80">{t('studio.skippedOverlap', { count: result.skipBreakdown.overlap })}</span>
          )}
          {result.skipBreakdown?.past > 0 && (
            <span className="block text-xs mt-1 opacity-80">{t('studio.skippedPast', { count: result.skipBreakdown.past })}</span>
          )}
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  Day Slot Panel (right side of calendar split)                            */
/* ────────────────────────────────────────────────────────────────────────── */

function DaySlotPanel({ dateStr, slots = [], onDelete, isDeleting, readOnly = false }) {
  const { t } = useTranslation();
  const [confirmDeleteSlotId, setConfirmDeleteSlotId] = useState(null);

  if (!dateStr) {
    return (
      <div className="flex items-center justify-center h-full min-h-[200px] text-sm text-muted">
        {t('studio.selectDayToView')}
      </div>
    );
  }

  const sorted = [...slots].sort((a, b) => new Date(a.start) - new Date(b.start));
  const openCount = sorted.filter((s) => !s.isBooked).length;
  const bookedCount = sorted.filter((s) => s.isBooked).length;

  return (
    <>
      <div className="space-y-3">
        {/* Day header */}
        <div>
          <p className="text-sm font-display font-semibold text-dark capitalize">
            {format(new Date(dateStr + 'T12:00:00'), 'EEEE, d MMMM', { locale: getDateLocale() })}
          </p>
          {sorted.length > 0 && (
            <div className="flex items-center gap-2 mt-1">
              {openCount > 0 && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-coral/10 text-coral">
                  {openCount} {t('studio.open').toLowerCase()}
                </span>
              )}
              {bookedCount > 0 && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-success/15 text-success">
                  {bookedCount} {t('studio.booked').toLowerCase()}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Slots list */}
        {sorted.length === 0 ? (
          <p className="text-xs text-muted py-4">{t('studio.noSlotsOnDay')}</p>
        ) : (
          <div className="divide-y divide-dark/5 border border-dark/5 rounded-xl overflow-hidden">
            {sorted.map((slot) => {
              const start = new Date(slot.start);
              const end = new Date(slot.end);
              const booked = slot.isBooked;
              return (
                <div
                  key={slot.id}
                  className={`flex items-center gap-2 px-3 py-2.5 ${booked ? 'bg-success/5' : ''}`}
                >
                  <Clock className={`w-3 h-3 shrink-0 ${booked ? 'text-muted/50' : 'text-coral/60'}`} />
                  <span className="text-xs text-dark font-medium flex-1">
                    {format(start, 'HH:mm')} – {format(end, 'HH:mm')}
                  </span>
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${booked ? 'bg-success/15 text-success' : 'bg-coral/10 text-coral'}`}>
                    {booked ? t('studio.booked') : t('studio.open')}
                  </span>
                  {!readOnly && !booked && (
                    <button
                      onClick={() => setConfirmDeleteSlotId(slot.id)}
                      disabled={isDeleting}
                      className="w-6 h-6 rounded-md flex items-center justify-center text-muted/40 hover:text-coral hover:bg-coral/10 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <Xmark className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {!readOnly && (
        <ConfirmDialog
          isOpen={!!confirmDeleteSlotId}
          onClose={() => setConfirmDeleteSlotId(null)}
          onConfirm={() => {
            onDelete(confirmDeleteSlotId);
            setConfirmDeleteSlotId(null);
          }}
          title={t('confirm.deleteSlot')}
          isProcessing={isDeleting}
        />
      )}
    </>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  Slot List (collapsible by day)                                           */
/* ────────────────────────────────────────────────────────────────────────── */

function SlotList({ studioId, onDelete, isDeleting }) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const [confirmDeleteSlotId, setConfirmDeleteSlotId] = useState(null);
  const [expandedDays, setExpandedDays] = useState(new Set());
  const studio = queryClient.getQueryData(['studio', studioId]);

  const { slotsByDate, sortedDates } = useMemo(() => {
    if (!studio?.slots?.length) return { slotsByDate: {}, sortedDates: [] };
    const map = {};
    for (const slot of studio.slots) {
      const d = format(new Date(slot.start), 'yyyy-MM-dd');
      if (!map[d]) map[d] = [];
      map[d].push(slot);
    }
    for (const d of Object.keys(map)) {
      map[d].sort((a, b) => new Date(a.start) - new Date(b.start));
    }
    return { slotsByDate: map, sortedDates: Object.keys(map).sort() };
  }, [studio?.slots]);

  if (!studio?.slots?.length) {
    return <p className="text-sm text-muted">{t('studio.noSlotsYet')}</p>;
  }

  const toggleDay = (dateStr) => {
    setExpandedDays((prev) => {
      const next = new Set(prev);
      if (next.has(dateStr)) next.delete(dateStr);
      else next.add(dateStr);
      return next;
    });
  };

  return (
    <>
      <div className="space-y-2">
        {sortedDates.map((dateStr) => {
          const daySlots = slotsByDate[dateStr];
          const isExpanded = expandedDays.has(dateStr);
          const openCount = daySlots.filter((s) => !s.isBooked).length;
          const bookedCount = daySlots.filter((s) => s.isBooked).length;
          const timeRanges = daySlots
            .map((s) => `${format(new Date(s.start), 'HH:mm')}–${format(new Date(s.end), 'HH:mm')}`)
            .join(', ');

          return (
            <div key={dateStr} className="rounded-xl border border-dark/10 overflow-hidden hover:border-dark/20 transition-colors">
              <button
                type="button"
                onClick={() => toggleDay(dateStr)}
                className="w-full flex items-center gap-3 p-3 hover:bg-dark/3 transition-colors text-left cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-coral/10 flex items-center justify-center shrink-0">
                  <CalendarDays className="w-[18px] h-[18px] text-coral" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold text-dark capitalize leading-tight">
                    {format(new Date(dateStr + 'T12:00:00'), 'EEEE, d MMM', { locale: getDateLocale() })}
                  </p>
                  <p className="text-xs text-muted truncate mt-0.5">{timeRanges}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {openCount > 0 && (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-dark/5 text-dark/70">
                      {openCount} {t('studio.open').toLowerCase()}
                    </span>
                  )}
                  {bookedCount > 0 && (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-success/15 text-success">
                      {bookedCount} {t('studio.booked').toLowerCase()}
                    </span>
                  )}
                  {isExpanded ? (
                    <ChevronUp className="w-3 h-3 text-muted/50" />
                  ) : (
                    <ChevronDown className="w-3 h-3 text-muted/50" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="border-t border-dark/5 px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    {daySlots.map((slot) => {
                      const start = new Date(slot.start);
                      const end = new Date(slot.end);
                      const booked = slot.isBooked;
                      return (
                        <div
                          key={slot.id}
                          className={`inline-flex items-center gap-2 pl-3 pr-1.5 py-1.5 rounded-full border ${booked ? 'border-success/20 bg-success/5' : 'border-dark/10 bg-dark/3'}`}
                        >
                          <Clock className={`w-3 h-3 shrink-0 ${booked ? 'text-success/60' : 'text-coral/60'}`} />
                          <span className="text-xs text-dark font-medium whitespace-nowrap">
                            {format(start, 'HH:mm')} – {format(end, 'HH:mm')}
                          </span>
                          <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${booked ? 'bg-success/15 text-success' : 'bg-dark/5 text-dark/60'}`}>
                            {booked ? t('studio.booked') : t('studio.open')}
                          </span>
                          {!booked && (
                            <button
                              onClick={() => setConfirmDeleteSlotId(slot.id)}
                              disabled={isDeleting}
                              className="w-5 h-5 rounded-full flex items-center justify-center text-muted/40 hover:text-coral hover:bg-coral/10 transition-colors disabled:opacity-50 cursor-pointer"
                            >
                              <Xmark className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <ConfirmDialog
        isOpen={!!confirmDeleteSlotId}
        onClose={() => setConfirmDeleteSlotId(null)}
        onConfirm={() => {
          onDelete(confirmDeleteSlotId);
          setConfirmDeleteSlotId(null);
        }}
        title={t('confirm.deleteSlot')}
        isProcessing={isDeleting}
      />
    </>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  Main SlotManager                                                         */
/* ────────────────────────────────────────────────────────────────────────── */

const TABS = [
  { key: 'quick', labelKey: 'studio.quickAdd' },
  { key: 'weekly', labelKey: 'studio.weeklySchedule' },
  { key: 'copy', labelKey: 'studio.copyDay' },
];

export default function SlotManager({ studioId }) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('quick');

  const deleteSlot = useMutation({
    mutationFn: (slotId) => apiClient.delete(`/studios/slots/${slotId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studio', studioId] });
    },
  });

  return (
    <Card>
      <Card.Header>
        <p className="text-xs uppercase tracking-widest text-coral">{t('studio.hostTools')}</p>
        <h3 className="font-display text-2xl text-dark">{t('studio.manageAvailability')}</h3>

        {/* Tabs */}
        <div className="flex gap-1 mt-4 p-1 bg-dark/5 rounded-full">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all ${
                activeTab === tab.key
                  ? 'bg-white text-dark shadow-sm'
                  : 'text-muted hover:text-dark'
              }`}
            >
              {t(tab.labelKey)}
            </button>
          ))}
        </div>
      </Card.Header>

      <Card.Body className="space-y-6">
        {activeTab === 'quick' && <QuickAddTab studioId={studioId} />}
        {activeTab === 'weekly' && <WeeklyScheduleTab studioId={studioId} />}
        {activeTab === 'copy' && <CopyDayTab studioId={studioId} />}

        {/* Existing slots — always visible */}
        <div className="border-t border-dark/5 pt-6">
          <h4 className="text-xs font-semibold uppercase tracking-widest text-muted mb-4">{t('studio.currentSlots')}</h4>
          <SlotList studioId={studioId} onDelete={(id) => deleteSlot.mutate(id)} isDeleting={deleteSlot.isPending} />
        </div>
      </Card.Body>
    </Card>
  );
}
