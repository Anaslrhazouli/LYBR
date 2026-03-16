import { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  Pressable,
  Dimensions,
  FlatList,
  StatusBar,
  Modal,
  Linking,
  Platform,
  Animated,
  Share,
  Alert,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import MapView, { Marker } from 'react-native-maps';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { apiClient } from '../../../src/services/api/client';
import { colors } from '../../../src/theme';
import { useAuthStore } from '../../../src/stores/authStore';
import type { Studio, Slot, Review, Equipment } from '../../../src/types';
import { Button } from '../../../src/components/ui/Button';
import { Skeleton } from '../../../src/components/ui/Skeleton';
import {
  ArrowLeft,
  Star,
  StarOutline,
  LocationDot,
  Clock,
  Check,
  ChevronDown,
  ChevronUp,
  Xmark,
  Microphone,
  Keyboard,
  Desktop,
  Wheelchair,
  MixerSliders,
  Headphones,
  VolumeHigh,
  Wrench,
  EllipsisVertical,
  Phone,
  Share as ShareIcon,
  Heart,
  HeartFilled,
  HeartOutline,
  Plus,
  LinkIcon,
  CircleExclamation,
  ChevronRight,
} from '../../../src/components/icons';
import { BookingModal } from '../../../src/components/BookingModal';
import { useFavorites } from '../../../src/hooks/useFavorites';
import FavoriteButton from '../../../src/components/FavoriteButton';
import SaveToListBottomSheet from '../../../src/components/SaveToListBottomSheet';
import { addRecentlyViewedStudio } from '../../../src/services/searchStorage';
import { getIconComponent } from '../../../src/components/listIcons';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const IMAGE_HEIGHT = SCREEN_WIDTH;
const LINK_COLOR = '#2853AF';

interface StudioDetail extends Omit<Studio, 'host'> {
  host?: {
    id: string;
    name: string;
    avatarUrl?: string;
    phone?: string;
    email?: string;
  };
  slots: Slot[];
  reviews: Review[];
  equipments: Equipment[];
  averageRating?: number;
  _count?: {
    reviews: number;
    slots: number;
  };
}

// Maps English equipment names (from web EquipmentSelector) → French
const EQUIPMENT_NAME_FR: Record<string, string> = {
  'Microphone (Condenser)': 'Microphone à condensateur',
  'Microphone (Dynamic)': 'Microphone dynamique',
  'Audio Interface': 'Interface audio',
  'Preamp': 'Préampli',
  'Mixing Console': 'Console de mixage',
  'Studio Monitors': 'Enceintes de studio',
  'Headphones': 'Casque',
  'Pop Filter': 'Filtre anti-pop',
  'Shock Mount': 'Suspension antichoc',
  'Acoustic Panels': 'Panneaux acoustiques',
  'Piano/Keyboard': 'Piano / Clavier',
  'Electric Guitar': 'Guitare électrique',
  'Acoustic Guitar': 'Guitare acoustique',
  'Bass Guitar': 'Guitare basse',
  'Drum Kit': 'Batterie',
  'Synthesizer': 'Synthétiseur',
  'MIDI Controller': 'Contrôleur MIDI',
  'Violin': 'Violon',
  'Trumpet': 'Trompette',
  'Saxophone': 'Saxophone',
  'Pro Tools': 'Pro Tools',
  'Logic Pro': 'Logic Pro',
  'Ableton Live': 'Ableton Live',
  'FL Studio': 'FL Studio',
  'Cubase': 'Cubase',
  'Studio One': 'Studio One',
  'Plugin Collection': 'Collection de plugins',
  'Air Conditioning': 'Climatisation',
  'WiFi': 'WiFi',
  'Lounge Area': 'Salon',
  'Kitchenette': 'Kitchenette',
  'Parking': 'Parking',
  'Wheelchair Access': 'Accès PMR',
  '24/7 Access': 'Accès 24h/7j',
  'Security': 'Sécurité',
};

const translateEquipment = (name: string): string => EQUIPMENT_NAME_FR[name] ?? name;

// Maps actual DB category names → French display labels
const EQUIPMENT_CATEGORIES: Record<string, string> = {
  'Recording': 'Enregistrement',
  'Instruments': 'Instruments',
  'Software & DAW': 'Logiciels & DAW',
  'Amenities': 'Accessibilité',
  // fallback lowercase keys
  'microphone': 'Microphones',
  'instruments': 'Instruments',
  'software': 'Logiciels',
  'other': 'Autres',
  'mixer': 'Console de mixage',
  'headphones': 'Casques',
  'speakers': 'Moniteurs & Enceintes',
  'computer': 'Ordinateurs',
};

// Maps actual DB category names → icons
const CATEGORY_ICON_MAP: Record<string, React.ComponentType<{ size?: number; color?: string }>> = {
  'Recording': Microphone,
  'Instruments': Keyboard,
  'Software & DAW': Desktop,
  'Amenities': Wheelchair,
  // fallback lowercase keys
  'microphone': Microphone,
  'instruments': Keyboard,
  'software': Desktop,
  'other': Wheelchair,
  'mixer': MixerSliders,
  'headphones': Headphones,
  'speakers': VolumeHigh,
  'computer': Desktop,
};

// Priority order for displaying facility tiles
const CATEGORY_PRIORITY = [
  'Recording',
  'Instruments',
  'Software & DAW',
  'Amenities',
  // fallback lowercase
  'microphone',
  'instruments',
  'software',
  'other',
  'mixer',
  'headphones',
  'speakers',
  'computer',
];

function getStudioCoords(location?: { lat: number; lng: number }) {
  if (!location) return null;
  const { lat, lng } = location;
  if (lat == null || lng == null || isNaN(lat) || isNaN(lng)) return null;
  return { latitude: Number(lat), longitude: Number(lng) };
}

// ---------- Sub-components ----------

// Lazy-loaded image with fade-in animation
function FadeImage({ uri, style }: { uri: string; style: any }) {
  const opacity = useRef(new Animated.Value(0)).current;

  const onLoad = () => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: 350,
      useNativeDriver: true,
    }).start();
  };

  return (
    <View style={[style, { backgroundColor: colors.light }]}>
      <Animated.Image
        source={{ uri }}
        style={[style, { opacity }]}
        resizeMode="cover"
        onLoad={onLoad}
      />
    </View>
  );
}

