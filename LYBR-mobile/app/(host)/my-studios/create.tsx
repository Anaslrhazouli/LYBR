import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert as RNAlert,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { readAsStringAsync } from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { apiClient } from '../../../src/services/api/client';
import { useAuthStore } from '../../../src/stores/authStore';
import { useUIStore } from '../../../src/stores/uiStore';
import { supabase } from '../../../src/services/supabase/client';
import { colors } from '../../../src/theme';
import { ArrowLeft, ArrowRight, Check, Plus, Xmark, ImageIcon, Camera } from '../../../src/components/icons';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const STUDIOS_BUCKET = process.env.EXPO_PUBLIC_SUPABASE_STUDIOS_BUCKET ?? 'studio-images';

const EQUIPMENT_CATEGORIES = [
  {
    id: 'recording',
    label: 'Enregistrement',
    items: ['Microphone à condensateur', 'Microphone dynamique', 'Interface audio', 'Préampli', 'Console de mixage', 'Enceintes de studio', 'Casque', 'Filtre anti-pop', 'Suspension antichoc', 'Panneaux acoustiques'],
  },
  {
    id: 'instruments',
    label: 'Instruments',
    items: ['Piano / Clavier', 'Guitare électrique', 'Guitare acoustique', 'Guitare basse', 'Batterie', 'Synthétiseur', 'Contrôleur MIDI', 'Violon', 'Trompette', 'Saxophone'],
  },
  {
    id: 'software',
    label: 'Logiciels & DAW',
    items: ['Pro Tools', 'Logic Pro', 'Ableton Live', 'FL Studio', 'Cubase', 'Studio One', 'Collection de plugins'],
  },
  {
    id: 'amenities',
    label: 'Commodités',
    items: ['Climatisation', 'WiFi', 'Salon', 'Kitchenette', 'Parking', 'Accès PMR', 'Accès 24h/7j', 'Sécurité'],
  },
];

interface EquipmentItem {
  name: string;
  category: string;
  quantity: number;
}

interface LocalImage {
  uri: string;
  uploaded?: boolean;
  remoteUrl?: string;
}

const STEP_LABELS = ['Infos', 'Adresse', 'Photos', 'Équipement'];

function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <View style={styles.stepIndicator}>
      <View style={styles.stepsTrack}>
        {STEP_LABELS.map((label, i) => (
          <React.Fragment key={i}>
            {/* Each step: circle + label in a column */}
            <View style={styles.stepColumn}>
              <View style={[
                styles.stepCircle,
                i < current && styles.stepCircleDone,
                i === current && styles.stepCircleActive,
              ]}>
                {i < current ? (
                  <Check size={12} color="#fff" />
                ) : (
                  <Text style={[styles.stepNumber, i === current && styles.stepNumberActive]}>{i + 1}</Text>
                )}
              </View>
              <Text style={[styles.stepLabel, i === current && styles.stepLabelActive]}>
                {label}
              </Text>
            </View>
            {/* Connector between steps */}
            {i < total - 1 && (
              <View style={styles.stepConnectorWrap}>
                <View style={[styles.stepConnector, i < current && styles.stepConnectorDone]} />
              </View>
            )}
          </React.Fragment>
        ))}
      </View>
    </View>
  );
}

