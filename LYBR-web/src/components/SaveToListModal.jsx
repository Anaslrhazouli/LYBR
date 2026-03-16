import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient } from '../lib/queryClient';
import { useToast } from '../context/ToastContext';
import { Modal } from './ui/Modal';
import { Button } from './ui';
import { getStudioListStatus, addStudioToLists, createList } from '../lib/listsApi';
import {
  Heart, Star, MusicNote, Microphone, Headphones, LocationDot, Calendar, Guitar,
  Check, Plus,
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

// Map icon name string to component
const ICON_MAP = Object.fromEntries(ICON_OPTIONS.map((i) => [i.name, i.Component]));

function SaveToListModal({ isOpen, onClose, studioId }) {
  const { t } = useTranslation();
  const { addToast } = useToast();
  const [selectedListIds, setSelectedListIds] = useState(new Set());
  const [showCreate, setShowCreate] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListIcon, setNewListIcon] = useState('Heart');

  const { data: lists = [], isLoading } = useQuery({
    queryKey: ['studio-list-status', studioId],
    queryFn: () => getStudioListStatus(studioId),
    enabled: isOpen && !!studioId,
  });

  // Initialize selectedListIds from server data
  useEffect(() => {
    if (lists.length > 0) {
      const ids = new Set(lists.filter((l) => l.hasStudio).map((l) => l.id));
      setSelectedListIds(ids);
      setInitialListIds(new Set(ids));
    }
  }, [lists]);

  // Track original state to compute diff for toast
  const [initialListIds, setInitialListIds] = useState(new Set());

  const saveMutation = useMutation({
    mutationFn: () => addStudioToLists(studioId, Array.from(selectedListIds)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      queryClient.invalidateQueries({ queryKey: ['list-studios'] });
      queryClient.invalidateQueries({ queryKey: ['studio-list-status'] });

      // Compute added/removed lists for toast
      const addedNames = lists
        .filter((l) => selectedListIds.has(l.id) && !initialListIds.has(l.id))
        .map((l) => l.name);
      const removedNames = lists
        .filter((l) => !selectedListIds.has(l.id) && initialListIds.has(l.id))
        .map((l) => l.name);

      if (addedNames.length > 0) {
        addToast({
          message: t('lists.addedTo', { list: addedNames.join(', '), defaultValue: 'Ajouté à {{list}}' }),
          variant: 'success',
          duration: 2000,
        });
      }
      if (removedNames.length > 0) {
        addToast({
          message: t('lists.removedFrom', { list: removedNames.join(', '), defaultValue: 'Retiré de {{list}}' }),
          variant: 'success',
          duration: 2000,
        });
      }
      if (addedNames.length === 0 && removedNames.length === 0) {
        addToast({ message: t('lists.saved', 'Listes mises à jour'), variant: 'success', duration: 2000 });
      }

      onClose();
    },
  });

  const createMutation = useMutation({
    mutationFn: () => createList({ name: newListName, icon: newListIcon }),
    onSuccess: (newList) => {
      setSelectedListIds((prev) => new Set([...prev, newList.id]));
      setShowCreate(false);
      setNewListName('');
      setNewListIcon('Heart');
      queryClient.invalidateQueries({ queryKey: ['studio-list-status', studioId] });
    },
  });

  const toggleList = (listId) => {
    setSelectedListIds((prev) => {
      const next = new Set(prev);
      if (next.has(listId)) next.delete(listId);
      else next.add(listId);
      return next;
    });
  };

  const handleSave = () => saveMutation.mutate();
  const handleCreate = () => {
    if (newListName.trim()) createMutation.mutate();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <h3 className="text-lg font-bold text-dark mb-1 pr-8">
        {t('lists.saveToList', 'Enregistrer dans une liste')}
      </h3>
      <p className="text-xs text-muted mb-5">
        {t('lists.selectLists', 'Sélectionnez les listes pour ce studio')}
      </p>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 bg-dark/5 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {lists.map((list) => {
            const IconComp = ICON_MAP[list.icon] || Heart;
            const isSelected = selectedListIds.has(list.id);
            return (
              <button
                key={list.id}
                type="button"
                onClick={() => toggleList(list.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  isSelected
                    ? 'bg-primary/10 border-2 border-primary'
                    : 'bg-dark/3 border-2 border-transparent hover:bg-dark/5'
                }`}
              >
                <IconComp className="w-4.5 h-4.5 text-dark/60 shrink-0" />
                <span className="text-sm font-medium text-dark flex-1 text-left">{list.name}</span>
                {isSelected && (
                  <Check className="w-4 h-4 text-primary shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Create new list */}
      {showCreate ? (
        <div className="mt-4 p-4 bg-dark/3 rounded-xl space-y-3">
          <input
            type="text"
            value={newListName}
            onChange={(e) => setNewListName(e.target.value)}
            placeholder={t('lists.newListName', 'Nom de la liste')}
            className="w-full px-3 py-2.5 rounded-lg border-2 border-dark/10 bg-white text-sm text-dark focus:border-primary focus:outline-none transition-colors"
            maxLength={50}
            autoFocus
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
          />
          <div className="flex flex-wrap gap-2">
            {ICON_OPTIONS.map(({ name, Component }) => (
              <button
                key={name}
                type="button"
                onClick={() => setNewListIcon(name)}
                className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
                  newListIcon === name
                    ? 'bg-primary/15 ring-2 ring-primary'
                    : 'bg-white hover:bg-dark/5'
                }`}
              >
                <Component className="w-4 h-4 text-dark/70" />
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setShowCreate(false); setNewListName(''); }}
              className="!rounded-lg !normal-case !tracking-normal"
            >
              {t('common.cancel', 'Annuler')}
            </Button>
            <Button
              variant="accent"
              size="sm"
              onClick={handleCreate}
              disabled={!newListName.trim() || createMutation.isPending}
              className="!rounded-lg !normal-case !tracking-normal"
            >
              {createMutation.isPending ? '...' : t('common.create', 'Créer')}
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="mt-3 w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 border-dashed border-dark/15 text-muted hover:text-dark hover:border-dark/25 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span className="text-sm font-medium">{t('lists.createList', 'Créer une liste')}</span>
        </button>
      )}

      {/* Save button */}
      <div className="mt-6">
        <Button
          variant="primary"
          size="md"
          onClick={handleSave}
          disabled={saveMutation.isPending}
          className="w-full !rounded-lg !normal-case !tracking-normal"
        >
          {saveMutation.isPending ? '...' : t('common.save', 'Enregistrer')}
        </Button>
      </div>
    </Modal>
  );
}

export { ICON_MAP, ICON_OPTIONS };
export default SaveToListModal;
