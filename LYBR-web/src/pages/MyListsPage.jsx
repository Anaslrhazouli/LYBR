import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { queryClient } from '../lib/queryClient';
import { getUserLists, createList, deleteList } from '../lib/listsApi';
import { ICON_MAP, ICON_OPTIONS } from '../components/SaveToListModal';
import { Card, Button, ConfirmDialog } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { Heart, HeartFilled, Plus, Trash, ArrowRight } from '../components/icons';

function MyListsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [showCreate, setShowCreate] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListIcon, setNewListIcon] = useState('Heart');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: lists = [], isLoading } = useQuery({
    queryKey: ['lists'],
    queryFn: getUserLists,
  });

  const createMutation = useMutation({
    mutationFn: () => createList({ name: newListName, icon: newListIcon }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      setShowCreate(false);
      setNewListName('');
      setNewListIcon('Heart');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (listId) => deleteList(listId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      setDeleteTarget(null);
    },
    onError: () => {
      addToast({ message: t('lists.cannotDeleteNonEmpty'), variant: 'error' });
      setDeleteTarget(null);
    },
  });

  return (
    <section className="animate-fade-up space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-4xl text-dark">{t('lists.title')}</h1>
          <p className="text-muted mt-1">{t('lists.subtitle', 'Organise tes studios favoris')}</p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={() => setShowCreate(true)}
          className="rounded-full! px-4! shadow-lg shadow-primary/20"
        >
          <Plus className="w-3 h-3 mr-2" />
          {t('lists.createList')}
        </Button>
      </header>

      {/* Inline create form */}
      {showCreate && (
        <Card>
          <Card.Body className="space-y-4">
            <input
              type="text"
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder={t('lists.newListName')}
              className="w-full px-4 py-3 rounded-xl border-2 border-dark/10 bg-white text-sm text-dark focus:border-primary focus:outline-none transition-colors"
              maxLength={50}
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && newListName.trim() && createMutation.mutate()}
            />
            <div className="flex flex-wrap gap-2">
              {ICON_OPTIONS.map(({ name, Component }) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setNewListIcon(name)}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                    newListIcon === name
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
                onClick={() => { setShowCreate(false); setNewListName(''); }}
                className="!rounded-lg !normal-case !tracking-normal"
              >
                {t('common.cancel')}
              </Button>
              <Button
                variant="accent"
                size="sm"
                onClick={() => createMutation.mutate()}
                disabled={!newListName.trim() || createMutation.isPending}
                className="!rounded-lg !normal-case !tracking-normal"
              >
                {createMutation.isPending ? '...' : t('common.create')}
              </Button>
            </div>
          </Card.Body>
        </Card>
      )}

      {/* Lists grid */}
      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-48 bg-dark/5 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : !lists.length ? (
        <div className="text-center py-20 space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
            <Heart className="w-8 h-8 text-primary/40" />
          </div>
          <h2 className="font-display text-2xl text-dark">{t('lists.noLists', 'Aucune liste')}</h2>
          <p className="text-muted max-w-md mx-auto">
            {t('lists.noListsHint', 'Ajoute des studios en favoris depuis Discover')}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {lists.map((list, index) => {
            const IconComp = list.isDefault ? HeartFilled : (ICON_MAP[list.icon] || Heart);
            return (
              <div
                key={list.id}
                className={`group animate-fade-up delay-${Math.min(index + 1, 5)}`}
              >
                <Link to={`/lists/${list.id}`} className="block h-full">
                  <Card className="overflow-hidden transition-shadow hover:shadow-lg hover:shadow-primary/10 h-full">
                    {/* Preview thumbnails */}
                    <div className="relative h-32 bg-dark/3 overflow-hidden">
                      {list.previewStudios?.length > 0 ? (
                        <div className="grid grid-cols-2 grid-rows-2 h-full">
                          {list.previewStudios.slice(0, 4).map((s, i) => (
                            <img
                              key={i}
                              src={s.image}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <IconComp className="w-10 h-10 text-dark/10" />
                        </div>
                      )}
                      {/* Gradient overlay */}
                      <div className="absolute inset-0 bg-linear-to-t from-dark/40 to-transparent pointer-events-none" />
                      {/* Count badge */}
                      <div className="absolute bottom-3 left-3 pointer-events-none">
                        <span className="text-xs font-semibold text-white bg-dark/60 backdrop-blur-sm px-2.5 py-1 rounded-full">
                          {list.studioCount ?? 0} {t('lists.studios', 'studios')}
                        </span>
                      </div>
                      {/* Delete button (not on default) */}
                      {!list.isDefault && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if ((list.studioCount ?? 0) > 0) {
                              addToast({ message: t('lists.cannotDeleteNonEmpty'), variant: 'error' });
                            } else {
                              setDeleteTarget(list);
                            }
                          }}
                          className="absolute top-3 right-3 w-7 h-7 rounded-full bg-dark/40 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-error/80"
                        >
                          <Trash className="w-3 h-3 text-white" />
                        </button>
                      )}
                    </div>
                    <Card.Body className="flex items-center justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${list.isDefault ? 'bg-accent/10' : 'bg-primary/8'}`}>
                          <IconComp className={`w-4 h-4 ${list.isDefault ? 'text-accent' : 'text-primary'}`} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-dark truncate">{list.name}</h3>
                          {list.isDefault && (
                            <span className="text-[10px] text-muted uppercase tracking-wider">
                              {t('lists.defaultList', 'Par defaut')}
                            </span>
                          )}
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-muted group-hover:text-primary transition-colors shrink-0" />
                    </Card.Body>
                  </Card>
                </Link>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title={t('lists.deleteConfirm')}
        message={t('lists.deleteHint')}
      />
    </section>
  );
}

export default MyListsPage;