function ImageCarousel({ images }: { images: string[] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  if (!images || images.length === 0) {
    return (
      <View
        style={{
          height: IMAGE_HEIGHT,
          backgroundColor: colors.light,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Text style={{ fontSize: 64 }}>🎵</Text>
      </View>
    );
  }

  const handleScroll = (event: any) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setCurrentIndex(index);
  };

  return (
    <View style={{ height: IMAGE_HEIGHT }}>
      <FlatList
        ref={flatListRef}
        data={images}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        keyExtractor={(_, index) => index.toString()}
        renderItem={({ item }) => (
          <FadeImage
            uri={item}
            style={{ width: SCREEN_WIDTH, height: IMAGE_HEIGHT }}
          />
        )}
      />
      {images.length > 1 && (
        <View
          style={{
            position: 'absolute',
            bottom: 32,
            left: 0,
            right: 0,
            flexDirection: 'row',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          {images.map((_, index) => (
            <View
              key={index}
              style={{
                width: currentIndex === index ? 20 : 8,
                height: 8,
                borderRadius: 4,
                backgroundColor:
                  currentIndex === index ? '#FFFFFF' : 'rgba(255,255,255,0.5)',
              }}
            />
          ))}
        </View>
      )}
    </View>
  );
}

function FacilityTile({
  icon: IconComponent,
  label,
}: {
  icon: React.ComponentType<{ size?: number; color?: string }>;
  label: string;
}) {
  return (
    <View style={{ alignItems: 'center', width: (SCREEN_WIDTH - 48 - 36) / 4 }}>
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: 28,
          borderWidth: 1.5,
          borderColor: colors.border,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: '#FFFFFF',
        }}
      >
        <IconComponent size={22} color={colors.dark} />
      </View>
      <Text
        style={{
          fontFamily: 'Satoshi-Medium',
          fontSize: 11,
          color: colors.muted,
          textAlign: 'center',
          marginTop: 6,
          lineHeight: 14,
        }}
        numberOfLines={2}
      >
        {label}
      </Text>
    </View>
  );
}

function ReviewCard({ review, showDivider = true }: { review: Review; showDivider?: boolean }) {
  const now = new Date();
  const created = new Date(review.createdAt);
  const diffMs = now.getTime() - created.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  let timeAgo: string;
  if (diffDays === 0) timeAgo = "Aujourd'hui";
  else if (diffDays === 1) timeAgo = 'Hier';
  else if (diffDays < 7) timeAgo = `Il y a ${diffDays} jours`;
  else if (diffDays < 30) timeAgo = `Il y a ${Math.floor(diffDays / 7)} sem.`;
  else if (diffDays < 365) timeAgo = `Il y a ${Math.floor(diffDays / 30)} mois`;
  else timeAgo = `Il y a ${Math.floor(diffDays / 365)} an${Math.floor(diffDays / 365) > 1 ? 's' : ''}`;

  const reviewerName = review.reviewer?.name ?? 'Artiste anonyme';
  const reviewerAvatar = review.reviewer?.avatarUrl;

  return (
    <View>
      <View style={{ flexDirection: 'row', paddingVertical: 16 }}>
        {/* Avatar */}
        <View style={{ justifyContent: 'center', marginRight: 14 }}>
          {reviewerAvatar ? (
            <Image
              source={{ uri: reviewerAvatar }}
              style={{ width: 46, height: 46, borderRadius: 23 }}
            />
          ) : (
            <View
              style={{
                width: 46,
                height: 46,
                borderRadius: 23,
                backgroundColor: `${colors.accent}15`,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  fontFamily: 'Satoshi-Bold',
                  fontSize: 18,
                  color: colors.accent,
                }}
              >
                {reviewerName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
        </View>

        {/* Content */}
        <View style={{ flex: 1 }}>
          {/* Name + rating */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 15, color: colors.dark, flex: 1 }} numberOfLines={1}>
              {reviewerName}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 8 }}>
              <Star size={14} color={colors.warning} />
              <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 13, color: colors.dark, marginLeft: 4 }}>
                {review.rating.toFixed(1)}
              </Text>
            </View>
          </View>

          {/* Relative date */}
          <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 12, color: colors.subtle, marginTop: 3 }}>
            {timeAgo}
          </Text>

          {/* Comment */}
          {review.comment && (
            <Text
              style={{
                fontFamily: 'Satoshi-Medium',
                fontSize: 13,
                color: colors.dark,
                lineHeight: 20,
                marginTop: 8,
              }}
            >
              {review.comment}
            </Text>
          )}
        </View>
      </View>

      {/* Divider */}
      {showDivider && (
        <View style={{ height: 1, backgroundColor: colors.border, marginLeft: 60 }} />
      )}
    </View>
  );
}

