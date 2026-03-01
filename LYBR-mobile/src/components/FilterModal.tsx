import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Animated,
  Modal,
  PanResponder,
  Dimensions,
  LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import {
  Euro,
  Check,
  Star,
  LocationDot,
  Microphone,
  ChevronDown,
  ChevronUp,
} from '../components/icons';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ── French translations ──

const CATEGORY_FR: Record<string, string> = {
  Recording: 'Enregistrement',
  Instruments: 'Instruments',
  'Software & DAW': 'Logiciels & DAW',
  Amenities: 'Commodités',
  Other: 'Autre',
};

const EQUIPMENT_FR: Record<string, string> = {
  // Recording
  'Microphone (Condenser)': 'Micro (Condensateur)',
  'Microphone (Dynamic)': 'Micro (Dynamique)',
  'Audio Interface': 'Interface Audio',
  Preamp: 'Préampli',
  'Mixing Console': 'Console de Mixage',
  'Studio Monitors': 'Moniteurs Studio',
  Headphones: 'Casque Audio',
  'Pop Filter': 'Filtre Anti-Pop',
  'Shock Mount': 'Suspension Anti-Choc',
  'Acoustic Panels': 'Panneaux Acoustiques',
  // Instruments
  'Piano/Keyboard': 'Piano / Clavier',
  'Electric Guitar': 'Guitare Électrique',
  'Acoustic Guitar': 'Guitare Acoustique',
  'Bass Guitar': 'Guitare Basse',
  'Drum Kit': 'Batterie',
  Synthesizer: 'Synthétiseur',
  'MIDI Controller': 'Contrôleur MIDI',
  Violin: 'Violon',
  Trumpet: 'Trompette',
  Saxophone: 'Saxophone',
  // Software & DAW
  'Pro Tools': 'Pro Tools',
  'Logic Pro': 'Logic Pro',
  'Ableton Live': 'Ableton Live',
  'FL Studio': 'FL Studio',
  Cubase: 'Cubase',
  'Studio One': 'Studio One',
  'Plugin Collection': 'Collection de Plugins',
  // Amenities
  'Air Conditioning': 'Climatisation',
  WiFi: 'WiFi',
  'Lounge Area': 'Espace Détente',
  Kitchenette: 'Kitchenette',
  Parking: 'Parking',
  'Wheelchair Access': 'Accès PMR',
  '24/7 Access': 'Accès 24h/24',
  Security: 'Sécurité',
};

function translateCategory(cat: string): string {
  return CATEGORY_FR[cat] ?? cat;
}

function translateEquipment(name: string): string {
  return EQUIPMENT_FR[name] ?? name;
}

// Rating options for filter
const RATING_OPTIONS = [
  { label: '4.8+', value: 4.8 },
  { label: '4.5+', value: 4.5 },
  { label: '4.0+', value: 4.0 },
  { label: '3.5+', value: 3.5 },
  { label: '3.0+', value: 3.0 },
];

export interface FilterState {
  city: string | null;
  minPrice: number;
  maxPrice: number;
  equipments: string[];
  minRating: number | null;
}

export interface FilterOptions {
  cities: string[];
  priceRange: { min: number; max: number };
  equipmentOptions: { category: string; items: string[] }[];
}

// Dual-thumb Price Range Slider — local display state, commits only on release
const THUMB_SIZE = 28;
const MIN_GAP = 5; // minimum gap between thumbs in value units

