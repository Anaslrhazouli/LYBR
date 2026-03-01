import { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TouchableOpacity,
  StyleSheet,
  Alert as RNAlert,
  ActivityIndicator,
  Dimensions,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../src/services/api/client';
import { useAuthStore } from '../../../src/stores/authStore';
import { colors } from '../../../src/theme';
import { Skeleton } from '../../../src/components/ui/Skeleton';
import {
  Building,
  ChevronLeft,
  ChevronRight,
  Trash,
  CalendarPlus,
  ChevronDown,
} from '../../../src/components/icons';
import type { Studio, Slot } from '../../../src/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const h = Math.floor(i / 2);
  const m = i % 2 === 0 ? '00' : '30';
  return `${String(h).padStart(2, '0')}:${m}`;
});

const DAYS_FR = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const MONTHS_FR = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

function formatTimeLabel(time: string): string {
  return time;
}

function padDate(n: number): string {
  return String(n).padStart(2, '0');
}

interface TimePickerModalProps {
  title: string;
  selected: string;
  onSelect: (t: string) => void;
  onClose: () => void;
}

function TimePicker({ title, selected, onSelect, onClose }: TimePickerModalProps) {
  return (
    <Modal
      visible
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <View style={styles.modalSheet} onStartShouldSetResponder={() => true}>
          <View style={styles.modalHandle} />
          <View style={styles.timePickerHeader}>
            <Text style={styles.timePickerTitle}>{title}</Text>
            <Pressable onPress={onClose} style={styles.timePickerCloseBtn}>
              <Text style={styles.timePickerCloseBtnText}>Fermer</Text>
            </Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} style={styles.timePickerList}>
            {TIME_OPTIONS.map((t) => (
              <Pressable
                key={t}
                onPress={() => { onSelect(t); onClose(); }}
                style={[styles.timePickerItem, selected === t && styles.timePickerItemActive]}
              >
                <Text style={[styles.timePickerItemText, selected === t && styles.timePickerItemTextActive]}>{t}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Pressable>
    </Modal>
  );
}

export default function AddSlotsScreen() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const today = new Date();
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());
  // Default to today so the slot creation form is visible immediately
  const [selectedDate, setSelectedDate] = useState<string>(
    `${today.getFullYear()}-${padDate(today.getMonth() + 1)}-${padDate(today.getDate())}`
  );
  const [selectedStudioId, setSelectedStudioId] = useState<string | null>(null);
  // Smart defaults: next full hour for start, +2h for end
  const [startTime, setStartTime] = useState(() => {
    const now = new Date();
    const nextHour = now.getMinutes() > 0 ? now.getHours() + 1 : now.getHours();
    if (nextHour >= 23) return '09:00';
    return `${String(nextHour).padStart(2, '0')}:00`;
  });
  const [endTime, setEndTime] = useState(() => {
    const now = new Date();
    const nextHour = now.getMinutes() > 0 ? now.getHours() + 1 : now.getHours();
    if (nextHour >= 23) return '11:00';
    const endHour = Math.min(nextHour + 2, 23);
    return `${String(endHour).padStart(2, '0')}:30`;
  });
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [showStudioPicker, setShowStudioPicker] = useState(false);
  const [showAllSlots, setShowAllSlots] = useState(false);

  // Fetch host studios
  const { data: studios, isLoading: studiosLoading } = useQuery({
    queryKey: ['host-studios-slots', user?.id],
    queryFn: async () => {
      const response = await apiClient.get<Studio[]>('/studios', { params: { hostId: user?.id, limit: 50 } });
      return Array.isArray(response.data) ? response.data : (response.data as any)?.data ?? [];
    },
    enabled: !!user?.id,
    staleTime: 1000 * 60 * 5,
  });

  // Auto-select first studio when data loads
  useEffect(() => {
    if (studios && studios.length > 0 && !selectedStudioId) {
      setSelectedStudioId(studios[0].id);
    }
  }, [studios]);

  // Fetch slots for selected studio
  const { data: slots, isLoading: slotsLoading } = useQuery({
    queryKey: ['studio-slots', selectedStudioId],
    queryFn: async () => {
      const response = await apiClient.get<Slot[]>(`/studios/${selectedStudioId}/slots`);
      return response.data;
    },
    enabled: !!selectedStudioId,
    staleTime: 1000 * 30,
  });

  const addSlotMutation = useMutation({
    mutationFn: async ({ studioId, start, end }: { studioId: string; start: string; end: string }) => {
      await apiClient.post(`/studios/${studioId}/slots`, { start, end });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studio-slots', selectedStudioId] });
      queryClient.invalidateQueries({ queryKey: ['studio-detail', selectedStudioId] });
      RNAlert.alert('Succès', 'Créneau ajouté !');
    },
    onError: (error: any) => {
      RNAlert.alert('Erreur', error.response?.data?.message ?? 'Impossible d\'ajouter le créneau');
    },
  });

  const deleteSlotMutation = useMutation({
    mutationFn: async (slotId: string) => {
      await apiClient.delete(`/studios/slots/${slotId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studio-slots', selectedStudioId] });
    },
    onError: (error: any) => {
      RNAlert.alert('Erreur', error.response?.data?.message ?? 'Impossible de supprimer le créneau');
    },
  });

  const selectedStudio = studios?.find((s) => s.id === selectedStudioId);

  // Compute future slots (filter out past dates, sort chronologically)
  const startOfToday = new Date(new Date().toDateString());
  const futureSlots = (slots ?? [])
    .filter(s => new Date(s.start) >= startOfToday)
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  const handleAddSlot = () => {
    if (!selectedStudioId) {
      RNAlert.alert('Erreur', 'Veuillez sélectionner un studio');
      return;
    }
    if (!selectedDate || !selectedDate.trim()) {
      RNAlert.alert('Erreur', 'Veuillez sélectionner une date');
      return;
    }
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    if (sh * 60 + sm >= eh * 60 + em) {
      RNAlert.alert('Erreur', 'L\'heure de fin doit être après l\'heure de début');
      return;
    }
    // Build as local time, then convert to UTC ISO string so the server
    // stores the correct UTC value and displays it back in local time.
    const start = new Date(`${selectedDate}T${startTime}:00`);
    const end = new Date(`${selectedDate}T${endTime}:00`);
    // Validate slot is not in the past
    if (start <= new Date()) {
      RNAlert.alert('Erreur', 'Ce créneau est dans le passé');
      return;
    }
    addSlotMutation.mutate({ studioId: selectedStudioId, start: start.toISOString(), end: end.toISOString() });
  };

  const handleDeleteSlot = (slot: Slot) => {
    if (slot.isBooked) {
      RNAlert.alert('Impossible', 'Ce créneau est déjà réservé');
      return;
    }
    RNAlert.alert('Supprimer', 'Supprimer ce créneau ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => deleteSlotMutation.mutate(slot.id) },
    ]);
  };

  // Calendar data
  const daysInMonth = getDaysInMonth(calYear, calMonth);
  const firstDay = getFirstDayOfMonth(calYear, calMonth);
  const calCells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) calCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calCells.push(d);

  // Compare by local date (not raw UTC string) so the UTC-stored slots match correctly
  const slotsForDate = (dateStr: string) =>
    slots?.filter((s) => {
      const d = new Date(s.start);
      const localDate = `${d.getFullYear()}-${padDate(d.getMonth() + 1)}-${padDate(d.getDate())}`;
      return localDate === dateStr;
    }) ?? [];

  const prevMonth = () => {
    if (calMonth === 0) { setCalYear(calYear - 1); setCalMonth(11); }
    else setCalMonth(calMonth - 1);
  };
  const nextMonth = () => {
    if (calMonth === 11) { setCalYear(calYear + 1); setCalMonth(0); }
    else setCalMonth(calMonth + 1);
  };

  const todayStr = `${today.getFullYear()}-${padDate(today.getMonth() + 1)}-${padDate(today.getDate())}`;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Gérer les créneaux</Text>
        {selectedStudio && (
          <Text style={styles.headerSubtitle}>{selectedStudio.name}</Text>
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
        {/* Studio Picker */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Studio</Text>
          {studiosLoading ? (
            <Skeleton width="100%" height={50} borderRadius={12} />
          ) : (
            <Pressable
              onPress={() => setShowStudioPicker(!showStudioPicker)}
              style={styles.studioPicker}
            >
              <Building size={18} color={colors.primary} />
              <Text style={styles.studioPickerText} numberOfLines={1}>
                {selectedStudio?.name ?? 'Sélectionner un studio'}
              </Text>
              <ChevronDown size={16} color={colors.muted} style={{ marginLeft: 10 }} />
            </Pressable>
          )}

          {showStudioPicker && studios && (
            <View style={styles.studioDropdown}>
              {studios.map((s) => (
                <Pressable
                  key={s.id}
                  onPress={() => { setSelectedStudioId(s.id); setShowStudioPicker(false); }}
                  style={[styles.studioDropdownItem, selectedStudioId === s.id && styles.studioDropdownItemActive]}
                >
                  <Text style={[styles.studioDropdownItemText, selectedStudioId === s.id && styles.studioDropdownItemTextActive]}>
                    {s.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        {/* Calendar */}
        <View style={styles.section}>
          <View style={styles.calendarHeader}>
            <Pressable onPress={prevMonth} style={styles.calNavBtn}>
              <ChevronLeft size={20} color={colors.dark} />
            </Pressable>
            <Text style={styles.calMonthYear}>{MONTHS_FR[calMonth]} {calYear}</Text>
            <Pressable onPress={nextMonth} style={styles.calNavBtn}>
              <ChevronRight size={20} color={colors.dark} />
            </Pressable>
          </View>

          {/* Day names */}
          <View style={styles.calDayNames}>
            {DAYS_FR.map((d) => (
              <Text key={d} style={styles.calDayName}>{d}</Text>
            ))}
          </View>

          {/* Calendar grid */}
          <View style={styles.calGrid}>
            {calCells.map((day, i) => {
              if (!day) return <View key={`empty-${i}`} style={styles.calCell} />;
              const dateStr = `${calYear}-${padDate(calMonth + 1)}-${padDate(day)}`;
              const isToday = dateStr === todayStr;
              const isSelected = dateStr === selectedDate;
              const isPast = new Date(dateStr) < new Date(todayStr);
              const hasSlots = slotsForDate(dateStr).length > 0;

              return (
                <Pressable
                  key={dateStr}
                  onPress={() => !isPast && setSelectedDate(dateStr)}
                  style={[
                    styles.calCell,
                    isToday && styles.calCellToday,
                    isSelected && styles.calCellSelected,
                    isPast && styles.calCellPast,
                  ]}
                >
                  <Text style={[
                    styles.calCellText,
                    isToday && styles.calCellTextToday,
                    isSelected && styles.calCellTextSelected,
                    isPast && styles.calCellTextPast,
                  ]}>
                    {day}
                  </Text>
                  {hasSlots && !isSelected && (
                    <View style={[styles.slotDot, { backgroundColor: isToday ? '#fff' : colors.accent }]} />
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Add slot form */}
        {selectedDate && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              Ajouter un créneau — {new Date(selectedDate + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </Text>

            <View style={styles.timeRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.timeLabel}>Début</Text>
                <Pressable
                  onPress={() => { setShowStartPicker(!showStartPicker); setShowEndPicker(false); }}
                  style={styles.timeSelector}
                >
                  <Text style={styles.timeSelectorText}>{startTime}</Text>
                  <ChevronDown size={14} color={colors.muted} />
                </Pressable>
                {showStartPicker && (
                  <TimePicker
                    title="Heure de début"
                    selected={startTime}
                    onSelect={setStartTime}
                    onClose={() => setShowStartPicker(false)}
                  />
                )}
              </View>

              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.timeLabel}>Fin</Text>
                <Pressable
                  onPress={() => { setShowEndPicker(!showEndPicker); setShowStartPicker(false); }}
                  style={styles.timeSelector}
                >
                  <Text style={styles.timeSelectorText}>{endTime}</Text>
                  <ChevronDown size={14} color={colors.muted} />
                </Pressable>
                {showEndPicker && (
                  <TimePicker
                    title="Heure de fin"
                    selected={endTime}
                    onSelect={setEndTime}
                    onClose={() => setShowEndPicker(false)}
                  />
                )}
              </View>
            </View>

            {/* Duration preview */}
            {(() => {
              const [sh, sm] = startTime.split(':').map(Number);
              const [eh, em] = endTime.split(':').map(Number);
              const dur = (eh * 60 + em) - (sh * 60 + sm);
              if (dur > 0) {
                const h = Math.floor(dur / 60);
                const m = dur % 60;
                return (
                  <View style={styles.durationPreview}>
                    <Text style={styles.durationPreviewText}>
                      Durée : {h > 0 ? `${h}h` : ''}{m > 0 ? `${m}min` : ''}
                    </Text>
                  </View>
                );
              }
              return null;
            })()}

            <TouchableOpacity
              onPress={handleAddSlot}
              disabled={addSlotMutation.isPending}
              activeOpacity={0.85}
              style={styles.addBtn}
            >
              {addSlotMutation.isPending ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <CalendarPlus size={18} color="#fff" />
                  <Text style={styles.addBtnText}>Ajouter ce créneau</Text>
                </>
              )}
            </TouchableOpacity>

            {/* Slots for this date */}
            {(() => {
              const daySlots = slotsForDate(selectedDate);
              if (daySlots.length === 0) return null;
              return (
                <View style={{ marginTop: 16 }}>
                  <Text style={styles.slotsForDayTitle}>Créneaux du jour ({daySlots.length})</Text>
                  {daySlots.map((slot) => {
                    const s = new Date(slot.start).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', hour12: false });
                    const e = new Date(slot.end).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', hour12: false });
                    return (
                      <View key={slot.id} style={styles.slotRow}>
                        <Text style={styles.slotTime}>{s} → {e}</Text>
                        <View style={[styles.slotBadge, { backgroundColor: slot.isBooked ? `${colors.success}15` : `${colors.info}15`, marginLeft: 8 }]}>
                          <Text style={[styles.slotBadgeText, { color: slot.isBooked ? colors.success : colors.info }]}>
                            {slot.isBooked ? 'Réservé' : 'Libre'}
                          </Text>
                        </View>
                        {!slot.isBooked && (
                          <Pressable onPress={() => handleDeleteSlot(slot)} style={[styles.deleteSlotBtn, { marginLeft: 8 }]}>
                            <Trash size={13} color={colors.error} />
                          </Pressable>
                        )}
                      </View>
                    );
                  })}
                </View>
              );
            })()}
          </View>
        )}

        {/* All slots list */}
        {selectedStudioId && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              Tous les créneaux ({futureSlots.length})
            </Text>
            {slotsLoading ? (
              <View>
                <Skeleton width="100%" height={48} borderRadius={10} />
                <View style={{ marginTop: 8 }}>
                  <Skeleton width="100%" height={48} borderRadius={10} />
                </View>
              </View>
            ) : futureSlots.length === 0 ? (
              <View style={styles.emptySlots}>
                <CalendarPlus size={28} color={`${colors.muted}50`} />
                <Text style={styles.emptySlotsText}>Aucun créneau à venir</Text>
                <Text style={styles.emptySlotsHint}>Sélectionnez une date pour ajouter des créneaux</Text>
              </View>
            ) : (
              <>
                {(showAllSlots ? futureSlots : futureSlots.slice(0, 2)).map((slot) => {
                  const d = new Date(slot.start).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
                  const s = new Date(slot.start).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', hour12: false });
                  const e = new Date(slot.end).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', hour12: false });
                  return (
                    <View key={slot.id} style={styles.allSlotRow}>
                      <View style={styles.allSlotInfo}>
                        <Text style={styles.allSlotDate}>{d}</Text>
                        <Text style={styles.allSlotTime}>{s} → {e}</Text>
                      </View>
                      <View style={styles.allSlotRight}>
                        <View style={[styles.slotBadge, { backgroundColor: slot.isBooked ? `${colors.success}15` : `${colors.info}15` }]}>
                          <Text style={[styles.slotBadgeText, { color: slot.isBooked ? colors.success : colors.info }]}>
                            {slot.isBooked ? 'Réservé' : 'Libre'}
                          </Text>
                        </View>
                        {!slot.isBooked && (
                          <Pressable onPress={() => handleDeleteSlot(slot)} style={[styles.deleteSlotBtn, { marginLeft: 8 }]}>
                            <Trash size={13} color={colors.error} />
                          </Pressable>
                        )}
                      </View>
                    </View>
                  );
                })}
                {!showAllSlots && futureSlots.length > 2 && (
                  <TouchableOpacity
                    onPress={() => setShowAllSlots(true)}
                    activeOpacity={0.8}
                    style={styles.voirPlusBtn}
                  >
                    <Text style={styles.voirPlusBtnText}>
                      Voir plus ({futureSlots.length - 2} de plus)
                    </Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const CELL_SIZE = Math.floor((SCREEN_WIDTH - 40 - 12) / 7);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  headerTitle: { fontFamily: 'Poppins-SemiBold', fontSize: 24, color: colors.dark },
  headerSubtitle: { fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.muted, marginTop: 2 },
  section: {
    marginHorizontal: 20,
    marginBottom: 20,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionLabel: { fontFamily: 'Satoshi-Bold', fontSize: 14, color: colors.dark, marginBottom: 12 },
  studioPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.light,
  },
  studioPickerText: { flex: 1, fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.dark, marginLeft: 10 },
  studioDropdown: {
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  studioDropdownItem: { paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  studioDropdownItemActive: { backgroundColor: `${colors.accent}08` },
  studioDropdownItemText: { fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.dark },
  studioDropdownItemTextActive: { color: colors.accent, fontFamily: 'Satoshi-Bold' },
  // Calendar
  calendarHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  calNavBtn: { padding: 8, borderRadius: 10, backgroundColor: colors.light },
  calMonthYear: { fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.dark },
  calDayNames: { flexDirection: 'row', marginBottom: 4 },
  calDayName: {
    width: CELL_SIZE,
    textAlign: 'center',
    fontFamily: 'Satoshi-Medium',
    fontSize: 11,
    color: colors.muted,
    paddingVertical: 4,
  },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: CELL_SIZE / 2,
    marginBottom: 2,
  },
  calCellToday: { backgroundColor: colors.dark },
  calCellSelected: { backgroundColor: colors.accent },
  calCellPast: { opacity: 0.3 },
  calCellText: { fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.dark },
  calCellTextToday: { color: '#fff', fontFamily: 'Satoshi-Bold' },
  calCellTextSelected: { color: '#fff', fontFamily: 'Satoshi-Bold' },
  calCellTextPast: { color: colors.muted },
  slotDot: { width: 4, height: 4, borderRadius: 2, position: 'absolute', bottom: 4 },
  // Time selector
  timeRow: { flexDirection: 'row', marginBottom: 12 },
  timeLabel: { fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.dark, marginBottom: 6 },
  timeSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.light,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timeSelectorText: { fontFamily: 'Satoshi-Bold', fontSize: 15, color: colors.dark },
  // Modal time picker
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '60%',
    paddingBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 16,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 4,
  },
  timePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  timePickerTitle: { fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.dark },
  timePickerCloseBtn: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8, backgroundColor: `${colors.primary}12` },
  timePickerCloseBtnText: { fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.primary },
  timePickerList: {},
  timePickerItem: { paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: `${colors.border}60` },
  timePickerItemActive: { backgroundColor: `${colors.accent}08` },
  timePickerItemText: { fontFamily: 'Satoshi-Regular', fontSize: 16, color: colors.dark },
  timePickerItemTextActive: { fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.accent },
  // Duration preview
  durationPreview: {
    backgroundColor: `${colors.info}10`,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  durationPreviewText: { fontFamily: 'Satoshi-Bold', fontSize: 13, color: colors.info },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
  },
  addBtnText: { fontFamily: 'Satoshi-Bold', fontSize: 15, color: '#fff', marginLeft: 8 },
  slotsForDayTitle: { fontFamily: 'Satoshi-Bold', fontSize: 13, color: colors.dark, marginBottom: 8 },
  slotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  slotTime: { flex: 1, fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.dark },
  slotBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  slotBadgeText: { fontFamily: 'Satoshi-Bold', fontSize: 10 },
  deleteSlotBtn: {
    width: 28, height: 28, borderRadius: 6,
    backgroundColor: `${colors.error}10`,
    justifyContent: 'center', alignItems: 'center',
  },
  emptySlots: { alignItems: 'center', paddingVertical: 24 },
  emptySlotsText: { fontFamily: 'Satoshi-Bold', fontSize: 15, color: colors.muted, marginTop: 8 },
  emptySlotsHint: { fontFamily: 'Satoshi-Regular', fontSize: 13, color: colors.subtle, textAlign: 'center', marginTop: 8 },
  allSlotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  allSlotInfo: {},
  allSlotDate: { fontFamily: 'Satoshi-Bold', fontSize: 13, color: colors.dark, textTransform: 'capitalize' },
  allSlotTime: { fontFamily: 'Satoshi-Regular', fontSize: 12, color: colors.muted, marginTop: 1 },
  allSlotRight: { flexDirection: 'row', alignItems: 'center' },
  voirPlusBtn: {
    alignItems: 'center',
    paddingVertical: 10,
    marginTop: 4,
  },
  voirPlusBtnText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 13,
    color: colors.primary,
  },
});
