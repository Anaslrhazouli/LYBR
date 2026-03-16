import { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  Image,
  RefreshControl,
  Alert,
  StyleSheet,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient } from '../../../src/services/queryClient';
import { getUserLists, createList, deleteList } from '../../../src/services/api/lists';
import { colors } from '../../../src/theme';
import {
  ArrowLeft,
  Heart,
  Star,
  MusicNote,
  Microphone,
  Headphones,
  LocationDot,
  Calendar,
  Guitar,
  Plus,
  Trash,
  ChevronRight,
} from '../../../src/components/icons';
import { Skeleton } from '../../../src/components/ui/Skeleton';

const ICON_OPTIONS = [
  { name: 'Heart', Component: Heart },
  { name: 'Star', Component: Star },
  { name: 'MusicNote', Component: MusicNote },
  { name: 'Microphone', Component: Microphone },
  { name: 'Headphones', Component: Headphones },
  { name: 'LocationDot', Component: LocationDot },
  { name: 'Calendar', Component: Calendar },
  { name: 'Guitar', Component: Guitar },
];

const ICON_MAP: Record<string, typeof Heart> = Object.fromEntries(
  ICON_OPTIONS.map((i) => [i.name, i.Component])
);

export default function MyListsScreen() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListIcon, setNewListIcon] = useState('Heart');

  const { data: lists = [], isLoading, refetch } = useQuery({
    queryKey: ['lists'],
    queryFn: getUserLists,
  });

  const deleteMutation = useMutation({
    mutationFn: (listId: string) => deleteList(listId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
    },
  });

  const createMutation = useMutation({
    mutationFn: () => createList({ name: newListName, icon: newListIcon }),
    onSuccess: () => {
      setShowCreate(false);
      setNewListName('');
      setNewListIcon('Heart');
      queryClient.invalidateQueries({ queryKey: ['lists'] });
    },
  });

  const handleDelete = (list: any) => {
    Alert.alert(
      'Supprimer cette liste ?',
      'Les studios ne seront pas supprimés.',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: () => deleteMutation.mutate(list.id) },
      ]
    );
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const renderList = ({ item }: { item: any }) => {
    const IconComp = ICON_MAP[item.icon] || Heart;
    const count = item.studioCount ?? 0;

    return (
      <Pressable
        onPress={() => router.push({ pathname: '/(tabs)/profile/list-detail', params: { listId: item.id, listName: item.name, listIcon: item.icon || 'Heart', isDefault: String(!!item.isDefault) } })}
        onLongPress={() => !item.isDefault && handleDelete(item)}
        style={styles.listCard}
      >
        {/* Preview images */}
        <View style={styles.previewContainer}>
          {item.previewStudios?.length > 0 ? (
            <View style={styles.previewGrid}>
              {item.previewStudios.slice(0, 4).map((s: any, i: number) => (
                <Image key={i} source={{ uri: s.image }} style={styles.previewImage} resizeMode="cover" />
              ))}
            </View>
          ) : (
            <View style={styles.previewPlaceholder}>
              <IconComp size={24} color={`${colors.dark}15`} />
            </View>
          )}
        </View>

        {/* Info row */}
        <View style={styles.listInfo}>
          <View style={styles.listIconContainer}>
            <IconComp size={16} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.listName} numberOfLines={1}>{item.name}</Text>
            <Text style={styles.listCount}>{count} studios</Text>
          </View>
          <ChevronRight size={14} color={colors.muted} />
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
        <Text style={styles.headerTitle}>Mes listes</Text>
        <Pressable
          onPress={() => setShowCreate(!showCreate)}
          hitSlop={10}
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: showCreate ? `${colors.primary}15` : `${colors.dark}08`,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Plus size={16} color={showCreate ? colors.primary : colors.dark} />
        </Pressable>
      </View>

      {/* Create List Form */}
      {showCreate && (
        <View style={styles.createForm}>
          <TextInput
            value={newListName}
            onChangeText={setNewListName}
            placeholder="Nom de la liste"
            placeholderTextColor={colors.muted}
            style={styles.createInput}
            maxLength={50}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={() => newListName.trim() && createMutation.mutate()}
          />
          <View style={styles.iconGrid}>
            {ICON_OPTIONS.map(({ name, Component }) => (
              <Pressable
                key={name}
                onPress={() => setNewListIcon(name)}
                style={[
                  styles.iconOption,
                  newListIcon === name && styles.iconOptionSelected,
                ]}
              >
                <Component size={16} color={newListIcon === name ? colors.primary : `${colors.dark}B3`} />
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row', marginTop: 12 }}>
            <Pressable
              onPress={() => { setShowCreate(false); setNewListName(''); }}
              style={styles.cancelBtn}
            >
              <Text style={styles.cancelBtnText}>Annuler</Text>
            </Pressable>
            <Pressable
              onPress={() => createMutation.mutate()}
              disabled={!newListName.trim() || createMutation.isPending}
              style={[
                styles.createBtn,
                (!newListName.trim() || createMutation.isPending) && styles.createBtnDisabled,
              ]}
            >
              <Text style={styles.createBtnText}>
                {createMutation.isPending ? '...' : 'Créer'}
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {isLoading ? (
        <View style={{ padding: 20 }}>
          {[1, 2, 3].map((i) => (
            <View key={i} style={{ marginBottom: 16 }}>
              <Skeleton className="h-32 w-full rounded-2xl" />
            </View>
          ))}
        </View>
      ) : lists.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIcon}>
            <Heart size={32} color={`${colors.primary}40`} />
          </View>
          <Text style={styles.emptyTitle}>Aucune liste</Text>
          <Text style={styles.emptyHint}>Ajoute des studios en favoris depuis Discover</Text>
        </View>
      ) : (
        <FlatList
          data={lists}
          keyExtractor={(item) => item.id}
          renderItem={renderList}
          contentContainerStyle={{ padding: 20 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
          }
          ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
        />
      )}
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
  },
  listCard: {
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
  },
  previewContainer: {
    height: 100,
    backgroundColor: `${colors.dark}05`,
    overflow: 'hidden',
  },
  previewGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  previewImage: {
    width: '50%',
    height: 50,
  },
  previewPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
  },
  listIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: `${colors.primary}10`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  listName: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 15,
    color: colors.dark,
  },
  listCount: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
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
  createForm: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  createInput: {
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
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    marginRight: 8,
  },
  cancelBtnText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.muted,
  },
  createBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.accent,
  },
  createBtnDisabled: {
    opacity: 0.5,
  },
  createBtnText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: '#fff',
  },
});
