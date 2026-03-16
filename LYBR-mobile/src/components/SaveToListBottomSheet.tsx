import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient } from '../services/queryClient';
import { useUIStore } from '../stores/uiStore';
import { getStudioListStatus, addStudioToLists, createList } from '../services/api/lists';
import {
  Heart, HeartFilled, Star, MusicNote, Microphone, Headphones, LocationDot, Calendar, Guitar,
  Check, Plus, Xmark,
} from './icons';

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
  const showToast = useUIStore((s) => s.showToast);
  const [selectedListIds, setSelectedListIds] = useState<Set<string>>(new Set());
  const initialListIdsRef = useRef<Set<string>>(new Set());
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
      const initial = new Set(lists.filter((l: any) => l.hasStudio).map((l: any) => l.id));
      setSelectedListIds(initial);
      initialListIdsRef.current = new Set(initial);
    }
  }, [lists]);

  // Reset create form when modal closes
  useEffect(() => {
    if (!visible) {
      setShowCreate(false);
      setNewListName('');
      setNewListIcon('Heart');
    }
  }, [visible]);

  const saveMutation = useMutation({
    mutationFn: () => addStudioToLists(studioId!, Array.from(selectedListIds)),
    onSuccess: () => {
      const added = [...selectedListIds].filter((id) => !initialListIdsRef.current.has(id));
      const removed = [...initialListIdsRef.current].filter((id) => !selectedListIds.has(id));
      const listMap = new Map(lists.map((l: any) => [l.id, l.name]));

      if (added.length > 0) {
        const names = added.map((id) => listMap.get(id) || 'liste').join(', ');
        showToast({ type: 'success', title: `Ajouté à ${names}`, duration: 2000 });
      } else if (removed.length > 0) {
        const names = removed.map((id) => listMap.get(id) || 'liste').join(', ');
        showToast({ type: 'info', title: `Retiré de ${names}`, duration: 2000 });
      } else {
        showToast({ type: 'success', title: 'Listes mises à jour', duration: 2000 });
      }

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

  const hasChanges = (() => {
    if (selectedListIds.size !== initialListIdsRef.current.size) return true;
    for (const id of selectedListIds) {
      if (!initialListIdsRef.current.has(id)) return true;
    }
    for (const id of initialListIdsRef.current) {
      if (!selectedListIds.has(id)) return true;
    }
    return false;
  })();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={s.overlay}>
        <TouchableOpacity activeOpacity={1} style={s.backdrop} onPress={onClose} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={s.sheet}>
            {/* Handle bar */}
            <View style={s.handleRow}>
              <View style={s.handle} />
            </View>

            {/* Header */}
            <View style={s.header}>
              <Text style={s.title}>Enregistrer dans...</Text>
              <TouchableOpacity activeOpacity={0.6} onPress={onClose} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                <View style={s.closeBtn}>
                  <Xmark size={14} color="#29235C" />
                </View>
              </TouchableOpacity>
            </View>

            {/* Lists */}
            <ScrollView
              style={{ maxHeight: SCREEN_HEIGHT * 0.4 }}
              showsVerticalScrollIndicator={false}
              bounces={false}
              contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 4 }}
            >
              {isLoading ? (
                <>
                  {[1, 2, 3].map((i) => (
                    <View key={i} style={s.skeleton} />
                  ))}
                </>
              ) : (
                lists.map((list: any) => {
                  const isDefault = !!list.isDefault;
                  const isSelected = selectedListIds.has(list.id);
                  const IconComp = isDefault
                    ? (isSelected ? HeartFilled : Heart)
                    : (ICON_MAP[list.icon] || Heart);
                  const iconColor = isDefault ? '#FB350E' : '#6B7280';

                  return (
                    <TouchableOpacity
                      key={list.id}
                      activeOpacity={0.7}
                      onPress={() => toggleList(list.id)}
                      style={s.listRow}
                    >
                      {/* Icon circle */}
                      <View style={[
                        s.iconCircle,
                        isDefault && isSelected && { backgroundColor: 'rgba(251,53,14,0.08)' },
                        !isDefault && isSelected && { backgroundColor: 'rgba(41,35,92,0.06)' },
                      ]}>
                        <IconComp size={16} color={iconColor} />
                      </View>

                      {/* Name */}
                      <Text style={s.listName}>{list.name}</Text>

                      {/* Checkbox */}
                      <View style={[
                        s.checkbox,
                        isSelected && {
                          backgroundColor: isDefault ? '#FB350E' : '#29235C',
                          borderColor: isDefault ? '#FB350E' : '#29235C',
                        },
                      ]}>
                        {isSelected && <Check size={11} color="#FFFFFF" />}
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}

              {/* Create new list */}
              {showCreate ? (
                <View style={s.createCard}>
                  <TextInput
                    value={newListName}
                    onChangeText={setNewListName}
                    placeholder="Nom de la liste"
                    placeholderTextColor="#9CA3AF"
                    style={s.createInput}
                    maxLength={50}
                    autoFocus
                    returnKeyType="done"
                    onSubmitEditing={() => newListName.trim() && createMutation.mutate()}
                  />

                  {/* Icon picker */}
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={{ marginTop: 12 }}
                    contentContainerStyle={{ paddingRight: 8 }}
                  >
                    {ICON_OPTIONS.map(({ name, Component }) => {
                      const active = newListIcon === name;
                      return (
                        <TouchableOpacity
                          key={name}
                          activeOpacity={0.6}
                          onPress={() => setNewListIcon(name)}
                          style={[
                            s.iconPickerItem,
                            active && s.iconPickerItemActive,
                          ]}
                        >
                          <Component size={16} color={active ? '#FB350E' : '#9CA3AF'} />
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>

                  {/* Actions */}
                  <View style={s.createActions}>
                    <TouchableOpacity
                      activeOpacity={0.6}
                      onPress={() => { setShowCreate(false); setNewListName(''); }}
                      style={s.cancelBtn}
                    >
                      <Text style={s.cancelText}>Annuler</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => createMutation.mutate()}
                      disabled={!newListName.trim() || createMutation.isPending}
                      style={[
                        s.createBtn,
                        (!newListName.trim() || createMutation.isPending) && { opacity: 0.4 },
                      ]}
                    >
                      <Text style={s.createBtnText}>
                        {createMutation.isPending ? '...' : 'Créer'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.6}
                  onPress={() => setShowCreate(true)}
                  style={s.newListBtn}
                >
                  <View style={s.newListIcon}>
                    <Plus size={14} color="#FB350E" />
                  </View>
                  <Text style={s.newListText}>Nouvelle liste</Text>
                </TouchableOpacity>
              )}
            </ScrollView>

            {/* Save button */}
            <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => saveMutation.mutate()}
                disabled={saveMutation.isPending || !hasChanges}
                style={[
                  s.saveBtn,
                  (saveMutation.isPending || !hasChanges) && { opacity: 0.4 },
                ]}
              >
                <Text style={s.saveBtnText}>
                  {saveMutation.isPending ? '...' : 'Enregistrer'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
    paddingBottom: 36,
  },
  handleRow: {
    alignItems: 'center',
    paddingBottom: 16,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  title: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 18,
    color: '#29235C',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  skeleton: {
    height: 52,
    backgroundColor: '#F3F4F6',
    borderRadius: 14,
    marginBottom: 8,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F9FAFB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  listName: {
    flex: 1,
    fontFamily: 'Satoshi-Medium',
    fontSize: 15,
    color: '#29235C',
    marginLeft: 14,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  createCard: {
    marginTop: 12,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
  },
  createInput: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: '#29235C',
  },
  iconPickerItem: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  iconPickerItemActive: {
    backgroundColor: 'rgba(251,53,14,0.06)',
    borderColor: '#FB350E',
  },
  createActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 14,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 8,
  },
  cancelText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: '#9CA3AF',
  },
  createBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#FB350E',
  },
  createBtnText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: '#FFFFFF',
  },
  newListBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 4,
  },
  newListIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(251,53,14,0.06)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  newListText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 15,
    color: '#FB350E',
    marginLeft: 14,
  },
  saveBtn: {
    paddingVertical: 15,
    borderRadius: 14,
    backgroundColor: '#FB350E',
    alignItems: 'center',
  },
  saveBtnText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 15,
    color: '#FFFFFF',
  },
});