function SlotCard({
  slot,
  priceHour,
  onBook,
}: {
  slot: Slot;
  priceHour: number;
  onBook: () => void;
}) {
  const startDate = new Date(slot.start);
  const endDate = new Date(slot.end);
  const isBooked = slot.isBooked;

  const formattedDate = startDate.toLocaleDateString('fr-FR', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const formattedTimeStart = startDate.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const formattedTimeEnd = endDate.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const durationHours = Math.round(
    (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60),
  );
  const estimatedPrice = durationHours * priceHour;

  return (
    <Pressable onPress={onBook} disabled={isBooked}>
      {({ pressed }) => (
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 16,
            padding: 16,
            marginRight: 16,
            width: 180,
            borderWidth: 1.5,
            borderColor: pressed ? colors.accent : colors.border,
            opacity: isBooked ? 0.5 : 1,
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.06,
            shadowRadius: 8,
            elevation: 2,
          }}
        >
          <Text
            style={{
              fontFamily: 'Satoshi-Bold',
              fontSize: 14,
              color: colors.dark,
              marginBottom: 12,
              textTransform: 'capitalize',
            }}
          >
            {formattedDate}
          </Text>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 14,
              gap: 6,
            }}
          >
            <Clock size={14} color={colors.accent} />
            <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.dark }}>
              {formattedTimeStart} → {formattedTimeEnd}
            </Text>
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View
              style={{
                backgroundColor: `${colors.info}15`,
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 8,
              }}
            >
              <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 12, color: colors.info }}>
                {durationHours}h
              </Text>
            </View>
            <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.accent }}>
              ~€{estimatedPrice}
            </Text>
          </View>
          {isBooked && (
            <View
              style={{
                position: 'absolute',
                top: 8,
                right: 8,
                backgroundColor: `${colors.muted}20`,
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 6,
              }}
            >
              <Text
                style={{ fontFamily: 'Satoshi-Medium', fontSize: 10, color: colors.muted }}
              >
                Réservé
              </Text>
            </View>
          )}
        </View>
      )}
    </Pressable>
  );
}

// ---------- Reviews Bottom Sheet Modal ----------

