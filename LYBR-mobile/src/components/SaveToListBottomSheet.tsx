import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  ScrollView,
  StyleSheet,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient } from '../services/queryClient';
import { getStudioListStatus, addStudioToLists, createList } from '../services/api/lists';
import {
  Heart, Star, MusicNote, Microphone, Headphones, LocationDot, Calendar, Guitar,
  Check, Plus, Xmark,
} from './icons';
import { colors } from '../theme';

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

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface SaveToListBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  studioId: string | null;
}

export default function SaveToListBottomSheet({ visible, onClose, studioId }: SaveToListBottomSheetProps) {
  const [selectedListIds, setSelectedListIds] = useState<Set<string>>(new Set());
  const [showCreate, setShowCreate] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListIcon, setNewListIcon] = useState('Heart');

  const { data: lists = [], isLoading } = useQuery({
    queryKey: ['studio-list-status', studioId],
    queryFn: () => getStudioListStatus(studioId!),
    enabled: visible && !!studioId,
  });

  useEffect(() => {
    if (lists.length > 0) {
      setSelectedListIds(new Set(lists.filter((l: any) => l.hasStudio).map((l: any) => l.id)));
    }
  }, [lists]);

  const saveMutation = useMutation({
    mutationFn: () => addStudioToLists(studioId!, Array.from(selectedListIds)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      queryClient.invalidateQueries({ queryKey: ['list-studios'] });
      queryClient.invalidateQueries({ queryKey: ['studio-list-status'] });
      onClose();
    },
  });

  const createMutation = useMutation({
    mutationFn: () => createList({ name: newListName, icon: newListIcon }),
    onSuccess: (newList: any) => {
      setSelectedListIds((prev) => new Set([...prev, newList.id]));
      setShowCreate(false);
      setNewListName('');
      setNewListIcon('Heart');
      queryClient.invalidateQueries({ queryKey: ['studio-list-status', studioId] });
    },
  });

  const toggleList = (listId: string) => {
    setSelectedListIds((prev) => {
      const next = new Set(prev);
      if (next.has(listId)) next.delete(listId);
      else next.add(listId);
      return next;
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.sheetContainer}
      >
        <View style={styles.sheet}>
          {/* Drag handle */}
          <View style={styles.handleBar} />

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Enregistrer dans une liste</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Xmark size={18} color={colors.muted} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {/* List rows */}
            {isLoading ? (
              <View>
                {[1, 2, 3].map((i) => (
                  <View key={i} style={styles.skeletonRow} />
                ))}
              </View>
            ) : (
              lists.map((list: any) => {
                const IconComp = ICON_MAP[list.icon] || Heart;
                const isSelected = selectedListIds.has(list.id);
                return (
                  <Pressable
                    key={list.id}
                    onPress={() => toggleList(list.id)}
                    style={[
                      styles.listRow,
                      isSelected && styles.listRowSelected,
                    ]}
                  >
                    <IconComp size={16} color={`${colors.dark}99`} />
                    <Text style={styles.listName}>{list.name}</Text>
                    {isSelected && <Check size={14} color={colors.primary} />}
                  </Pressable>
                );
              })
            )}

            {/* Create new list */}
            {showCreate ? (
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
                      <Component size={16} color={`${colors.dark}B3`} />
                    </Pressable>
                  ))}
                </View>
                <View style={styles.createActions}>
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
            ) : (
              <Pressable onPress={() => setShowCreate(true)} style={styles.addListBtn}>
                <Plus size={14} color={colors.muted} />
                <Text style={styles.addListText}>Créer une liste</Text>
              </Pressable>
            )}
          </ScrollView>

          {/* Save button */}
          <Pressable
            onPress={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            style={[styles.saveBtn, saveMutation.isPending && styles.saveBtnDisabled]}
          >
            <Text style={styles.saveBtnText}>
              {saveMutation.isPending ? '...' : 'Enregistrer'}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheetContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: SCREEN_HEIGHT * 0.7,
    paddingBottom: 34,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: `${colors.dark}20`,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  title: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 17,
    color: colors.dark,
  },
  scrollContent: {
    paddingHorizontal: 20,
    maxHeight: SCREEN_HEIGHT * 0.4,
  },
  skeletonRow: {
    height: 48,
    backgroundColor: `${colors.dark}08`,
    borderRadius: 12,
    marginBottom: 8,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: `${colors.dark}05`,
    borderWidth: 2,
    borderColor: 'transparent',
    marginBottom: 8,
  },
  listRowSelected: {
    backgroundColor: `${colors.primary}10`,
    borderColor: colors.primary,
  },
  listName: {
    flex: 1,
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.dark,
    marginLeft: 12,
  },
  createForm: {
    marginTop: 8,
    padding: 16,
    backgroundColor: `${colors.dark}05`,
    borderRadius: 14,
  },
  createInput: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: `${colors.dark}15`,
    backgroundColor: colors.surface,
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
    backgroundColor: colors.surface,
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
  createActions: {
    flexDirection: 'row',
    marginTop: 12,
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
  addListBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: `${colors.dark}20`,
    marginTop: 4,
  },
  addListText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: colors.muted,
    marginLeft: 12,
  },
  saveBtn: {
    marginHorizontal: 20,
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 15,
    color: '#fff',
  },
});