function PriceRangeSlider({
  min,
  max,
  valueMin,
  valueMax,
  onChange,
}: {
  min: number;
  max: number;
  valueMin: number;
  valueMax: number;
  onChange: (lo: number, hi: number) => void;
}) {
  const trackWidthRef = useRef(SCREEN_WIDTH - 80);
  const [trackWidth, setTrackWidth] = useState(SCREEN_WIDTH - 80);
  const [displayMin, setDisplayMin] = useState(valueMin);
  const [displayMax, setDisplayMax] = useState(valueMax);

  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
  const valueToX = useCallback(
    (v: number) => ((v - min) / (max - min || 1)) * trackWidthRef.current,
    [min, max],
  );
  const xToValue = useCallback(
    (x: number) => Math.round(min + (x / (trackWidthRef.current || 1)) * (max - min)),
    [min, max],
  );

  // Min thumb
  const panMin = useRef(new Animated.Value(valueToX(valueMin))).current;
  const lastOffsetMin = useRef(valueToX(valueMin));
  // Max thumb
  const panMax = useRef(new Animated.Value(valueToX(valueMax))).current;
  const lastOffsetMax = useRef(valueToX(valueMax));

  useEffect(() => {
    const xLo = valueToX(valueMin);
    const xHi = valueToX(valueMax);
    panMin.setValue(xLo);
    lastOffsetMin.current = xLo;
    panMax.setValue(xHi);
    lastOffsetMax.current = xHi;
    setDisplayMin(valueMin);
    setDisplayMax(valueMax);
  }, [valueMin, valueMax, min, max]);

  const onTrackLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const w = e.nativeEvent.layout.width;
      trackWidthRef.current = w;
      setTrackWidth(w);
      const xLo = ((valueMin - min) / (max - min || 1)) * w;
      const xHi = ((valueMax - min) / (max - min || 1)) * w;
      panMin.setValue(xLo);
      lastOffsetMin.current = xLo;
      panMax.setValue(xHi);
      lastOffsetMax.current = xHi;
    },
    [valueMin, valueMax, min, max],
  );

  const gapPx = useCallback(
    () => (MIN_GAP / (max - min || 1)) * trackWidthRef.current,
    [min, max],
  );

  // Min thumb responder
  const panResponderMin = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {},
        onPanResponderMove: (_, gs) => {
          const tw = trackWidthRef.current;
          const maxX = lastOffsetMax.current - gapPx();
          const newX = clamp(lastOffsetMin.current + gs.dx, 0, maxX);
          panMin.setValue(newX);
          setDisplayMin(xToValue(newX));
        },
        onPanResponderRelease: (_, gs) => {
          const tw = trackWidthRef.current;
          const maxX = lastOffsetMax.current - gapPx();
          const newX = clamp(lastOffsetMin.current + gs.dx, 0, maxX);
          lastOffsetMin.current = newX;
          const finalMin = xToValue(newX);
          setDisplayMin(finalMin);
          onChange(finalMin, displayMax);
        },
      }),
    [min, max, onChange, xToValue, displayMax, gapPx],
  );

  // Max thumb responder
  const panResponderMax = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {},
        onPanResponderMove: (_, gs) => {
          const tw = trackWidthRef.current;
          const minX = lastOffsetMin.current + gapPx();
          const newX = clamp(lastOffsetMax.current + gs.dx, minX, tw);
          panMax.setValue(newX);
          setDisplayMax(xToValue(newX));
        },
        onPanResponderRelease: (_, gs) => {
          const tw = trackWidthRef.current;
          const minX = lastOffsetMin.current + gapPx();
          const newX = clamp(lastOffsetMax.current + gs.dx, minX, tw);
          lastOffsetMax.current = newX;
          const finalMax = xToValue(newX);
          setDisplayMax(finalMax);
          onChange(displayMin, finalMax);
        },
      }),
    [min, max, onChange, xToValue, displayMin, gapPx],
  );

  return (
    <View style={{ marginTop: 8 }}>
      {/* Labels */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 14, color: colors.accent }}>
          {displayMin} €/h
        </Text>
        <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.muted }}>—</Text>
        <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 14, color: colors.accent }}>
          {displayMax} €/h
        </Text>
      </View>

      {/* Track */}
      <View onLayout={onTrackLayout} style={{ height: 44, justifyContent: 'center' }}>
        {/* Background track */}
        <View style={{ height: 6, backgroundColor: colors.border, borderRadius: 3 }} />
        {/* Active fill between thumbs */}
        <Animated.View
          style={{
            position: 'absolute',
            height: 6,
            backgroundColor: colors.accent,
            borderRadius: 3,
            left: panMin,
            width: Animated.subtract(panMax, panMin),
          }}
        />
        {/* Min thumb */}
        <Animated.View
          {...panResponderMin.panHandlers}
          style={{
            position: 'absolute',
            width: THUMB_SIZE,
            height: THUMB_SIZE,
            borderRadius: THUMB_SIZE / 2,
            backgroundColor: colors.surface,
            borderWidth: 3,
            borderColor: colors.accent,
            left: Animated.subtract(panMin, THUMB_SIZE / 2),
            top: (44 - THUMB_SIZE) / 2,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.15,
            shadowRadius: 4,
            elevation: 4,
            zIndex: 2,
          }}
        />
        {/* Max thumb */}
        <Animated.View
          {...panResponderMax.panHandlers}
          style={{
            position: 'absolute',
            width: THUMB_SIZE,
            height: THUMB_SIZE,
            borderRadius: THUMB_SIZE / 2,
            backgroundColor: colors.surface,
            borderWidth: 3,
            borderColor: colors.accent,
            left: Animated.subtract(panMax, THUMB_SIZE / 2),
            top: (44 - THUMB_SIZE) / 2,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.15,
            shadowRadius: 4,
            elevation: 4,
            zIndex: 2,
          }}
        />
      </View>

      {/* Range labels */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 12, color: colors.muted }}>
          {min} €
        </Text>
        <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 12, color: colors.muted }}>
          {max} €
        </Text>
      </View>
    </View>
  );
}