function ReviewsModal({
  visible,
  onClose,
  reviews,
  avgRating,
}: {
  visible: boolean;
  onClose: () => void;
  reviews: Review[];
  avgRating: number;
}) {
  const insets = useSafeAreaInsets();
  const reviewCount = reviews.length;

  // Compute rating distribution
  const ratingCounts = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    reviews.forEach((r) => { counts[r.rating - 1]++; });
    return counts;
  }, [reviews]);

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            height: SCREEN_HEIGHT * 0.85,
            paddingBottom: insets.bottom > 0 ? insets.bottom : 20,
          }}
        >
          {/* Handle bar */}
          <View style={{ alignItems: 'center', paddingVertical: 12 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
          </View>

          {/* Header */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingHorizontal: 24,
              marginBottom: 16,
            }}
          >
            <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 20, color: colors.dark }}>
              Avis ({reviewCount})
            </Text>
            <Pressable
              onPress={onClose}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: colors.light,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Xmark size={18} color={colors.dark} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Rating breakdown */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginHorizontal: 24,
                marginBottom: 24,
              }}
            >
              {/* Left: big average */}
              <View style={{ alignItems: 'center', marginRight: 24 }}>
                <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 44, color: colors.dark, lineHeight: 48 }}>
                  {avgRating.toFixed(1)}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    s <= Math.round(avgRating)
                      ? <Star key={s} size={14} color={colors.warning} />
                      : <StarOutline key={s} size={14} color={colors.border} />
                  ))}
                </View>
                <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 12, color: colors.subtle, marginTop: 4 }}>
                  {reviewCount} avis
                </Text>
              </View>

              {/* Right: bars */}
              <View style={{ flex: 1 }}>
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = ratingCounts[star - 1];
                  const pct = reviewCount > 0 ? (count / reviewCount) * 100 : 0;
                  return (
                    <View key={star} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: star > 1 ? 6 : 0 }}>
                      <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 12, color: colors.muted, width: 14, textAlign: 'right' }}>
                        {star}
                      </Text>
                      <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: `${colors.dark}10`, marginLeft: 10, marginRight: 10, overflow: 'hidden' }}>
                        <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.warning, width: `${pct}%` }} />
                      </View>
                      <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 11, color: colors.subtle, width: 18 }}>
                        {count}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Divider */}
            <View style={{ height: 1, backgroundColor: colors.border, marginHorizontal: 24, marginBottom: 20 }} />

            {/* All reviews */}
            <View style={{ paddingHorizontal: 24 }}>
              <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.dark, marginBottom: 16 }}>
                Avis des utilisateurs ({reviewCount})
              </Text>
              {reviews.map((review, index) => (
                <ReviewCard key={review.id} review={review} showDivider={index < reviews.length - 1} />
              ))}
            </View>

            <View style={{ height: 24 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ---------- Facilities Bottom Sheet Modal ----------

function FacilitiesModal({
  visible,
  onClose,
  groupedEquipment,
}: {
  visible: boolean;
  onClose: () => void;
  groupedEquipment: Record<string, Equipment[]>;
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const insets = useSafeAreaInsets();

  const toggleCategory = (cat: string) => {
    setExpanded((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const sortedCategories = useMemo(() => {
    const cats = Object.keys(groupedEquipment);
    return cats.sort((a, b) => {
      const ai = CATEGORY_PRIORITY.indexOf(a);
      const bi = CATEGORY_PRIORITY.indexOf(b);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });
  }, [groupedEquipment]);

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            height: SCREEN_HEIGHT * 0.75,
            paddingBottom: insets.bottom > 0 ? insets.bottom : 20,
          }}
        >
          {/* Handle bar */}
          <View style={{ alignItems: 'center', paddingVertical: 12 }}>
            <View
              style={{
                width: 40,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.border,
              }}
            />
          </View>

          {/* Header */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingHorizontal: 24,
              marginBottom: 8,
            }}
          >
            <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 20, color: colors.dark }}>
              Équipements
            </Text>
            <Pressable
              onPress={onClose}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: colors.light,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Xmark size={18} color={colors.dark} />
            </Pressable>
          </View>

          {/* Accordion list */}
          <ScrollView showsVerticalScrollIndicator={false}>
            {sortedCategories.map((cat) => {
              const items = groupedEquipment[cat];
              const isExpanded = expanded[cat] ?? false;
              const IconComp = CATEGORY_ICON_MAP[cat] ?? Wrench;

              return (
                <View key={cat}>
                  <Pressable
                    onPress={() => toggleCategory(cat)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingHorizontal: 24,
                      paddingVertical: 14,
                      gap: 12,
                    }}
                  >
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: `${colors.dark}10`,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    >
                      <IconComp size={18} color={colors.dark} />
                    </View>
                    <Text
                      style={{
                        flex: 1,
                        fontFamily: 'Satoshi-Bold',
                        fontSize: 16,
                        color: colors.dark,
                      }}
                    >
                      {EQUIPMENT_CATEGORIES[cat] ?? cat}
                    </Text>
                    <Text
                      style={{
                        fontFamily: 'Satoshi-Medium',
                        fontSize: 13,
                        color: colors.muted,
                        marginRight: 4,
                      }}
                    >
                      ({items.length})
                    </Text>
                    {isExpanded ? (
                      <ChevronUp size={16} color={colors.muted} />
                    ) : (
                      <ChevronDown size={16} color={colors.muted} />
                    )}
                  </Pressable>

                  {isExpanded && (
                    <View style={{ paddingLeft: 76, paddingRight: 24, paddingBottom: 8 }}>
                      {items.map((eq) => (
                        <View
                          key={eq.id}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            paddingVertical: 8,
                            gap: 8,
                          }}
                        >
                          <Check size={14} color={colors.success} />
                          <Text
                            style={{
                              fontFamily: 'Satoshi-Medium',
                              fontSize: 14,
                              color: colors.dark,
                            }}
                          >
                            {translateEquipment(eq.name)}
                            {eq.quantity > 1 ? ` (×${eq.quantity})` : ''}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}

                  <View
                    style={{
                      height: 1,
                      backgroundColor: colors.border,
                      marginHorizontal: 24,
                    }}
                  />
                </View>
              );
            })}
            <View style={{ height: 16 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ---------- Main Screen ----------

export default function StudioDetailScreen() {
  const { studioId } = useLocalSearchParams<{ studioId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [isBookingModalVisible, setIsBookingModalVisible] = useState(false);
  const [isReviewsModalVisible, setIsReviewsModalVisible] = useState(false);
  const [isDescExpanded, setIsDescExpanded] = useState(false);
  const [isFacilitiesModalVisible, setIsFacilitiesModalVisible] = useState(false);
  const [showPhoneTooltip, setShowPhoneTooltip] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [saveToListVisible, setSaveToListVisible] = useState(false);
  const pendingActionRef = useRef<'share' | 'list' | null>(null);
  const phoneTooltipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Run pending action after modal closes
  useEffect(() => {
    if (!showMoreMenu && pendingActionRef.current) {
      const action = pendingActionRef.current;
      pendingActionRef.current = null;
      const timer = setTimeout(() => {
        if (action === 'share') handleShare();
        else if (action === 'list') setSaveToListVisible(true);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [showMoreMenu]);
  const tooltipAnim = useRef(new Animated.Value(0)).current;

  const { isFavorited, toggleFavorite, getLists } = useFavorites(studioId ? [studioId] : []);

  const { data: studio, isLoading, isError, refetch } = useQuery({
    queryKey: ['studio', studioId],
    queryFn: async () => {
      const response = await apiClient.get<StudioDetail>(`/studios/${studioId}`);
      return response.data;
    },
    enabled: !!studioId,
  });

  // Track recently viewed
  useEffect(() => {
    if (studio) {
      addRecentlyViewedStudio({
        id: studio.id,
        name: studio.name,
        city: studio.address?.city ?? 'Lieu non défini',
        image: studio.images?.[0] ?? null,
        priceHour: studio.priceHour ?? 0,
        rating: studio.averageRating ?? (studio.reviews?.length ? studio.reviews.reduce((sum, r) => sum + r.rating, 0) / studio.reviews.length : 0),
      });
    }
  }, [studio?.id]);

  const groupedEquipment = useMemo(() => {
    if (!studio?.equipments) return {};
    return studio.equipments.reduce(
      (acc, eq) => {
        const category = eq.category || 'other';
        if (!acc[category]) acc[category] = [];
        acc[category].push(eq);
        return acc;
      },
      {} as Record<string, Equipment[]>,
    );
  }, [studio?.equipments]);

  // Build facility tiles: first equipment from each category, in priority order
  const facilityTiles = useMemo(() => {
    const available = CATEGORY_PRIORITY.filter((cat) => groupedEquipment[cat]);
    // Add any remaining categories not in the priority list
    Object.keys(groupedEquipment).forEach((cat) => {
      if (!available.includes(cat)) available.push(cat);
    });
    return available.slice(0, 4).map((cat) => ({
      category: cat,
      label: translateEquipment(groupedEquipment[cat][0].name),
      icon: CATEGORY_ICON_MAP[cat] ?? Wrench,
    }));
  }, [groupedEquipment]);

  const availableSlots = useMemo(() => {
    return (studio?.slots ?? []).filter((s) => !s.isBooked);
  }, [studio?.slots]);

  const reviewCount = studio?._count?.reviews ?? studio?.reviews?.length ?? 0;
  const avgRating = useMemo(() => {
    if (!studio?.reviews || studio.reviews.length === 0) return 0;
    return studio.reviews.reduce((sum, r) => sum + r.rating, 0) / studio.reviews.length;
  }, [studio?.reviews]);

  const studioCoords = useMemo(
    () => getStudioCoords(studio?.location as { lat: number; lng: number } | undefined),
    [studio?.location],
  );

  const { status: authStatus } = useAuthStore();
  const isGuest = authStatus !== 'authenticated';

  const handleBookSlot = (slot: Slot) => {
    if (isGuest) {
      Alert.alert(
        'Connexion requise',
        'Connecte-toi pour r\u00e9server une session.',
        [
          { text: 'Annuler', style: 'cancel' },
          { text: 'Se connecter', onPress: () => router.push('/(auth)/login') },
        ],
      );
      return;
    }
    setSelectedSlot(slot);
    setIsBookingModalVisible(true);
  };

  const handleBookingSuccess = (_bookingId: string) => {
    refetch();
  };

  const hostPhone = studio?.host?.phone;
  const hostEmail = studio?.host?.email;
  const hasContact = !!hostPhone || !!hostEmail;

  const handlePhonePress = () => {
    if (!hasContact) return;
    if (showPhoneTooltip) {
      // Already showing — dismiss
      Animated.timing(tooltipAnim, { toValue: 0, duration: 150, useNativeDriver: true }).start(() =>
        setShowPhoneTooltip(false),
      );
      return;
    }
    setShowPhoneTooltip(true);
    tooltipAnim.setValue(0);
    Animated.spring(tooltipAnim, {
      toValue: 1,
      damping: 16,
      stiffness: 200,
      mass: 0.6,
      useNativeDriver: true,
    }).start();
    if (phoneTooltipTimer.current) clearTimeout(phoneTooltipTimer.current);
    phoneTooltipTimer.current = setTimeout(() => {
      Animated.timing(tooltipAnim, { toValue: 0, duration: 150, useNativeDriver: true }).start(() =>
        setShowPhoneTooltip(false),
      );
    }, 4000);
  };

  const handleCallHost = () => {
    Animated.timing(tooltipAnim, { toValue: 0, duration: 100, useNativeDriver: true }).start(() => {
      setShowPhoneTooltip(false);
      if (hostPhone) {
        Linking.openURL(`tel:${hostPhone}`);
      } else if (hostEmail) {
        Linking.openURL(`mailto:${hostEmail}`);
      }
    });
  };

  const handleShare = async () => {
    if (!studio) return;
    const city = studio.address?.city ?? '';
    const price = studio.priceHour ?? 0;
    const url = `https://lybr.up.railway.app/studios/${studioId}`;
    try {
      await Share.share({
        message: `${studio.name} — Studio d'enregistrement${city ? ` à ${city}` : ''} • ${price} €/h\n\nDécouvre ce studio sur LYBR !\n${url}`,
        url,
      });
    } catch {}
  };

  const handleCopyAddress = () => {
    setShowMoreMenu(false);
    if (!studio) return;
    const address = [studio.address?.street, studio.address?.postalCode, studio.address?.city]
      .filter(Boolean)
      .join(', ');
    if (address) {
      // Use Share as a copy fallback (clipboard needs expo-clipboard)
      Share.share({ message: address });
    }
  };

  // ---- Loading state ----
  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
        <Skeleton width="100%" height={IMAGE_HEIGHT} borderRadius={0} />
        <View
          style={{
            marginTop: -24,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            backgroundColor: '#FFFFFF',
            padding: 24,
          }}
        >
          <Skeleton width="60%" height={24} borderRadius={6} />
          <Skeleton width="40%" height={16} borderRadius={4} style={{ marginTop: 12 }} />
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} width={56} height={56} borderRadius={28} />
            ))}
          </View>
          <Skeleton width="100%" height={80} borderRadius={8} style={{ marginTop: 24 }} />
        </View>
      </View>
    );
  }

  // ---- Error state ----
  if (isError || !studio) {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <StatusBar barStyle="dark-content" />
        <View style={{ padding: 20, paddingTop: insets.top + 12 }}>
          <Pressable onPress={() => router.back()} style={{ padding: 8, marginLeft: -8 }}>
            <ArrowLeft size={24} color={colors.dark} />
          </Pressable>
        </View>
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 40,
          }}
        >
          <Text style={{ fontSize: 48, marginBottom: 16 }}>😕</Text>
          <Text
            style={{
              fontFamily: 'Satoshi-Medium',
              fontSize: 18,
              color: colors.dark,
              textAlign: 'center',
            }}
          >
            Studio introuvable
          </Text>
          <Button variant="primary" onPress={() => router.back()} style={{ marginTop: 24 }}>
            Retour
          </Button>
        </View>
      </View>
    );
  }

  const descriptionNeedsTruncation = (studio.description?.length ?? 0) > 150;

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        bounces={false}
        onScrollBeginDrag={() => showPhoneTooltip && setShowPhoneTooltip(false)}
      >
        {/* ===== Hero Image ===== */}
        <View style={{ height: IMAGE_HEIGHT }}>
          <ImageCarousel images={studio.images ?? []} />

          <LinearGradient
            colors={['rgba(0,0,0,0.5)', 'rgba(0,0,0,0)']}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: insets.top + 80,
            }}
          />

          {/* Header overlay */}
          <View
            style={{
              position: 'absolute',
              top: insets.top + 8,
              left: 0,
              right: 0,
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 20,
            }}
          >
            <Pressable
              onPress={() => router.back()}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'rgba(255,255,255,0.2)',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <ArrowLeft size={20} color="#FFFFFF" />
            </Pressable>

            <Text
              style={{
                flex: 1,
                fontFamily: 'Satoshi-Bold',
                fontSize: 18,
                color: '#FFFFFF',
                textAlign: 'center',
              }}
            >
              Détail du Studio
            </Text>

            <Pressable
              onPress={() => setShowMoreMenu(true)}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'rgba(255,255,255,0.2)',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <EllipsisVertical size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* ===== Content Card (overlapping image) ===== */}
        <View
          style={{
            marginTop: -24,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            backgroundColor: '#FFFFFF',
            paddingTop: 24,
            paddingBottom: 120,
          }}
        >
          <View style={{ paddingHorizontal: 24 }}>
            {/* Studio Name */}
            <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 22, color: colors.dark }}>
              {studio.name}
            </Text>

            {/* ===== Saved lists ===== */}
            {studioId && getLists(studioId).length > 0 && (() => {
              const allLists = getLists(studioId);
              const sorted = [...allLists].sort((a, b) => (a.isDefault === b.isDefault ? 0 : a.isDefault ? -1 : 1));
              return (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setSaveToListVisible(true)}
                  style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}
                >
                  {sorted.map((list) => {
                    const isFav = list.isDefault;
                    const IconComp = isFav ? HeartFilled : (getIconComponent(list.icon) || Heart);
                    return (
                      <View
                        key={list.id}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          backgroundColor: isFav ? 'rgba(251,53,14,0.07)' : '#F3F4F6',
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 10,
                          marginRight: 8,
                          marginBottom: 6,
                          borderWidth: 1,
                          borderColor: isFav ? 'rgba(251,53,14,0.15)' : '#E5E7EB',
                        }}
                      >
                        <IconComp size={12} color={isFav ? '#FB350E' : '#29235C'} />
                        <Text
                          style={{
                            fontFamily: 'Satoshi-Medium',
                            fontSize: 12,
                            color: isFav ? '#FB350E' : '#29235C',
                            marginLeft: 6,
                          }}
                        >
                          {list.name}
                        </Text>
                      </View>
                    );
                  })}
                </TouchableOpacity>
              );
            })()}

            {/* Location + Rating + Phone */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: 10,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                {/* Location */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <LocationDot size={14} color={colors.dark} />
                  <Text
                    style={{
                      fontFamily: 'Satoshi-Medium',
                      fontSize: 14,
                      color: colors.muted,
                    }}
                  >
                    {studio.address?.city ?? 'Lieu non défini'}
                  </Text>
                </View>

                {/* Rating */}
                {reviewCount > 0 && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Star size={16} color={colors.warning} />
                    <Text
                      style={{
                        fontFamily: 'Satoshi-Bold',
                        fontSize: 14,
                        color: colors.dark,
                      }}
                    >
                      {avgRating.toFixed(1)}
                    </Text>
                  </View>
                )}
              </View>

              {/* Phone/Contact button with tooltip */}
              <View style={{ zIndex: 100 }}>
                <Pressable
                  onPress={handlePhonePress}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    borderWidth: 1.5,
                    borderColor: hasContact ? colors.border : colors.light,
                    justifyContent: 'center',
                    alignItems: 'center',
                    opacity: hasContact ? 1 : 0.4,
                  }}
                >
                  <Phone size={20} color={colors.dark} />
                </Pressable>

                {/* Contact tooltip */}
                {showPhoneTooltip && hasContact && (
                  <Animated.View
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 52,
                      zIndex: 200,
                      opacity: tooltipAnim,
                      transform: [
                        { translateY: tooltipAnim.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) },
                        { scale: tooltipAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
                      ],
                    }}
                  >
                    <Pressable
                      onPress={handleCallHost}
                      style={{
                        backgroundColor: '#FFFFFF',
                        borderRadius: 14,
                        borderWidth: 1.5,
                        borderColor: `${LINK_COLOR}30`,
                        paddingHorizontal: 16,
                        paddingVertical: 12,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 10,
                        minWidth: 220,
                        ...Platform.select({
                          ios: {
                            shadowColor: LINK_COLOR,
                            shadowOffset: { width: 0, height: 4 },
                            shadowOpacity: 0.12,
                            shadowRadius: 12,
                          },
                          android: { elevation: 6 },
                        }),
                      }}
                    >
                      <View
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 18,
                          backgroundColor: `${LINK_COLOR}12`,
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      >
                        <Phone size={16} color={LINK_COLOR} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            color: colors.dark,
                            fontFamily: 'Satoshi-Bold',
                            fontSize: 14,
                          }}
                        >
                          {hostPhone ?? hostEmail}
                        </Text>
                        <Text
                          style={{
                            color: LINK_COLOR,
                            fontFamily: 'Satoshi-Medium',
                            fontSize: 12,
                            marginTop: 1,
                          }}
                        >
                          {hostPhone ? 'Appeler le studio' : 'Envoyer un e-mail'}
                        </Text>
                      </View>
                    </Pressable>
                  </Animated.View>
                )}
              </View>
            </View>
          </View>

          {/* ===== Équipements (Common Facilities) ===== */}
          {facilityTiles.length > 0 && (
            <View style={{ marginTop: 28 }}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingHorizontal: 24,
                  marginBottom: 16,
                }}
              >
                <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.dark }}>
                  Équipements
                </Text>
                <Pressable onPress={() => setIsFacilitiesModalVisible(true)}>
                  <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 14, color: LINK_COLOR }}>
                    Voir plus
                  </Text>
                </Pressable>
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  paddingHorizontal: 24,
                }}
              >
                {facilityTiles.map((tile) => (
                  <FacilityTile key={tile.category} icon={tile.icon} label={tile.label} />
                ))}
              </View>
            </View>
          )}

          {/* ===== Description ===== */}
          {studio.description && (
            <View style={{ marginTop: 28, paddingHorizontal: 24 }}>
              <Text
                style={{
                  fontFamily: 'Satoshi-Bold',
                  fontSize: 16,
                  color: colors.dark,
                  marginBottom: 10,
                }}
              >
                Description
              </Text>
              <Text
                style={{
                  fontFamily: 'Satoshi-Medium',
                  fontSize: 14,
                  color: colors.subtle,
                  lineHeight: 22,
                }}
                numberOfLines={isDescExpanded ? undefined : 4}
              >
                {studio.description}
              </Text>
              {descriptionNeedsTruncation && !isDescExpanded && (
                <Pressable onPress={() => setIsDescExpanded(true)} style={{ marginTop: 4 }}>
                  <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 14, color: LINK_COLOR }}>
                    Lire plus
                  </Text>
                </Pressable>
              )}
              {isDescExpanded && descriptionNeedsTruncation && (
                <Pressable onPress={() => setIsDescExpanded(false)} style={{ marginTop: 4 }}>
                  <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 14, color: LINK_COLOR }}>
                    Lire moins
                  </Text>
                </Pressable>
              )}
            </View>
          )}

          {/* ===== Localisation du studio ===== */}
          <View style={{ marginTop: 28, paddingHorizontal: 24 }}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 10,
              }}
            >
              <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.dark }}>
                Localisation du studio
              </Text>
              {studioCoords && (
                <Pressable onPress={() => router.push({ pathname: '/(tabs)/discover/map', params: { studioId } })}>
                  <Text
                    style={{
                      fontFamily: 'Satoshi-Medium',
                      fontSize: 13,
                      color: LINK_COLOR,
                    }}
                  >
                    Voir sur la carte
                  </Text>
                </Pressable>
              )}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <LocationDot size={16} color={colors.subtle} />
              <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.subtle }}>
                {[studio.address?.street, studio.address?.postalCode, studio.address?.city]
                  .filter(Boolean)
                  .join(', ') || 'Adresse non disponible'}
              </Text>
            </View>

            {/* Mini Map — tap to open full map with studio selected */}
            {studioCoords && (
              <Pressable onPress={() => router.push({ pathname: '/(tabs)/discover/map', params: { studioId } })}>
              <View
                style={{
                  height: 160,
                  borderRadius: 14,
                  overflow: 'hidden',
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
                pointerEvents="none"
              >
                <MapView
                  style={{ flex: 1 }}
                  initialRegion={{
                    ...studioCoords,
                    latitudeDelta: 0.008,
                    longitudeDelta: 0.008,
                  }}
                  scrollEnabled={false}
                  zoomEnabled={false}
                  rotateEnabled={false}
                  pitchEnabled={false}
                  toolbarEnabled={false}
                  showsCompass={false}
                  showsMyLocationButton={false}
                >
                  <Marker coordinate={studioCoords} tracksViewChanges={false}>
                    <View style={{ alignItems: 'center' }}>
                      <View
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: 24,
                          borderWidth: 3,
                          borderColor: colors.dark,
                          overflow: 'hidden',
                          backgroundColor: colors.light,
                        }}
                      >
                        {studio.images?.[0] ? (
                          <Image
                            source={{ uri: studio.images[0] }}
                            style={{ width: '100%', height: '100%' }}
                            resizeMode="cover"
                          />
                        ) : (
                          <View
                            style={{
                              flex: 1,
                              justifyContent: 'center',
                              alignItems: 'center',
                            }}
                          >
                            <Text style={{ fontSize: 18 }}>🎵</Text>
                          </View>
                        )}
                      </View>
                      {/* Rating badge below marker */}
                      {avgRating > 0 && (
                        <View
                          style={{
                            position: 'absolute',
                            bottom: -2,
                            flexDirection: 'row',
                            alignItems: 'center',
                            backgroundColor: '#FFFFFF',
                            paddingHorizontal: 5,
                            paddingVertical: 2,
                            borderRadius: 8,
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: 1 },
                            shadowOpacity: 0.15,
                            shadowRadius: 2,
                            elevation: 3,
                          }}
                        >
                          <Star size={8} color={colors.warning} />
                          <Text
                            style={{
                              fontFamily: 'Satoshi-Bold',
                              fontSize: 9,
                              color: colors.dark,
                              marginLeft: 2,
                            }}
                          >
                            {avgRating.toFixed(1)}
                          </Text>
                        </View>
                      )}
                    </View>
                  </Marker>
                </MapView>
              </View>
              </Pressable>
            )}
          </View>

          {/* ===== Reviews ===== */}
          {(!studio.reviews || studio.reviews.length === 0) && (
            <View style={{ marginTop: 28, paddingHorizontal: 24 }}>
              <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.dark, marginBottom: 12 }}>
                Avis
              </Text>
              <View style={{ backgroundColor: `${colors.muted}08`, borderRadius: 14, padding: 24, alignItems: 'center' }}>
                <Star size={28} color={`${colors.muted}40`} />
                <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 10 }}>
                  Sois le premier à partager ton expérience !
                </Text>
              </View>
            </View>
          )}
          {studio.reviews && studio.reviews.length > 0 && (
            <View style={{ marginTop: 28, paddingHorizontal: 24 }}>
              <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.dark, marginBottom: 16 }}>
                Avis
              </Text>

              {/* Rating summary */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginBottom: 20,
                }}
              >
                {/* Left: big number + stars */}
                <View style={{ alignItems: 'center', marginRight: 20 }}>
                  <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 36, color: colors.dark, lineHeight: 40 }}>
                    {avgRating.toFixed(1)}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      s <= Math.round(avgRating)
                        ? <Star key={s} size={12} color={colors.warning} />
                        : <StarOutline key={s} size={12} color={colors.border} />
                    ))}
                  </View>
                  <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 11, color: colors.subtle, marginTop: 4 }}>
                    {reviewCount} avis
                  </Text>
                </View>

                {/* Right: rating bars */}
                <View style={{ flex: 1 }}>
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = studio.reviews.filter((r) => r.rating === star).length;
                    const pct = reviewCount > 0 ? (count / reviewCount) * 100 : 0;
                    return (
                      <View key={star} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: star > 1 ? 4 : 0 }}>
                        <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 11, color: colors.muted, width: 12, textAlign: 'right' }}>
                          {star}
                        </Text>
                        <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: `${colors.dark}10`, marginLeft: 8, marginRight: 8, overflow: 'hidden' }}>
                          <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.warning, width: `${pct}%` }} />
                        </View>
                        <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 10, color: colors.subtle, width: 16 }}>
                          {count}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>

              {/* Preview: first 2 reviews */}
              {studio.reviews.slice(0, 2).map((review, index) => (
                <ReviewCard key={review.id} review={review} showDivider={index < Math.min(studio.reviews.length, 2) - 1} />
              ))}

              {/* View all button */}
              {reviewCount > 2 && (
                <Pressable
                  onPress={() => setIsReviewsModalVisible(true)}
                  style={{
                    backgroundColor: colors.dark,
                    borderRadius: 14,
                    paddingVertical: 14,
                    alignItems: 'center',
                    marginTop: 4,
                  }}
                >
                  <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 15, color: '#FFFFFF' }}>
                    Voir les {reviewCount} avis
                  </Text>
                </Pressable>
              )}
            </View>
          )}

          {/* ===== Available Slots ===== */}
          {studio.slots && studio.slots.length > 0 && (
            <View style={{ marginTop: 28 }}>
              <Text
                style={{
                  fontFamily: 'Satoshi-Bold',
                  fontSize: 16,
                  color: colors.dark,
                  marginBottom: 6,
                  paddingHorizontal: 24,
                }}
              >
                Créneaux disponibles
              </Text>
              <Text
                style={{
                  fontFamily: 'Satoshi-Medium',
                  fontSize: 13,
                  color: colors.muted,
                  marginBottom: 16,
                  paddingHorizontal: 24,
                }}
              >
                Sélectionnez un créneau pour réserver
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                  paddingHorizontal: 24,
                  paddingRight: 40,
                  paddingVertical: 4,
                }}
              >
                {studio.slots
                  .filter((s) => !s.isBooked)
                  .map((slot) => (
                    <SlotCard
                      key={slot.id}
                      slot={slot}
                      priceHour={studio.priceHour ?? 0}
                      onBook={() => handleBookSlot(slot)}
                    />
                  ))}
              </ScrollView>
            </View>
          )}
        </View>
      </ScrollView>

      {/* ===== Fixed Bottom CTA ===== */}
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: '#FFFFFF',
          paddingHorizontal: 24,
          paddingTop: 14,
          paddingBottom: insets.bottom > 0 ? insets.bottom : 20,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View>
          <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.subtle }}>
            Price
          </Text>
          <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 22, color: colors.dark }}>
            {studio.priceHour ?? 0} € / heure
          </Text>
        </View>
        <Button
          variant="primary"
          size="md"
          style={{ flexShrink: 1, maxWidth: '55%' }}
          disabled={!isGuest && availableSlots.length === 0}
          onPress={() => {
            if (isGuest) {
              Alert.alert(
                'Connexion requise',
                'Connecte-toi pour réserver une session.',
                [
                  { text: 'Annuler', style: 'cancel' },
                  { text: 'Se connecter', onPress: () => router.push('/(auth)/login') },
                ],
              );
              return;
            }
            setIsBookingModalVisible(true);
          }}
        >
          {isGuest ? 'Se connecter pour réserver' : 'Réservez'}
        </Button>
      </View>

      {/* ===== More Menu (3-dots) ===== */}
      <Modal
        visible={showMoreMenu}
        animationType="none"
        transparent
        onRequestClose={() => setShowMoreMenu(false)}
      >
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <TouchableOpacity
            activeOpacity={1}
            style={{ ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)' }}
            onPress={() => setShowMoreMenu(false)}
          />
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              paddingTop: 14,
              paddingBottom: insets.bottom > 0 ? insets.bottom + 12 : 28,
              paddingHorizontal: 24,
            }}
          >
            {/* Handle */}
            <View style={{ alignItems: 'center', marginBottom: 20 }}>
              <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: '#E5E7EB' }} />
            </View>

            {/* 3 action buttons in a row */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-start' }}>

              {/* Favorite */}
              <TouchableOpacity
                activeOpacity={0.6}
                onPress={() => {
                  if (studioId) toggleFavorite(studioId);
                  setShowMoreMenu(false);
                }}
                style={{ alignItems: 'center', width: 80 }}
              >
                <View style={{
                  width: 52, height: 52, borderRadius: 26,
                  backgroundColor: isFavorited(studioId ?? '') ? 'rgba(251,53,14,0.1)' : '#F3F4F6',
                  justifyContent: 'center', alignItems: 'center',
                  marginBottom: 8,
                }}>
                  {isFavorited(studioId ?? '') ? (
                    <HeartFilled size={22} color="#FB350E" />
                  ) : (
                    <HeartOutline size={22} color="#FB350E" />
                  )}
                </View>
                <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 12, color: '#FB350E', textAlign: 'center' }}>
                  {isFavorited(studioId ?? '') ? 'Retirer' : 'Favori'}
                </Text>
              </TouchableOpacity>

              {/* Add to List */}
              <TouchableOpacity
                activeOpacity={0.6}
                onPress={() => {
                  pendingActionRef.current = 'list';
                  setShowMoreMenu(false);
                }}
                style={{ alignItems: 'center', width: 80 }}
              >
                <View style={{
                  width: 52, height: 52, borderRadius: 26,
                  backgroundColor: '#F3F4F6',
                  justifyContent: 'center', alignItems: 'center',
                  marginBottom: 8,
                }}>
                  <Plus size={20} color="#29235C" />
                </View>
                <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 12, color: '#29235C', textAlign: 'center' }}>
                  Liste
                </Text>
              </TouchableOpacity>

              {/* Share */}
              <TouchableOpacity
                activeOpacity={0.6}
                onPress={() => {
                  setShowMoreMenu(false);
                  setTimeout(() => handleShare(), 100);
                }}
                style={{ alignItems: 'center', width: 80 }}
              >
                <View style={{
                  width: 52, height: 52, borderRadius: 26,
                  backgroundColor: '#F3F4F6',
                  justifyContent: 'center', alignItems: 'center',
                  marginBottom: 8,
                }}>
                  <ShareIcon size={20} color="#29235C" />
                </View>
                <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 12, color: '#29235C', textAlign: 'center' }}>
                  Partager
                </Text>
              </TouchableOpacity>

            </View>
          </View>
        </View>
      </Modal>

      {/* ===== Facilities Modal ===== */}
      <FacilitiesModal
        visible={isFacilitiesModalVisible}
        onClose={() => setIsFacilitiesModalVisible(false)}
        groupedEquipment={groupedEquipment}
      />

      {/* ===== Reviews Modal ===== */}
      {studio.reviews && studio.reviews.length > 0 && (
        <ReviewsModal
          visible={isReviewsModalVisible}
          onClose={() => setIsReviewsModalVisible(false)}
          reviews={studio.reviews}
          avgRating={avgRating}
        />
      )}

      {/* ===== Booking Modal ===== */}
      <BookingModal
        visible={isBookingModalVisible}
        slot={selectedSlot}
        studio={studio as Studio}
        availableSlots={availableSlots}
        onClose={() => {
          setIsBookingModalVisible(false);
          setSelectedSlot(null);
        }}
        onSlotChange={(slot) => setSelectedSlot(slot)}
        onSuccess={handleBookingSuccess}
      />
      <SaveToListBottomSheet
        visible={saveToListVisible}
        onClose={() => setSaveToListVisible(false)}
        studioId={studioId ?? null}
      />
    </View>
  );
}
