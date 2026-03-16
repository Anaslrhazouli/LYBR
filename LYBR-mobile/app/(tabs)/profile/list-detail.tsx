import { useState, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  Image,
  RefreshControl,
  StyleSheet,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient } from '../../../src/services/queryClient';
import { getListStudios, updateList, deleteList } from '../../../src/services/api/lists';
import { useFavorites } from '../../../src/hooks/useFavorites';
import FavoriteButton from '../../../src/components/FavoriteButton';
import SaveToListBottomSheet from '../../../src/components/SaveToListBottomSheet';
import { colors } from '../../../src/theme';
import { useUIStore } from '../../../src/stores/uiStore';
import {
  ArrowLeft,
  HeartOutline,
  Star,
  LocationDot,
  Trash,
  Pen,
  Xmark,
  Check,
} from '../../../src/components/icons';
import { Skeleton } from '../../../src/components/ui/Skeleton';
import { LIST_ICON_OPTIONS, LIST_ICON_MAP } from '../../../src/components/listIcons';

function getStudioCity(studio: any): string {
  if (studio.address?.city) return studio.address.city;
  return 'Lieu non défini';
}

export default function ListDetailScreen() {
  const { listId, listName: initialListName, listIcon: initialListIcon, isDefault: isDefaultParam } = useLocalSearchParams<{
    listId: string;
    listName: string;
    listIcon?: string;
    isDefault?: string;
  }>();
  const router = useRouter();
  const showToast = useUIStore((s) => s.showToast);
  const [refreshing, setRefreshing] = useState(false);
  const [saveToListStudioId, setSaveToListStudioId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(initialListName || '');
  const [editIcon, setEditIcon] = useState(initialListIcon || 'Heart');

  const isDefault = isDefaultParam === 'true';

  const { data: listData, isLoading, refetch } = useQuery({
    queryKey: ['list-studios', listId],
    queryFn: () => getListStudios(listId!),
    enabled: !!listId,
  });

  const studios = listData?.studios ?? [];
  const studioIds = useMemo(() => studios.map((s: any) => s.id), [studios]);
  const { isFavorited, toggleFavorite } = useFavorites(studioIds);

  const updateMutation = useMutation({
    mutationFn: () => updateList(listId!, { name: editName, icon: editIcon }),
    onSuccess: () => {
      setIsEditing(false);
      showToast({ type: 'success', title: 'Liste mise à jour', duration: 2000 });
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      queryClient.invalidateQueries({ queryKey: ['list-studios'] });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      queryClient.invalidateQueries({ queryKey: ['studio-list-status'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteList(listId!),
    onSuccess: () => {
      showToast({ type: 'success', title: 'Liste supprimée', duration: 2000 });
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      queryClient.invalidateQueries({ queryKey: ['studio-list-status'] });
      router.back();
    },
  });

  const handleDelete = () => {
    if (studios.length > 0) {
      Alert.alert(
        'Impossible de supprimer',
        'Cette liste contient des studios. Retire-les avant de la supprimer.',
        [{ text: 'OK' }]
      );
      return;
    }
    Alert.alert(
      'Supprimer cette liste ?',
      'Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: () => deleteMutation.mutate() },
      ]
    );
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const displayName = isEditing ? editName : (initialListName || 'Liste');

  const renderStudio = ({ item: studio }: { item: any }) => {
    const imageUrl = studio.images?.[0] ?? null;
    const city = getStudioCity(studio);
    const rating = studio.rating ?? 0;
    const price = studio.priceHour ?? 0;

    return (
      <Pressable
        onPress={() => router.push(`/(tabs)/discover/${studio.id}`)}
        style={styles.studioCard}
      >
        {/* Image */}
        <View style={styles.studioImage}>
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          ) : (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.light }}>
              <Text style={{ fontSize: 36 }}>🎵</Text>
            </View>
          )}
          <View style={{ position: 'absolute', top: 8, right: 8 }}>
            <FavoriteButton
              isFavorited={isFavorited(studio.id)}
              onToggle={() => toggleFavorite(studio.id)}
              onLongPress={() => setSaveToListStudioId(studio.id)}
              size={28}
            />
          </View>
        </View>

        {/* Content */}
        <View style={styles.studioContent}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={styles.studioName} numberOfLines={2}>{studio.name}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <LocationDot size={12} color={colors.muted} />
                <Text style={styles.studioCity} numberOfLines={1}>{city}</Text>
              </View>
            </View>
            {rating > 0 && (
              <View style={styles.ratingBadge}>
                <Star size={11} color={colors.warning} />
                <Text style={styles.ratingText}>{rating.toFixed(1)}</Text>
              </View>
            )}
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
            <Text style={styles.price}>{price}€</Text>
            <Text style={styles.perHour}>/h</Text>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <ArrowLeft size={20} color={colors.dark} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>{displayName}</Text>
        {!isDefault ? (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Pressable
              onPress={() => {
                if (isEditing) {
                  setIsEditing(false);
                  setEditName(initialListName || '');
                  setEditIcon(initialListIcon || 'Heart');
                } else {
                  setIsEditing(true);
                }
              }}
              hitSlop={10}
              style={styles.headerAction}
            >
              {isEditing ? (
                <Xmark size={16} color={colors.muted} />
              ) : (
                <Pen size={16} color={colors.dark} />
              )}
            </Pressable>
            <Pressable onPress={handleDelete} hitSlop={10} style={[styles.headerAction, { marginLeft: 8 }]}>
              <Trash size={16} color={colors.error} />
            </Pressable>
          </View>
        ) : (
          <View style={{ width: 20 }} />
        )}
      </View>

      {/* Edit Form */}
      {isEditing && (
        <View style={styles.editForm}>
          <TextInput
            value={editName}
            onChangeText={setEditName}
            placeholder="Nom de la liste"
            placeholderTextColor={colors.muted}
            style={styles.editInput}
            maxLength={50}
            autoFocus
          />
          <View style={styles.iconGrid}>
            {LIST_ICON_OPTIONS.map(({ name, Component }) => (
              <Pressable
                key={name}
                onPress={() => setEditIcon(name)}
                style={[
                  styles.iconOption,
                  editIcon === name && styles.iconOptionSelected,
                ]}
              >
                <Component size={16} color={editIcon === name ? colors.primary : `${colors.dark}B3`} />
              </Pressable>
            ))}
          </View>
          <Pressable
            onPress={() => editName.trim() && updateMutation.mutate()}
            disabled={!editName.trim() || updateMutation.isPending}
            style={[
              styles.saveBtn,
              (!editName.trim() || updateMutation.isPending) && styles.saveBtnDisabled,
            ]}
          >
            <Check size={14} color="#fff" />
            <Text style={styles.saveBtnText}>
              {updateMutation.isPending ? '...' : 'Enregistrer'}
            </Text>
          </Pressable>
        </View>
      )}

      {isLoading ? (
        <View style={{ padding: 20 }}>
          {[1, 2, 3].map((i) => (
            <View key={i} style={{ marginBottom: 14 }}>
              <Skeleton className="h-32 w-full rounded-2xl" />
            </View>
          ))}
        </View>
      ) : studios.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIcon}>
            <HeartOutline size={32} color={`${colors.primary}40`} />
          </View>
          <Text style={styles.emptyTitle}>Cette liste est vide</Text>
          <Text style={styles.emptyHint}>Ajoute des studios depuis Discover</Text>
        </View>
      ) : (
        <FlatList
          data={studios}
          keyExtractor={(item) => item.id}
          renderItem={renderStudio}
          contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
          }
          ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
        />
      )}

      <SaveToListBottomSheet
        visible={!!saveToListStudioId}
        onClose={() => setSaveToListStudioId(null)}
        studioId={saveToListStudioId}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 18,
    color: colors.dark,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 16,
  },
  headerAction: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: `${colors.dark}08`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editForm: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  editInput: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: `${colors.dark}15`,
    backgroundColor: colors.background,
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.dark,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
  },
  iconOption: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    marginBottom: 8,
  },
  iconOptionSelected: {
    backgroundColor: `${colors.primary}15`,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.primary,
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: '#fff',
    marginLeft: 6,
  },
  studioCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: colors.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    padding: 10,
  },
  studioImage: {
    width: 110,
    height: 110,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.light,
  },
  studioContent: {
    flex: 1,
    marginLeft: 14,
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  studioName: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: colors.dark,
  },
  studioCity: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: colors.muted,
    marginLeft: 5,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${colors.warning}15`,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 8,
  },
  ratingText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 12,
    color: colors.dark,
    marginLeft: 4,
  },
  price: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: colors.accent,
  },
  perHour: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 12,
    color: colors.muted,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: `${colors.primary}10`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 20,
    color: colors.dark,
    marginBottom: 8,
  },
  emptyHint: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
  },
});
