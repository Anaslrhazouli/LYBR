import { useQuery, useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { queryClient } from '../lib/queryClient';
import { toggleFavorite, batchCheckFavorites, removeStudioFromList } from '../lib/listsApi';

/**
 * Hook to manage favorite state across studio cards and detail pages.
 * @param {string[]} studioIds - Array of studio IDs to check
 */
export function useFavorites(studioIds = []) {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { addToast } = useToast();
  const isArtist = !!user && user.role === 'artist';

  const { data: favoritesMap = {} } = useQuery({
    queryKey: ['favorites', ...studioIds],
    queryFn: () => batchCheckFavorites(studioIds),
    enabled: isArtist && studioIds.length > 0,
    staleTime: 30 * 1000,
  });

  const toggleMutation = useMutation({
    mutationFn: toggleFavorite,
    onMutate: async (studioId) => {
      await queryClient.cancelQueries({ queryKey: ['favorites'] });
      const previousQueries = queryClient.getQueriesData({ queryKey: ['favorites'] });

      queryClient.setQueriesData({ queryKey: ['favorites'] }, (old) => {
        if (!old || typeof old !== 'object') return old;
        const entry = old[studioId];
        if (!entry || typeof entry !== 'object') {
          return { ...old, [studioId]: { inFavorites: true, listIcon: null, listName: null, listId: null, lists: [] } };
        }
        const newInFavorites = !entry.inFavorites;
        // Update lists array to match — remove or add the default list entry
        const updatedLists = newInFavorites
          ? entry.lists
          : (entry.lists || []).filter((l) => !l.isDefault);
        return { ...old, [studioId]: { ...entry, inFavorites: newInFavorites, lists: updatedLists } };
      });

      return { previousQueries };
    },
    onSuccess: (data) => {
      const listName = data?.listName ?? t('lists.favorites', 'Favoris');
      addToast({
        message: data?.favorited === false
          ? t('lists.removedFrom', { list: listName, defaultValue: 'Retiré de {{list}}' })
          : t('lists.addedTo', { list: listName, defaultValue: 'Ajouté à {{list}}' }),
        variant: 'success',
        duration: 2000,
      });
    },
    onError: (_err, _studioId, context) => {
      if (context?.previousQueries) {
        context.previousQueries.forEach(([key, data]) => {
          queryClient.setQueryData(key, data);
        });
      }
      addToast({ message: t('common.error', 'Une erreur est survenue'), variant: 'error' });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      queryClient.invalidateQueries({ queryKey: ['list-studios'] });
      queryClient.invalidateQueries({ queryKey: ['studio-list-status'] });
    },
  });

  const removeMutation = useMutation({
    mutationFn: ({ studioId, listId }) => removeStudioFromList(studioId, listId),
    onSuccess: (_data, { listName }) => {
      addToast({
        message: t('lists.removedFrom', { list: listName, defaultValue: 'Retiré de {{list}}' }),
        variant: 'success',
        duration: 2000,
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      queryClient.invalidateQueries({ queryKey: ['list-studios'] });
      queryClient.invalidateQueries({ queryKey: ['studio-list-status'] });
    },
  });

  return {
    isFavorited: (studioId) => favoritesMap[studioId]?.inFavorites ?? false,
    getListIcon: (studioId) => {
      const entry = favoritesMap[studioId];
      if (!entry || entry.inFavorites) return null;
      return entry.listIcon;
    },
    /** Get ALL lists this studio belongs to (for detail page) */
    getLists: (studioId) => favoritesMap[studioId]?.lists ?? [],
    /** Remove studio from its custom list (when list icon is shown) */
    removeFromList: (studioId) => {
      const entry = favoritesMap[studioId];
      if (entry?.listId) {
        removeMutation.mutate({ studioId, listId: entry.listId, listName: entry.listName });
      }
    },
    toggleFavorite: (studioId) => toggleMutation.mutate(studioId),
    isToggling: toggleMutation.isPending,
  };
}
