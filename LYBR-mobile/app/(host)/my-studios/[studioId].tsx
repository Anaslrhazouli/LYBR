import { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert as RNAlert,
  Dimensions,
  Modal,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../src/services/api/client';
import { colors } from '../../../src/theme';
import { useUIStore } from '../../../src/stores/uiStore';
import { Skeleton } from '../../../src/components/ui/Skeleton';
import {
  ArrowLeft,
  Pen,
  Trash,
  CalendarPlus,
  Clock,
  LocationDot,
  MoneyBill,
  Star,
  CheckCircle,
  Xmark,
  Plus,
  Building,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from '../../../src/components/icons';
import type { Studio, Slot, Booking } from '../../../src/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const DAYS_FR = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const MONTHS_FR = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}
function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}
function padDate(n: number): string {
  return String(n).padStart(2, '0');
}

const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const h = Math.floor(i / 2);
  const m = i % 2 === 0 ? '00' : '30';
  return `${String(h).padStart(2, '0')}:${m}`;
});

function TimePicker({ title, selected, onSelect, onClose }: { title: string; selected: string; onSelect: (t: string) => void; onClose: () => void }) {
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <TouchableOpacity style={styles.tpOverlay} onPress={onClose}>
        <View style={styles.tpSheet} onStartShouldSetResponder={() => true}>
          <View style={styles.tpHandle} />
          <View style={styles.tpHeader}>
            <Text style={styles.tpTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={styles.tpCloseBtn}>
              <Text style={styles.tpCloseBtnText}>Fermer</Text>
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            {TIME_OPTIONS.map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => { onSelect(t); onClose(); }}
                style={[styles.tpItem, selected === t && styles.tpItemActive]}
              >
                <Text style={[styles.tpItemText, selected === t && styles.tpItemTextActive]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

interface StudioDetail extends Studio {
  slots?: Slot[];
  equipments?: Array<{ id: string; name: string; category?: string; quantity: number }>;
  _count?: { reviews?: number; bookings?: number };
}

interface BookingSummary {
  id: string;
  status: string;
  slotStart: string;
  slotEnd: string;
  amount?: number;
  artist?: { name: string; avatarUrl?: string };
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  pending: { label: 'En attente', color: colors.warning, bg: `${colors.warning}15` },
  confirmed: { label: 'Confirmée', color: colors.success, bg: `${colors.success}15` },
  cancelled: { label: 'Annulée', color: colors.error, bg: `${colors.error}15` },
  refunded: { label: 'Remboursée', color: colors.muted, bg: `${colors.muted}15` },
};

function formatTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export default function StudioDetailScreen() {
  const { studioId, edit } = useLocalSearchParams<{ studioId: string; edit?: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const hideTabBar = useUIStore((s) => s.hideTabBar);
  const showTabBar = useUIStore((s) => s.showTabBar);

  const _today = new Date();
  const _todayStr = `${_today.getFullYear()}-${padDate(_today.getMonth() + 1)}-${padDate(_today.getDate())}`;

  const [currentImage, setCurrentImage] = useState(0);
  const [showAddSlotModal, setShowAddSlotModal] = useState(false);
  // Smart defaults: next full hour (or 09:00 if past 23:xx)
  const _getSmartDefaults = () => {
    const now = new Date();
    let startH = now.getHours() + 1;
    if (startH > 23) startH = 9;
    const endH = Math.min(startH + 2, 23);
    return {
      start: `${String(startH).padStart(2, '0')}:00`,
      end: `${String(endH).padStart(2, '0')}:00`,
    };
  };
  const _defaults = _getSmartDefaults();

  const [slotDate, setSlotDate] = useState(_todayStr);
  const [slotStart, setSlotStart] = useState(_defaults.start);
  const [slotEnd, setSlotEnd] = useState(_defaults.end);
  const [calYear, setCalYear] = useState(_today.getFullYear());
  const [calMonth, setCalMonth] = useState(_today.getMonth());
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [showAllConfirmed, setShowAllConfirmed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      hideTabBar();
      return () => showTabBar();
    }, [hideTabBar, showTabBar])
  );

  const { data: studio, isLoading, isError } = useQuery({
    queryKey: ['studio-detail', studioId],
    queryFn: async () => {
      const response = await apiClient.get<StudioDetail>(`/studios/${studioId}`);
      return response.data;
    },
    staleTime: 1000 * 60 * 2,
    enabled: !!studioId,
  });

  const { data: bookings } = useQuery({
    queryKey: ['studio-bookings', studioId],
    queryFn: async () => {
      const response = await apiClient.get<{ data: BookingSummary[] }>('/bookings', {
        params: { studioId, limit: 20 },
      });
      return response.data?.data ?? [];
    },
    staleTime: 1000 * 60,
    enabled: !!studioId,
  });

  const deleteSlotMutation = useMutation({
    mutationFn: async (slotId: string) => {
      await apiClient.delete(`/studios/slots/${slotId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studio-detail', studioId] });
    },
    onError: (error: any) => {
      RNAlert.alert('Erreur', error.response?.data?.message ?? 'Impossible de supprimer le créneau');
    },
  });

  const addSlotMutation = useMutation({
    mutationFn: async ({ start, end }: { start: string; end: string }) => {
      await apiClient.post(`/studios/${studioId}/slots`, { start, end });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studio-detail', studioId] });
      setShowAddSlotModal(false);
      const defaults = _getSmartDefaults();
      setSlotStart(defaults.start);
      setSlotEnd(defaults.end);
    },
    onError: (error: any) => {
      RNAlert.alert('Erreur', error.response?.data?.message ?? 'Impossible d\'ajouter le créneau');
    },
  });

  const updateBookingStatusMutation = useMutation({
    mutationFn: async ({ bookingId, status }: { bookingId: string; status: string }) => {
      await apiClient.patch(`/bookings/${bookingId}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studio-bookings', studioId] });
      queryClient.invalidateQueries({ queryKey: ['host-bookings'] });
    },
    onError: (error: any) => {
      RNAlert.alert('Erreur', error.response?.data?.message ?? 'Impossible de mettre à jour la réservation');
    },
  });

  const handleAddSlot = () => {
    if (!slotDate) {
      RNAlert.alert('Erreur', 'Veuillez sélectionner une date');
      return;
    }
    const start = new Date(`${slotDate}T${slotStart}:00`);
    const end = new Date(`${slotDate}T${slotEnd}:00`);
    if (start <= new Date()) {
      RNAlert.alert('Erreur', 'Ce créneau est dans le passé');
      return;
    }
    if (end <= start) {
      RNAlert.alert('Erreur', 'L\'heure de fin doit être après l\'heure de début');
      return;
    }
    addSlotMutation.mutate({ start: start.toISOString(), end: end.toISOString() });
  };

  const handleDeleteSlot = (slot: Slot) => {
    if (slot.isBooked) {
      RNAlert.alert('Impossible', 'Ce créneau est déjà réservé');
      return;
    }
    RNAlert.alert('Supprimer le créneau', 'Êtes-vous sûr ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => deleteSlotMutation.mutate(slot.id) },
    ]);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.navBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={22} color={colors.dark} />
          </TouchableOpacity>
          <Skeleton width={140} height={18} borderRadius={4} />
          <View style={{ width: 40 }} />
        </View>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Skeleton width="100%" height={240} borderRadius={0} />
          <View style={{ padding: 20 }}>
            <Skeleton width="70%" height={22} borderRadius={4} />
            <Skeleton width="50%" height={14} borderRadius={4} style={{ marginTop: 12 }} />
            <Skeleton width="100%" height={60} borderRadius={8} style={{ marginTop: 12 }} />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (isError || !studio) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.navBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={22} color={colors.dark} />
          </TouchableOpacity>
        </View>
        <View style={styles.errorContainer}>
          <Text style={{ fontSize: 48, marginBottom: 16 }}>😕</Text>
          <Text style={styles.errorTitle}>Studio introuvable</Text>
          <TouchableOpacity onPress={() => router.back()} style={styles.errorBtn}>
            <Text style={styles.errorBtnText}>Retour</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const images = studio.images ?? [];
  const slots = studio.slots ?? [];
  const equipments = studio.equipments ?? [];
  const pendingBookings = bookings?.filter(b => b.status === 'pending') ?? [];
  const confirmedBookings = bookings?.filter(b => b.status === 'confirmed') ?? [];

  // Calendar helpers for the add-slot modal
  const daysInMonth = getDaysInMonth(calYear, calMonth);
  const firstDay = getFirstDayOfMonth(calYear, calMonth);
  const calCells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) calCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calCells.push(d);
  const prevCalMonth = () => {
    if (calMonth === 0) { setCalYear(calYear - 1); setCalMonth(11); }
    else setCalMonth(calMonth - 1);
  };
  const nextCalMonth = () => {
    if (calMonth === 11) { setCalYear(calYear + 1); setCalMonth(0); }
    else setCalMonth(calMonth + 1);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Nav */}
      <View style={styles.navBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.dark} />
        </TouchableOpacity>
        <Text style={styles.navTitle} numberOfLines={1}>{studio.name}</Text>
        <TouchableOpacity
          onPress={() => router.push(`/(host)/my-studios/create?studioId=${studioId}`)}
          style={styles.editBtn}
        >
          <Pen size={16} color={colors.dark} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Image Carousel */}
        {images.length > 0 ? (
          <View style={styles.imageCarousel}>
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
                setCurrentImage(idx);
              }}
            >
              {images.map((uri, i) => (
                <Image key={i} source={{ uri }} style={styles.carouselImage} resizeMode="cover" />
              ))}
            </ScrollView>
            {images.length > 1 && (
              <View style={styles.imageDots}>
                {images.map((_, i) => (
                  <View key={i} style={[styles.dot, i === currentImage && styles.dotActive, i > 0 && { marginLeft: 6 }]} />
                ))}
              </View>
            )}
          </View>
        ) : (
          <View style={styles.imagePlaceholder}>
            <Building size={48} color={`${colors.muted}50`} />
          </View>
        )}

        <View style={{ padding: 20 }}>
          {/* Title + Price */}
          <View style={styles.titleRow}>
            <Text style={styles.studioName}>{studio.name}</Text>
            {studio.priceHour != null && (
              <View style={styles.priceTag}>
                <Text style={styles.priceText}>€{Number(studio.priceHour).toFixed(0)}<Text style={styles.priceUnit}>/h</Text></Text>
              </View>
            )}
          </View>

          {/* Location */}
          {(studio.address as any)?.city && (
            <View style={styles.locationRow}>
              <LocationDot size={14} color={colors.muted} />
              <Text style={styles.locationText}>{(studio.address as any).city}</Text>
            </View>
          )}

          {/* Rating */}
          {studio.rating != null && studio.rating > 0 ? (
            <View style={styles.ratingRow}>
              <Star size={14} color={colors.warning} />
              <Text style={styles.ratingText}>{studio.rating.toFixed(1)}</Text>
              {studio._count?.reviews != null && (
                <Text style={styles.ratingCount}>({studio._count.reviews} avis)</Text>
              )}
            </View>
          ) : (
            <Text style={styles.ratingCount}>Aucun avis pour le moment.</Text>
          )}

          {/* Description */}
          {studio.description && (
            <Text style={styles.description}>{studio.description}</Text>
          )}

          {/* Quick Actions */}
          <View style={styles.quickActions}>
            <TouchableOpacity
              onPress={() => setShowAddSlotModal(true)}
              activeOpacity={0.8}
              style={styles.quickAction}
            >
              <CalendarPlus size={18} color={colors.primary} />
              <Text style={styles.quickActionText}>Ajouter un créneau</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push({ pathname: '/(host)/bookings', params: { studioId } })}
              activeOpacity={0.8}
              style={[styles.quickAction, { marginLeft: 10 }]}
            >
              <Clock size={18} color={colors.dark} />
              <Text style={[styles.quickActionText, { color: colors.dark }]}>Voir réservations</Text>
            </TouchableOpacity>
          </View>

          {/* Pending Bookings */}
          {pendingBookings.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleRow}>
                  <View style={styles.pendingDot} />
                  <Text style={[styles.sectionTitle, { marginLeft: 6, marginBottom: 0 }]}>En attente ({pendingBookings.length})</Text>
                </View>
              </View>
              {pendingBookings.map((booking) => (
                <View key={booking.id} style={styles.bookingCard}>
                  <View style={styles.bookingInfo}>
                    <Text style={styles.bookingArtist}>{booking.artist?.name ?? 'Artiste'}</Text>
                    <Text style={styles.bookingTime}>
                      {formatDate(booking.slotStart)} · {formatTime(booking.slotStart)} → {formatTime(booking.slotEnd)}
                    </Text>
                    {booking.amount != null && (
                      <Text style={styles.bookingAmount}>€{Number(booking.amount).toFixed(2)}</Text>
                    )}
                  </View>
                  <View style={styles.bookingActions}>
                    <TouchableOpacity
                      onPress={() => updateBookingStatusMutation.mutate({ bookingId: booking.id, status: 'confirmed' })}
                      activeOpacity={0.8}
                      style={styles.approveBtn}
                      disabled={updateBookingStatusMutation.isPending}
                    >
                      <CheckCircle size={14} color="#fff" />
                      <Text style={styles.approveBtnText}>Approuver</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => updateBookingStatusMutation.mutate({ bookingId: booking.id, status: 'cancelled' })}
                      activeOpacity={0.8}
                      style={[styles.declineBtn, { marginLeft: 8 }]}
                      disabled={updateBookingStatusMutation.isPending}
                    >
                      <Xmark size={14} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Confirmed Bookings */}
          {confirmedBookings.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Réservations confirmées ({confirmedBookings.length})</Text>
              {(showAllConfirmed ? confirmedBookings : confirmedBookings.slice(0, 3)).map((booking) => (
                <TouchableOpacity
                  key={booking.id}
                  onPress={() => router.push(`/(host)/bookings/${booking.id}`)}
                  activeOpacity={0.8}
                  style={styles.bookingCard}
                >
                  <View style={styles.bookingInfo}>
                    <Text style={styles.bookingArtist}>{booking.artist?.name ?? 'Artiste'}</Text>
                    <Text style={styles.bookingTime}>
                      {formatDate(booking.slotStart)} · {formatTime(booking.slotStart)} → {formatTime(booking.slotEnd)}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: colors.success + '15' }]}>
                    <Text style={[styles.statusBadgeText, { color: colors.success }]}>Confirmée</Text>
                  </View>
                </TouchableOpacity>
              ))}
              {!showAllConfirmed && confirmedBookings.length > 3 && (
                <TouchableOpacity
                  onPress={() => setShowAllConfirmed(true)}
                  activeOpacity={0.8}
                  style={styles.voirPlusBtn}
                >
                  <Text style={styles.voirPlusBtnText}>
                    Voir plus ({confirmedBookings.length - 3} de plus)
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Slots */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Créneaux disponibles ({slots.length})</Text>
              <TouchableOpacity onPress={() => setShowAddSlotModal(true)} style={styles.addSlotBtn}>
                <Plus size={14} color={colors.primary} />
                <Text style={styles.addSlotBtnText}>Ajouter</Text>
              </TouchableOpacity>
            </View>
            {slots.length === 0 ? (
              <View style={styles.emptySlots}>
                <Text style={styles.emptySlotsText}>Aucun créneau disponible</Text>
              </View>
            ) : (
              slots.slice(0, 10).map((slot) => (
                <View key={slot.id} style={styles.slotRow}>
                  <View style={styles.slotInfo}>
                    <Text style={styles.slotDate}>{formatDate(slot.start)}</Text>
                    <Text style={styles.slotTime}>{formatTime(slot.start)} → {formatTime(slot.end)}</Text>
                  </View>
                  <View style={styles.slotRight}>
                    <View style={[styles.slotStatus, { backgroundColor: slot.isBooked ? `${colors.success}15` : `${colors.info}15` }]}>
                      <Text style={[styles.slotStatusText, { color: slot.isBooked ? colors.success : colors.info }]}>
                        {slot.isBooked ? 'Réservé' : 'Libre'}
                      </Text>
                    </View>
                    {!slot.isBooked && (
                      <TouchableOpacity onPress={() => handleDeleteSlot(slot)} style={[styles.slotDeleteBtn, { marginLeft: 8 }]}>
                        <Trash size={13} color={colors.error} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))
            )}
          </View>

          {/* Equipment */}
          {equipments.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Équipements ({equipments.length})</Text>
              <View style={styles.equipmentGrid}>
                {equipments.map((eq) => (
                  <View key={eq.id} style={styles.equipmentItem}>
                    <Text style={styles.equipmentName} numberOfLines={1}>{eq.name}</Text>
                    {eq.quantity > 1 && <Text style={styles.equipmentQty}>×{eq.quantity}</Text>}
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Add Slot Modal */}
      <Modal visible={showAddSlotModal} animationType="slide" transparent onRequestClose={() => setShowAddSlotModal(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalSheet}>
              <View style={styles.modalDragger} />
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Ajouter un créneau</Text>
                <TouchableOpacity onPress={() => setShowAddSlotModal(false)} style={styles.modalCloseBtn}>
                  <Xmark size={20} color={colors.muted} />
                </TouchableOpacity>
              </View>
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

              <View>
                {/* Mini calendar */}
                <View>
                  <Text style={styles.fieldLabel}>Date</Text>
                  <View style={styles.miniCalHeader}>
                    <TouchableOpacity onPress={prevCalMonth} style={styles.miniCalNavBtn}>
                      <ChevronLeft size={16} color={colors.dark} />
                    </TouchableOpacity>
                    <Text style={styles.miniCalMonthYear}>{MONTHS_FR[calMonth]} {calYear}</Text>
                    <TouchableOpacity onPress={nextCalMonth} style={styles.miniCalNavBtn}>
                      <ChevronRight size={16} color={colors.dark} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.miniCalDayNames}>
                    {DAYS_FR.map((d) => (
                      <Text key={d} style={styles.miniCalDayName}>{d}</Text>
                    ))}
                  </View>
                  <View style={styles.miniCalGrid}>
                    {calCells.map((day, i) => {
                      if (!day) return <View key={`empty-${i}`} style={styles.miniCalCell} />;
                      const dateStr = `${calYear}-${padDate(calMonth + 1)}-${padDate(day)}`;
                      const isSelected = dateStr === slotDate;
                      const isPast = new Date(dateStr) < new Date(_todayStr);
                      const isToday = dateStr === _todayStr;
                      return (
                        <TouchableOpacity
                          key={dateStr}
                          onPress={() => !isPast && setSlotDate(dateStr)}
                          style={[
                            styles.miniCalCell,
                            isToday && styles.miniCalCellToday,
                            isSelected && styles.miniCalCellSelected,
                            isPast && styles.miniCalCellPast,
                          ]}
                        >
                          <Text style={[
                            styles.miniCalCellText,
                            isToday && styles.miniCalCellTextToday,
                            isSelected && styles.miniCalCellTextSelected,
                            isPast && styles.miniCalCellTextPast,
                          ]}>
                            {day}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  {slotDate ? (
                    <Text style={styles.selectedDateLabel}>
                      {new Date(slotDate + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
                    </Text>
                  ) : null}
                </View>
                <View style={{ flexDirection: 'row', marginTop: 16 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.fieldLabel}>Heure début</Text>
                    <TouchableOpacity
                      onPress={() => { setShowStartPicker(true); setShowEndPicker(false); }}
                      style={styles.timeSelector}
                    >
                      <Text style={styles.timeSelectorText}>{slotStart}</Text>
                      <ChevronDown size={14} color={colors.muted} />
                    </TouchableOpacity>
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.fieldLabel}>Heure fin</Text>
                    <TouchableOpacity
                      onPress={() => { setShowEndPicker(true); setShowStartPicker(false); }}
                      style={styles.timeSelector}
                    >
                      <Text style={styles.timeSelectorText}>{slotEnd}</Text>
                      <ChevronDown size={14} color={colors.muted} />
                    </TouchableOpacity>
                  </View>
                </View>
                {showStartPicker && (
                  <TimePicker
                    title="Heure de début"
                    selected={slotStart}
                    onSelect={setSlotStart}
                    onClose={() => setShowStartPicker(false)}
                  />
                )}
                {showEndPicker && (
                  <TimePicker
                    title="Heure de fin"
                    selected={slotEnd}
                    onSelect={setSlotEnd}
                    onClose={() => setShowEndPicker(false)}
                  />
                )}

                <TouchableOpacity
                  onPress={handleAddSlot}
                  disabled={addSlotMutation.isPending}
                  activeOpacity={0.85}
                  style={[styles.confirmBtn, { marginTop: 16 }]}
                >
                  {addSlotMutation.isPending ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.confirmBtnText}>Ajouter le créneau</Text>
                  )}
                </TouchableOpacity>
              </View>
              </ScrollView>
            </View>
          </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  backBtn: { padding: 6, marginLeft: -6 },
  navTitle: {
    flex: 1,
    fontFamily: 'Satoshi-Bold',
    fontSize: 17,
    color: colors.dark,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.light,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageCarousel: { height: 240, position: 'relative' },
  carouselImage: { width: SCREEN_WIDTH, height: 240 },
  imagePlaceholder: {
    height: 240,
    backgroundColor: colors.light,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageDots: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotActive: { backgroundColor: '#fff', width: 18 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  studioName: { fontFamily: 'Satoshi-Bold', fontSize: 22, color: colors.dark, flex: 1, marginRight: 12 },
  priceTag: { backgroundColor: `${colors.accent}15`, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  priceText: { fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.accent },
  priceUnit: { fontFamily: 'Satoshi-Regular', fontSize: 13 },
  locationRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  locationText: { fontFamily: 'Satoshi-Regular', fontSize: 14, color: colors.muted, marginLeft: 6 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  ratingText: { fontFamily: 'Satoshi-Bold', fontSize: 14, color: colors.dark, marginLeft: 4 },
  ratingCount: { fontFamily: 'Satoshi-Regular', fontSize: 13, color: colors.muted, marginLeft: 4 },
  description: { fontFamily: 'Satoshi-Regular', fontSize: 14, color: colors.muted, lineHeight: 21, marginBottom: 16 },
  quickActions: { flexDirection: 'row', marginBottom: 20 },
  quickAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  quickActionText: { fontFamily: 'Satoshi-Bold', fontSize: 13, color: colors.primary, marginLeft: 6 },
  section: { marginBottom: 24 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center' },
  sectionTitle: { fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.dark, marginBottom: 12 },
  pendingDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.warning },
  bookingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bookingInfo: { flex: 1 },
  bookingArtist: { fontFamily: 'Satoshi-Bold', fontSize: 14, color: colors.dark },
  bookingTime: { fontFamily: 'Satoshi-Regular', fontSize: 12, color: colors.muted, marginTop: 2 },
  bookingAmount: { fontFamily: 'Satoshi-Bold', fontSize: 13, color: colors.accent, marginTop: 2 },
  bookingActions: { flexDirection: 'row', alignItems: 'center' },
  approveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#22C55E',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  approveBtnText: { fontFamily: 'Satoshi-Bold', fontSize: 12, color: '#fff', marginLeft: 4 },
  declineBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: `${colors.error}12`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  statusBadgeText: { fontFamily: 'Satoshi-Bold', fontSize: 11 },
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
  addSlotBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  addSlotBtnText: { fontFamily: 'Satoshi-Bold', fontSize: 13, color: colors.primary, marginLeft: 4 },
  slotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 12,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  slotInfo: { flex: 1 },
  slotDate: { fontFamily: 'Satoshi-Bold', fontSize: 13, color: colors.dark },
  slotTime: { fontFamily: 'Satoshi-Regular', fontSize: 12, color: colors.muted, marginTop: 1 },
  slotRight: { flexDirection: 'row', alignItems: 'center' },
  slotStatus: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  slotStatusText: { fontFamily: 'Satoshi-Bold', fontSize: 10, textTransform: 'uppercase' },
  slotDeleteBtn: {
    width: 28, height: 28, borderRadius: 6,
    backgroundColor: `${colors.error}10`,
    justifyContent: 'center', alignItems: 'center',
  },
  emptySlots: { padding: 16, alignItems: 'center' },
  emptySlotsText: { fontFamily: 'Satoshi-Regular', fontSize: 14, color: colors.muted },
  equipmentGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  equipmentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.light,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 8,
    marginBottom: 8,
  },
  equipmentName: { fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.dark },
  equipmentQty: { fontFamily: 'Satoshi-Regular', fontSize: 11, color: colors.muted, marginLeft: 4 },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  errorTitle: { fontFamily: 'Satoshi-Bold', fontSize: 20, color: colors.dark, textAlign: 'center' },
  errorBtn: { marginTop: 20, backgroundColor: colors.primary, paddingHorizontal: 28, paddingVertical: 12, borderRadius: 12 },
  errorBtnText: { fontFamily: 'Satoshi-Bold', fontSize: 15, color: '#fff' },
  // Modal
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    maxHeight: '90%',
  },
  modalDragger: { width: 40, height: 4, backgroundColor: colors.border, borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontFamily: 'Satoshi-Bold', fontSize: 20, color: colors.dark },
  modalCloseBtn: { padding: 6 },
  fieldLabel: { fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.dark, marginBottom: 6 },
  fieldInput: {
    backgroundColor: colors.light,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'Satoshi-Regular',
    fontSize: 15,
    color: colors.dark,
    borderWidth: 1,
    borderColor: colors.border,
  },
  confirmBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  confirmBtnText: { fontFamily: 'Satoshi-Bold', fontSize: 16, color: '#fff' },
  // Mini calendar inside modal
  miniCalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  miniCalNavBtn: { padding: 6, borderRadius: 8, backgroundColor: colors.light },
  miniCalMonthYear: { fontFamily: 'Satoshi-Bold', fontSize: 14, color: colors.dark },
  miniCalDayNames: { flexDirection: 'row', marginBottom: 2 },
  miniCalDayName: {
    flex: 1,
    textAlign: 'center',
    fontFamily: 'Satoshi-Medium',
    fontSize: 10,
    color: colors.muted,
    paddingVertical: 3,
  },
  miniCalGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  miniCalCell: {
    width: `${100 / 7}%` as any,
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 100,
    marginBottom: 2,
  },
  miniCalCellToday: { backgroundColor: '#29235C' },
  miniCalCellSelected: { backgroundColor: colors.accent },
  miniCalCellPast: { opacity: 0.3 },
  miniCalCellText: { fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.dark },
  miniCalCellTextToday: { color: '#fff', fontFamily: 'Satoshi-Bold' },
  miniCalCellTextSelected: { color: '#fff', fontFamily: 'Satoshi-Bold' },
  miniCalCellTextPast: { color: colors.muted },
  selectedDateLabel: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: colors.accent,
    textAlign: 'center',
    marginTop: 8,
    textTransform: 'capitalize',
  },
  // Time selector (dropdown trigger)
  timeSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.light,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timeSelectorText: { fontFamily: 'Satoshi-Bold', fontSize: 15, color: colors.dark },
  // Time picker modal
  tpOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  tpSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '60%',
    paddingBottom: 32,
  },
  tpHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: 'center', marginTop: 12, marginBottom: 4 },
  tpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tpTitle: { fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.dark },
  tpCloseBtn: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8, backgroundColor: `${colors.primary}12` },
  tpCloseBtnText: { fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.primary },
  tpItem: { paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: `${colors.border}60` },
  tpItemActive: { backgroundColor: `${colors.accent}08` },
  tpItemText: { fontFamily: 'Satoshi-Regular', fontSize: 16, color: colors.dark },
  tpItemTextActive: { fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.accent },
});