// Equipment chip with French translation
function EquipmentChip({
  name,
  isSelected,
  onToggle,
}: {
  name: string;
  isSelected: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable
      onPress={onToggle}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 12,
        backgroundColor: isSelected ? `${colors.primary}15` : colors.background,
        borderWidth: 1,
        borderColor: isSelected ? colors.primary : colors.border,
      }}
    >
      {isSelected && <Check size={12} color={colors.primary} />}
      <Text
        style={{
          fontFamily: 'Satoshi-Medium',
          fontSize: 13,
          color: isSelected ? colors.primary : colors.dark,
          marginLeft: isSelected ? 6 : 0,
        }}
      >
        {translateEquipment(name)}
      </Text>
    </Pressable>
  );
}

export default function FilterModal({
  visible,
  onClose,
  onApply,
  cities,
  equipmentCategories,
  priceRange,
  currentFilters,
}: {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: FilterState) => void;
  cities: string[];
  equipmentCategories: { category: string; items: string[] }[];
  priceRange: { min: number; max: number };
  currentFilters: FilterState;
}) {
  const insets = useSafeAreaInsets();
  const [tempCity, setTempCity] = useState<string | null>(currentFilters.city);
  const [tempMinPrice, setTempMinPrice] = useState(currentFilters.minPrice);
  const [tempMaxPrice, setTempMaxPrice] = useState(currentFilters.maxPrice);
  const [tempEquipments, setTempEquipments] = useState<string[]>(currentFilters.equipments);
  const [tempMinRating, setTempMinRating] = useState<number | null>(currentFilters.minRating);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (visible) {
      setTempCity(currentFilters.city);
      setTempMinPrice(currentFilters.minPrice);
      setTempMaxPrice(currentFilters.maxPrice);
      setTempEquipments(currentFilters.equipments);
      setTempMinRating(currentFilters.minRating);
      // Auto-expand categories that have selected items
      const expanded: Record<string, boolean> = {};
      equipmentCategories.forEach((cat) => {
        if (cat.items.some((item) => currentFilters.equipments.includes(item))) {
          expanded[cat.category] = true;
        }
      });
      setExpandedCategories(expanded);
    }
  }, [visible]);

  const toggleEquipment = (eq: string) => {
    setTempEquipments((prev) =>
      prev.includes(eq) ? prev.filter((e) => e !== eq) : [...prev, eq],
    );
  };

  const toggleCategory = (cat: string) => {
    setExpandedCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const activeCount = [
    tempCity !== null,
    tempMinPrice > priceRange.min || tempMaxPrice < priceRange.max,
    tempEquipments.length > 0,
    tempMinRating !== null,
  ].filter(Boolean).length;

  const handleReset = () => {
    setTempCity(null);
    setTempMinPrice(priceRange.min);
    setTempMaxPrice(priceRange.max);
    setTempEquipments([]);
    setTempMinRating(null);
  };

  const handleApply = () => {
    onApply({
      city: tempCity,
      minPrice: tempMinPrice,
      maxPrice: tempMaxPrice,
      equipments: tempEquipments,
      minRating: tempMinRating,
    });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            maxHeight: '88%',
            paddingBottom: Math.max(insets.bottom, 16),
          }}
        >
          {/* Handle bar */}
          <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 4 }}>
            <View
              style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border }}
            />
          </View>

          {/* Header */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 20,
              paddingVertical: 8,
            }}
          >
            <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 20, color: colors.dark }}>
              Filtres
            </Text>
            {activeCount > 0 && (
              <Pressable onPress={handleReset}>
                <Text
                  style={{ fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.accent }}
                >
                  Réinitialiser
                </Text>
              </Pressable>
            )}
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20 }}
          >
            {/* ── Price Section ── */}
            <View style={{ marginBottom: 20 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <Euro size={16} color={colors.dark} />
                <Text
                  style={{
                    fontFamily: 'Satoshi-Bold',
                    fontSize: 16,
                    color: colors.dark,
                    marginLeft: 10,
                  }}
                >
                  Fourchette de prix
                </Text>
              </View>
              <PriceRangeSlider
                min={priceRange.min}
                max={priceRange.max}
                valueMin={tempMinPrice}
                valueMax={tempMaxPrice}
                onChange={(lo, hi) => { setTempMinPrice(lo); setTempMaxPrice(hi); }}
              />
            </View>

            {/* ── City Section ── */}
            {cities.length > 0 && (
              <View style={{ marginBottom: 20 }}>
                <View
                  style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}
                >
                  <LocationDot size={16} color={colors.dark} />
                  <Text
                    style={{
                      fontFamily: 'Satoshi-Bold',
                      fontSize: 16,
                      color: colors.dark,
                      marginLeft: 10,
                    }}
                  >
                    Ville
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <Pressable
                    onPress={() => setTempCity(null)}
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 10,
                      borderRadius: 12,
                      backgroundColor: tempCity === null ? colors.primary : colors.background,
                      borderWidth: 1,
                      borderColor: tempCity === null ? colors.primary : colors.border,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: 'Satoshi-Medium',
                        fontSize: 14,
                        color: tempCity === null ? '#fff' : colors.dark,
                      }}
                    >
                      Toutes
                    </Text>
                  </Pressable>
                  {cities.map((c) => (
                    <Pressable
                      key={c}
                      onPress={() => setTempCity(tempCity === c ? null : c)}
                      style={{
                        paddingHorizontal: 16,
                        paddingVertical: 10,
                        borderRadius: 12,
                        backgroundColor: tempCity === c ? colors.primary : colors.background,
                        borderWidth: 1,
                        borderColor: tempCity === c ? colors.primary : colors.border,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: 'Satoshi-Medium',
                          fontSize: 14,
                          color: tempCity === c ? '#fff' : colors.dark,
                        }}
                      >
                        {c}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}

            {/* ── Equipment Section ── */}
            {equipmentCategories.length > 0 && (
              <View style={{ marginBottom: 20 }}>
                {/* Section header */}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 12,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Microphone size={16} color={colors.dark} />
                    <Text
                      style={{
                        fontFamily: 'Satoshi-Bold',
                        fontSize: 16,
                        color: colors.dark,
                        marginLeft: 10,
                      }}
                    >
                      Équipements
                    </Text>
                  </View>
                  {tempEquipments.length > 0 && (
                    <View
                      style={{
                        backgroundColor: `${colors.primary}15`,
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                        borderRadius: 8,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: 'Satoshi-Bold',
                          fontSize: 12,
                          color: colors.primary,
                        }}
                      >
                        {tempEquipments.length} sélectionné
                        {tempEquipments.length > 1 ? 's' : ''}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Category accordions */}
                {equipmentCategories.map((cat, catIdx) => {
                  const isExpanded = !!expandedCategories[cat.category];
                  const selectedInCat = cat.items.filter((i) => tempEquipments.includes(i)).length;
                  return (
                    <View key={cat.category}>
                      {/* Category header */}
                      <Pressable
                        onPress={() => toggleCategory(cat.category)}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          paddingVertical: 12,
                        }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <Text
                            style={{
                              fontFamily: 'Satoshi-Bold',
                              fontSize: 14,
                              color: colors.dark,
                            }}
                          >
                            {translateCategory(cat.category)}
                          </Text>
                          {selectedInCat > 0 && (
                            <View
                              style={{
                                width: 20,
                                height: 20,
                                borderRadius: 10,
                                backgroundColor: colors.primary,
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <Text
                                style={{
                                  fontFamily: 'Satoshi-Bold',
                                  fontSize: 11,
                                  color: '#fff',
                                }}
                              >
                                {selectedInCat}
                              </Text>
                            </View>
                          )}
                        </View>
                        {isExpanded ? (
                          <ChevronUp size={14} color={colors.muted} />
                        ) : (
                          <ChevronDown size={14} color={colors.muted} />
                        )}
                      </Pressable>

                      {/* Items */}
                      {isExpanded && (
                        <View
                          style={{
                            flexDirection: 'row',
                            flexWrap: 'wrap',
                            gap: 8,
                            paddingBottom: 12,
                          }}
                        >
                          {cat.items.map((item) => (
                            <EquipmentChip
                              key={item}
                              name={item}
                              isSelected={tempEquipments.includes(item)}
                              onToggle={() => toggleEquipment(item)}
                            />
                          ))}
                        </View>
                      )}

                      {/* Separator */}
                      {catIdx < equipmentCategories.length - 1 && (
                        <View
                          style={{
                            height: 1,
                            backgroundColor: colors.border,
                            marginBottom: 2,
                          }}
                        />
                      )}
                    </View>
                  );
                })}
              </View>
            )}

            {/* ── Rating Section ── */}
            <View style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                <Star size={16} color={colors.dark} />
                <Text
                  style={{
                    fontFamily: 'Satoshi-Bold',
                    fontSize: 16,
                    color: colors.dark,
                    marginLeft: 10,
                  }}
                >
                  Note minimum
                </Text>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 6 }}>
                {RATING_OPTIONS.map((opt) => {
                  const isSelected = tempMinRating === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => setTempMinRating(isSelected ? null : opt.value)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 10,
                        backgroundColor: isSelected ? `${colors.warning}20` : colors.background,
                        borderWidth: 1,
                        borderColor: isSelected ? colors.warning : colors.border,
                      }}
                    >
                      <Star size={12} color={isSelected ? colors.warning : colors.muted} />
                      <Text
                        style={{
                          fontFamily: 'Satoshi-Bold',
                          fontSize: 13,
                          color: isSelected ? colors.dark : colors.muted,
                          marginLeft: 4,
                        }}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          </ScrollView>

          {/* Apply Button */}
          <View style={{ paddingHorizontal: 20, paddingTop: 12 }}>
            <Pressable
              onPress={handleApply}
              style={{
                backgroundColor: colors.primary,
                paddingVertical: 16,
                borderRadius: 16,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 16, color: '#fff' }}>
                Appliquer les filtres
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