export default function CreateStudioScreen() {
  const router = useRouter();
  const { studioId } = useLocalSearchParams<{ studioId?: string }>();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const hideTabBar = useUIStore((s) => s.hideTabBar);
  const showTabBar = useUIStore((s) => s.showTabBar);
  const isEdit = !!studioId;

  const [step, setStep] = useState(0);

  // Step 1: Basic info
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [priceHour, setPriceHour] = useState('');

  // Step 2: Address
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [country, setCountry] = useState('France');
  const [addressSuggestions, setAddressSuggestions] = useState<Array<{ placeId: string; description: string }>>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const addressTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const GOOGLE_PLACES_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY ?? '';

  const searchPlaces = (text: string) => {
    setStreet(text);
    if (addressTimeoutRef.current) clearTimeout(addressTimeoutRef.current);
    if (text.length < 3) { setAddressSuggestions([]); setShowSuggestions(false); return; }
    addressTimeoutRef.current = setTimeout(async () => {
      try {
        const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(text)}&types=address&components=country:fr&location=45.75,4.85&radius=20000&language=fr&key=${GOOGLE_PLACES_KEY}`;
        const res = await fetch(url);
        const data = await res.json();
        if (data.predictions) {
          setAddressSuggestions(data.predictions.map((p: any) => ({ placeId: p.place_id, description: p.description })));
          setShowSuggestions(true);
        }
      } catch { /* ignore */ }
    }, 300);
  };

  const selectPlace = async (placeId: string, description: string) => {
    setShowSuggestions(false);
    setStreet(description.split(',')[0] ?? description);
    try {
      const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=address_components&language=fr&key=${GOOGLE_PLACES_KEY}`;
      const res = await fetch(url);
      const data = await res.json();
      const components = data.result?.address_components ?? [];
      for (const c of components) {
        if (c.types.includes('locality')) setCity(c.long_name);
        if (c.types.includes('postal_code')) setZipCode(c.long_name);
        if (c.types.includes('country')) setCountry(c.long_name);
      }
    } catch { /* ignore */ }
  };

  // Step 3: Images
  const [images, setImages] = useState<LocalImage[]>([]);
  const [uploading, setUploading] = useState(false);

  // Step 4: Equipment
  const [selectedCategory, setSelectedCategory] = useState(0);
  const [equipments, setEquipments] = useState<EquipmentItem[]>([]);

  useFocusEffect(
    useCallback(() => {
      hideTabBar();
      return () => showTabBar();
    }, [hideTabBar, showTabBar])
  );

  // Load existing studio if editing
  const { data: existingStudio } = useQuery({
    queryKey: ['studio-edit', studioId],
    queryFn: async () => {
      const response = await apiClient.get(`/studios/${studioId}`);
      return response.data;
    },
    enabled: !!studioId,
    staleTime: 0,
  });

  // Populate form when studio data loads
  const [formPopulated, setFormPopulated] = useState(false);
  React.useEffect(() => {
    if (existingStudio && !formPopulated) {
      const s = existingStudio;
      setName(s.name ?? '');
      setDescription(s.description ?? '');
      setPriceHour(s.priceHour != null ? String(s.priceHour) : '');
      const addr = s.address ?? {};
      setStreet(addr.street ?? '');
      setCity(addr.city ?? '');
      setZipCode(addr.zipCode ?? '');
      setCountry(addr.country ?? 'France');
      setImages((s.images ?? []).map((url: string) => ({ uri: url, uploaded: true, remoteUrl: url })));
      setEquipments((s.equipments ?? []).map((e: any) => ({ name: e.name, category: e.category ?? '', quantity: e.quantity ?? 1 })));
      setFormPopulated(true);
    }
  }, [existingStudio, formPopulated]);

  const uploadImage = async (localUri: string): Promise<string> => {
    const optimized = await ImageManipulator.manipulateAsync(
      localUri,
      [{ resize: { width: 1200 } }],
      { compress: 0.82, format: ImageManipulator.SaveFormat.JPEG }
    );
    const base64 = await readAsStringAsync(optimized.uri, { encoding: 'base64' });
    const path = `public/${user?.id}/studio-${Date.now()}.jpg`;
    const { error } = await supabase.storage.from(STUDIOS_BUCKET).upload(path, decode(base64), {
      upsert: true,
      contentType: 'image/jpeg',
    });
    if (error) throw new Error(error.message);
    return supabase.storage.from(STUDIOS_BUCKET).getPublicUrl(path).data.publicUrl;
  };

  const handlePickImages = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      RNAlert.alert('Permission requise', 'Veuillez autoriser l\'accès à la galerie');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 1,
    });
    if (!result.canceled) {
      const remaining = 15 - images.length;
      const toAdd = result.assets.slice(0, remaining).map((a) => ({ uri: a.uri }));
      setImages((prev) => [...prev, ...toAdd]);
    }
  };

  const handleRemoveImage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const toggleEquipment = (name: string, category: string) => {
    const existing = equipments.find((e) => e.name === name);
    if (existing) {
      setEquipments((prev) => prev.filter((e) => e.name !== name));
    } else {
      if (equipments.length >= 50) {
        RNAlert.alert('Limite atteinte', 'Maximum 50 équipements');
        return;
      }
      setEquipments((prev) => [...prev, { name, category, quantity: 1 }]);
    }
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      setUploading(true);
      // Upload unuploaded images
      const uploadedUrls: string[] = [];
      for (const img of images) {
        if (img.remoteUrl) {
          uploadedUrls.push(img.remoteUrl);
        } else {
          try {
            const url = await uploadImage(img.uri);
            uploadedUrls.push(url);
          } catch {
            RNAlert.alert('Avertissement', `Impossible d'uploader une image, elle sera ignorée`);
          }
        }
      }
      setUploading(false);

      const payload = {
        name: name.trim(),
        description: description.trim() || undefined,
        priceHour: priceHour ? parseFloat(priceHour) : undefined,
        address: {
          street: street.trim() || undefined,
          city: city.trim() || undefined,
          zipCode: zipCode.trim() || undefined,
          country: country.trim() || undefined,
        },
        images: uploadedUrls,
        equipments: equipments.map((e) => ({ name: e.name, category: e.category || undefined, quantity: e.quantity })),
      };

      if (isEdit) {
        const response = await apiClient.put(`/studios/${studioId}`, payload);
        return response.data;
      } else {
        const response = await apiClient.post('/studios', payload);
        return response.data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['host-studios'] });
      if (studioId) queryClient.invalidateQueries({ queryKey: ['studio-detail', studioId] });
      RNAlert.alert(
        'Succès',
        isEdit ? 'Studio mis à jour avec succès' : 'Studio créé avec succès !',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    },
    onError: (error: any) => {
      setUploading(false);
      RNAlert.alert('Erreur', error.response?.data?.message ?? 'Impossible de sauvegarder le studio');
    },
  });

  const validateStep = (): boolean => {
    if (step === 0) {
      if (!name.trim() || name.trim().length < 2) {
        RNAlert.alert('Erreur', 'Le nom du studio doit contenir au moins 2 caractères');
        return false;
      }
      if (!priceHour || isNaN(parseFloat(priceHour)) || parseFloat(priceHour) <= 0) {
        RNAlert.alert('Erreur', 'Veuillez indiquer un prix par heure valide');
        return false;
      }
    }
    if (step === 1) {
      if (!street.trim()) {
        RNAlert.alert('Erreur', 'Veuillez indiquer l\'adresse du studio');
        return false;
      }
      if (!city.trim()) {
        RNAlert.alert('Erreur', 'Veuillez indiquer la ville');
        return false;
      }
    }
    // Step 2 (images) is optional
    if (step === 3) {
      if (equipments.length === 0) {
        RNAlert.alert('Erreur', 'Veuillez sélectionner au moins un équipement');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep()) return;
    if (step < 3) {
      setStep(step + 1);
    } else {
      saveMutation.mutate();
    }
  };

  const currentCategory = EQUIPMENT_CATEGORIES[selectedCategory];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => step > 0 ? setStep(step - 1) : router.back()} style={styles.backBtn}>
            <ArrowLeft size={22} color={colors.dark} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{isEdit ? 'Modifier le studio' : 'Créer un studio'}</Text>
          <View style={{ width: 36 }} />
        </View>

        {/* Step Indicator */}
        <StepIndicator current={step} total={4} />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* ---- STEP 0: Basic Info ---- */}
          {step === 0 && (
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Informations de base</Text>
              <Text style={styles.stepSubtitle}>Donnez un nom et une description à votre studio</Text>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Nom du studio *</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Ex: Studio Lumière"
                  placeholderTextColor={colors.muted}
                  style={styles.fieldInput}
                  maxLength={120}
                />
                <Text style={styles.fieldHint}>{name.length}/120 caractères</Text>
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Description</Text>
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Décrivez votre studio, son ambiance, ses particularités..."
                  placeholderTextColor={colors.muted}
                  style={[styles.fieldInput, styles.fieldInputMultiline]}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  maxLength={500}
                />
                <Text style={styles.fieldHint}>{description.length}/500 caractères</Text>
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Prix par heure (€)</Text>
                <TextInput
                  value={priceHour}
                  onChangeText={setPriceHour}
                  placeholder="Ex: 60.00"
                  placeholderTextColor={colors.muted}
                  style={styles.fieldInput}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>
          )}

          {/* ---- STEP 1: Address ---- */}
          {step === 1 && (
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Adresse</Text>
              <Text style={styles.stepSubtitle}>Commencez à taper pour rechercher l'adresse</Text>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Adresse</Text>
                <TextInput
                  value={street}
                  onChangeText={searchPlaces}
                  placeholder="Ex: 12 rue de la Paix, Lyon"
                  placeholderTextColor={colors.muted}
                  style={styles.fieldInput}
                  onFocus={() => { if (addressSuggestions.length > 0) setShowSuggestions(true); }}
                />
                {showSuggestions && addressSuggestions.length > 0 && (
                  <View style={{ backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: colors.border, marginTop: 4, maxHeight: 200, overflow: 'hidden' }}>
                    <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled">
                      {addressSuggestions.map((s) => (
                        <TouchableOpacity
                          key={s.placeId}
                          onPress={() => selectPlace(s.placeId, s.description)}
                          style={{ paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' }}
                        >
                          <Text style={{ fontFamily: 'Satoshi-Regular', fontSize: 14, color: colors.dark }} numberOfLines={2}>{s.description}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Ville</Text>
                <TextInput value={city} onChangeText={setCity} placeholder="Rempli automatiquement" placeholderTextColor={colors.muted} style={[styles.fieldInput, city ? { backgroundColor: `${colors.success}08` } : undefined]} editable={!city} />
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Code postal</Text>
                <TextInput value={zipCode} onChangeText={setZipCode} placeholder="Rempli automatiquement" placeholderTextColor={colors.muted} style={[styles.fieldInput, zipCode ? { backgroundColor: `${colors.success}08` } : undefined]} keyboardType="numeric" editable={!zipCode} />
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Pays</Text>
                <TextInput value={country} onChangeText={setCountry} placeholder="France" placeholderTextColor={colors.muted} style={[styles.fieldInput, { backgroundColor: `${colors.success}08` }]} editable={false} />
              </View>
            </View>
          )}

          {/* ---- STEP 2: Images ---- */}
          {step === 2 && (
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Photos du studio</Text>
              <Text style={styles.stepSubtitle}>Ajoutez jusqu'à 15 photos (la 1ère sera la photo principale)</Text>

              {images.length > 0 && (
                <>
                  <Text style={styles.galleryCount}>{images.length} photo{images.length > 1 ? 's' : ''}</Text>
                  <View style={styles.imageGrid}>
                    {images.map((img, i) => {
                      const isCover = i === 0;
                      const thumbW = isCover ? THUMB_SIZE * 2 + 8 : THUMB_SIZE;
                      const thumbH = isCover ? THUMB_SIZE * 1.3 : THUMB_SIZE;
                      return (
                        <View key={i} style={[styles.imageThumb, { width: thumbW, height: thumbH }]}>
                          <Image source={{ uri: img.uri }} style={styles.imageThumbImg} resizeMode="cover" />
                          {/* Bottom gradient */}
                          <View style={styles.imageGradient} />
                          {/* Image number */}
                          <Text style={styles.imageNumber}>{i + 1}</Text>
                          {/* Cover badge */}
                          {isCover && (
                            <View style={styles.coverBadge}>
                              <Text style={styles.coverBadgeText}>Principale</Text>
                            </View>
                          )}
                          {/* Delete button */}
                          <TouchableOpacity onPress={() => handleRemoveImage(i)} style={styles.removeImageBtn}>
                            <Xmark size={12} color={colors.error} />
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                    {/* Add tile (inline) */}
                    {images.length < 15 && (
                      <TouchableOpacity onPress={handlePickImages} activeOpacity={0.8} style={[styles.addImageTile, { width: THUMB_SIZE, height: THUMB_SIZE }]}>
                        <View style={styles.addTileIconCircle}>
                          <Plus size={18} color={colors.accent} />
                        </View>
                        <Text style={styles.addTileText}>Ajouter</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </>
              )}

              {images.length === 0 && (
                <TouchableOpacity onPress={handlePickImages} activeOpacity={0.8} style={styles.emptyGalleryTile}>
                  <View style={styles.addTileIconCircle}>
                    <Camera size={24} color={colors.accent} />
                  </View>
                  <Text style={styles.emptyImagesText}>Ajoutez votre première photo</Text>
                  <Text style={styles.emptyImagesHint}>Les photos augmentent vos chances d'être réservé</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* ---- STEP 3: Equipment ---- */}
          {step === 3 && (
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Équipements & Commodités</Text>
              <Text style={styles.stepSubtitle}>Sélectionnez ce qui est disponible dans votre studio</Text>

              {equipments.length > 0 && (
                <View style={styles.selectedEquipments}>
                  <Text style={styles.selectedEquipmentsLabel}>{equipments.length} sélectionné{equipments.length !== 1 ? 's' : ''}</Text>
                  <View style={styles.selectedEquipmentsList}>
                    {equipments.map((eq) => (
                      <TouchableOpacity key={eq.name} onPress={() => toggleEquipment(eq.name, eq.category)} style={styles.selectedEquipmentChip}>
                        <Text style={styles.selectedEquipmentChipText}>{eq.name}</Text>
                        <Xmark size={10} color={colors.primary} style={styles.selectedEquipmentChipIcon} />
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {/* Category tabs */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryTabs}>
                {EQUIPMENT_CATEGORIES.map((cat, i) => (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => setSelectedCategory(i)}
                    style={[styles.categoryTab, selectedCategory === i && styles.categoryTabActive]}
                  >
                    <Text style={[styles.categoryTabText, selectedCategory === i && styles.categoryTabTextActive]}>
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Items */}
              <View style={styles.equipmentItems}>
                {currentCategory.items.map((item, index) => {
                  const isSelected = equipments.some((e) => e.name === item);
                  return (
                    <TouchableOpacity
                      key={item}
                      onPress={() => toggleEquipment(item, currentCategory.label)}
                      activeOpacity={0.8}
                      style={[
                        styles.equipmentItem,
                        index > 0 && styles.equipmentItemMargin,
                        isSelected && styles.equipmentItemSelected,
                      ]}
                    >
                      <Text style={[styles.equipmentItemText, isSelected && styles.equipmentItemTextSelected]}>
                        {item}
                      </Text>
                      {isSelected && <Check size={14} color={colors.accent} />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}
        </ScrollView>

        {/* Footer Navigation */}
        <View style={styles.footer}>
          {step > 0 && (
            <TouchableOpacity onPress={() => setStep(step - 1)} style={styles.prevBtn}>
              <ArrowLeft size={18} color={colors.dark} />
              <Text style={styles.prevBtnText}>Précédent</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={handleNext}
            disabled={saveMutation.isPending || uploading}
            activeOpacity={0.85}
            style={[styles.nextBtn, step === 0 ? { marginLeft: 'auto' } : { marginLeft: 12 }]}
          >
            {saveMutation.isPending || uploading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Text style={styles.nextBtnText}>{step === 3 ? (isEdit ? 'Mettre à jour' : 'Créer le studio') : 'Suivant'}</Text>
                {step < 3 && <ArrowRight size={18} color="#fff" style={styles.nextBtnIcon} />}
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const THUMB_SIZE = (SCREEN_WIDTH - 40 - 24) / 3;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  backBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { flex: 1, fontFamily: 'Satoshi-Bold', fontSize: 17, color: colors.dark, textAlign: 'center' },
  // Step indicator
  stepIndicator: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  stepsTrack: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stepColumn: {
    alignItems: 'center',
  },
  stepConnectorWrap: {
    flex: 1,
    height: 28,
    justifyContent: 'center',
  },
  stepConnector: {
    height: 2,
    backgroundColor: colors.border,
    marginHorizontal: 4,
  },
  stepConnectorDone: { backgroundColor: colors.primary },
  stepCircle: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.light,
    borderWidth: 1.5,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepCircleActive: { borderColor: colors.primary, backgroundColor: `${colors.primary}15` },
  stepCircleDone: { backgroundColor: colors.primary, borderColor: colors.primary },
  stepNumber: { fontFamily: 'Satoshi-Bold', fontSize: 12, color: colors.muted },
  stepNumberActive: { color: colors.primary },
  stepLabel: { fontFamily: 'Satoshi-Regular', fontSize: 10, color: colors.muted, textAlign: 'center', marginTop: 6 },
  stepLabelActive: { fontFamily: 'Satoshi-Bold', color: colors.primary },
  // Scroll
  scrollContent: { paddingBottom: 20 },
  stepContent: { padding: 20 },
  stepTitle: { fontFamily: 'Poppins-SemiBold', fontSize: 20, color: colors.dark, marginBottom: 6 },
  stepSubtitle: { fontFamily: 'Satoshi-Regular', fontSize: 14, color: colors.muted, marginBottom: 24, lineHeight: 20 },
  // Fields
  field: { marginBottom: 16 },
  fieldLabel: { fontFamily: 'Satoshi-Bold', fontSize: 13, color: colors.dark, marginBottom: 6 },
  fieldInput: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'Satoshi-Regular',
    fontSize: 15,
    color: colors.dark,
  },
  fieldInputMultiline: { minHeight: 100, paddingTop: 12 },
  fieldHint: { fontFamily: 'Satoshi-Regular', fontSize: 11, color: colors.muted, marginTop: 4, textAlign: 'right' },
  // Images - Gallery
  galleryCount: { fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.muted, marginBottom: 12 },
  imageGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  imageThumb: { borderRadius: 12, overflow: 'hidden', position: 'relative', marginRight: 8, marginBottom: 8 },
  imageThumbImg: { width: '100%', height: '100%' },
  imageGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '40%',
    backgroundColor: 'transparent',
    // Simulated gradient via semi-transparent overlay
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
  imageNumber: {
    position: 'absolute',
    bottom: 6,
    left: 8,
    fontFamily: 'Satoshi-Bold',
    fontSize: 11,
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  coverBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  coverBadgeText: { fontFamily: 'Satoshi-Bold', fontSize: 10, color: colors.dark },
  removeImageBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  addImageTile: {
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: `${colors.muted}06`,
  },
  addTileIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${colors.accent}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  addTileText: { fontFamily: 'Satoshi-Medium', fontSize: 11, color: colors.muted },
  emptyGalleryTile: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    borderRadius: 16,
    paddingVertical: 40,
    alignItems: 'center',
    backgroundColor: `${colors.muted}06`,
  },
  emptyImagesText: { fontFamily: 'Satoshi-Bold', fontSize: 15, color: colors.muted, marginTop: 10 },
  emptyImagesHint: { fontFamily: 'Satoshi-Regular', fontSize: 13, color: colors.subtle, textAlign: 'center', marginTop: 6 },
  // Equipment
  selectedEquipments: {
    backgroundColor: `${colors.primary}08`,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: `${colors.primary}20`,
  },
  selectedEquipmentsLabel: { fontFamily: 'Satoshi-Bold', fontSize: 12, color: colors.primary, marginBottom: 8 },
  selectedEquipmentsList: { flexDirection: 'row', flexWrap: 'wrap' },
  selectedEquipmentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: `${colors.primary}30`,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    marginRight: 6,
    marginBottom: 6,
  },
  selectedEquipmentChipText: { fontFamily: 'Satoshi-Medium', fontSize: 12, color: colors.primary },
  selectedEquipmentChipIcon: { marginLeft: 4 },
  categoryTabs: { marginBottom: 16 },
  categoryTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.light,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryTabActive: { backgroundColor: '#29235C', borderColor: '#29235C' },
  categoryTabText: { fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.muted },
  categoryTabTextActive: { color: '#fff' },
  equipmentItems: {},
  equipmentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  equipmentItemMargin: { marginTop: 8 },
  equipmentItemSelected: { borderColor: colors.accent, backgroundColor: `${colors.accent}08` },
  equipmentItemText: { fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.dark },
  equipmentItemTextSelected: { color: colors.accent },
  // Footer
  footer: {
    flexDirection: 'row',
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  prevBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.light,
    borderWidth: 1,
    borderColor: colors.border,
  },
  prevBtnText: { fontFamily: 'Satoshi-Bold', fontSize: 15, color: colors.dark, marginLeft: 6 },
  nextBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.primary,
  },
  nextBtnText: { fontFamily: 'Satoshi-Bold', fontSize: 16, color: '#fff' },
  nextBtnIcon: { marginLeft: 8 },
});
