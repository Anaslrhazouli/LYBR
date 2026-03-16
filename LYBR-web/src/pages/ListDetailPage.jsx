import { useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { queryClient } from '../lib/queryClient';
import { getListStudios, getUserLists, updateList, deleteList } from '../lib/listsApi';
import { ICON_MAP, ICON_OPTIONS } from '../components/SaveToListModal';
import StudioCard from '../components/StudioCard';
import SaveToListModal from '../components/SaveToListModal';
import { useFavorites } from '../hooks/useFavorites';
import { Card, Button, ConfirmDialog } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { Heart, HeartOutline, ArrowLeft, Pen, Trash } from '../components/icons';
import { StudioCardSkeleton } from '../components/ui';

function ListDetailPage() {
  const { listId } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { addToast } = useToast();
  const [saveToListStudioId, setSaveToListStudioId] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editIcon, setEditIcon] = useState('Heart');

  const { data: listData, isLoading } = useQuery({
    queryKey: ['list-studios', listId],
    queryFn: () => getListStudios(listId),
    enabled: !!listId,
  });

  const studios = listData?.studios ?? [];

  const { data: lists = [] } = useQuery({
    queryKey: ['lists'],
    queryFn: getUserLists,
  });

  const currentList = lists.find((l) => l.id === listId);

  const studioIds = useMemo(() => studios.map((s) => s.id), [studios]);
  const { isFavorited, getListIcon, toggleFavorite, removeFromList } = useFavorites(studioIds);

  const updateMutation = useMutation({
    mutationFn: () => updateList(listId, { name: editName, icon: editIcon }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      queryClient.invalidateQueries({ queryKey: ['list-studios'] });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      queryClient.invalidateQueries({ queryKey: ['studio-list-status'] });
      setIsEditing(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteList(listId),
    onSuccess: () => {
      navigate('/lists');
    },
  });

  const IconComp = currentList ? (ICON_MAP[currentList.icon] || Heart) : Heart;

  const startEditing = () => {
    if (currentList) {
      setEditName(currentList.name);
      setEditIcon(currentList.icon || 'Heart');
      setIsEditing(true);
    }
  };

  return (
    <section className="animate-fade-up space-y-8">
      {/* Header */}
      <header>
        <Link
          to="/lists"
          className="inline-flex items-center gap-2 text-sm text-muted hover:text-primary transition-colors mb-4"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {t('lists.title')}
        </Link>

        {isEditing ? (
          <Card>
            <Card.Body className="space-y-4">
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border-2 border-dark/10 bg-white text-sm text-dark focus:border-primary focus:outline-none transition-colors"
                maxLength={50}
                autoFocus
              />
              <div className="flex flex-wrap gap-2">
                {ICON_OPTIONS.map(({ name, Component }) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setEditIcon(name)}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                      editIcon === name
                        ? 'bg-primary/15 ring-2 ring-primary'
                        : 'bg-dark/3 hover:bg-dark/5'
                    }`}
                  >
                    <Component className="w-4.5 h-4.5 text-dark/70" />
                  </button>
                ))}
              </div>
              <div className="flex gap-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsEditing(false)}
                  className="!rounded-lg !normal-case !tracking-normal"
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  variant="accent"
                  size="sm"
                  onClick={() => updateMutation.mutate()}
                  disabled={!editName.trim() || updateMutation.isPending}
                  className="!rounded-lg !normal-case !tracking-normal"
                >
                  {updateMutation.isPending ? '...' : t('common.save')}
                </Button>
              </div>
            </Card.Body>
          </Card>
        ) : (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <IconComp className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h1 className="font-display text-3xl text-dark">
                  {currentList?.name || t('common.loading')}
                </h1>
                <p className="text-sm text-muted">
                  {studios.length} {t('lists.studios', 'studios')}
                </p>
              </div>
            </div>
            {currentList && !currentList.isDefault && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={startEditing}
                  className="w-9 h-9 rounded-full bg-dark/5 flex items-center justify-center hover:bg-dark/10 transition-colors"
                >
                  <Pen className="w-4 h-4 text-dark" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (studios.length > 0) {
                      addToast({ message: t('lists.cannotDeleteNonEmpty'), variant: 'error' });
                    } else {
                      setShowDeleteConfirm(true);
                    }
                  }}
                  className="w-9 h-9 rounded-full bg-error/10 flex items-center justify-center hover:bg-error/20 transition-colors"
                >
                  <Trash className="w-4 h-4 text-error" />
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Studios grid */}
      {isLoading ? (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <StudioCardSkeleton key={i} />
          ))}
        </div>
      ) : !studios.length ? (
        <div className="text-center py-20 space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
            <HeartOutline className="w-8 h-8 text-primary/40" />
          </div>
          <h2 className="font-display text-2xl text-dark">{t('lists.emptyList')}</h2>
          <p className="text-muted max-w-md mx-auto">{t('lists.emptyListHint')}</p>
          <Link to="/discover">
            <Button variant="accent" size="sm" className="!rounded-lg !normal-case !tracking-normal mt-2">
              {t('discover.discoverStudios')}
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {studios.map((studio, index) => (
            <StudioCard
              key={studio.id}
              studio={studio}
              isFavorited={isFavorited(studio.id)}
              listIcon={getListIcon(studio.id)}
              onToggleFavorite={toggleFavorite}
              onRemoveFromList={removeFromList}
              onSaveToList={setSaveToListStudioId}
              className={`animate-fade-up delay-${Math.min(index + 1, 5)}`}
            />
          ))}
        </div>
      )}

      <SaveToListModal
        isOpen={!!saveToListStudioId}
        onClose={() => setSaveToListStudioId(null)}
        studioId={saveToListStudioId}
      />

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={() => deleteMutation.mutate()}
        title={t('lists.deleteConfirm')}
        message={t('lists.deleteHint')}
      />
    </section>
  );
}

export default ListDetailPage;
