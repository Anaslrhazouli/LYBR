import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuthStore } from '../stores/authStore';
import { useUIStore } from '../stores/uiStore';
import { queryClient } from '../services/queryClient';
import { toggleFavorite, batchCheckFavorites, removeStudioFromList } from '../services/api/lists';

interface ListInfo {
  id: string;
  name: string;
  icon: string;
  isDefault: boolean;
}

interface FavoriteEntry {
  inFavorites: boolean;
  listIcon: string | null;
  listName: string | null;
  listId: string | null;
  lists: ListInfo[];
}

const INVALIDATE_KEYS = ['favorites', 'lists', 'list-studios', 'studio-list-status'] as const;

function invalidateAll() {
  INVALIDATE_KEYS.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
}

/**
 * Hook to manage favorite state across studio cards and detail pages.
 */
export function useFavorites(studioIds: string[] = []) {
  const user = useAuthStore((s) => s.user);
  const showToast = useUIStore((s) => s.showToast);
  const isArtist = !!user && user.role === 'artist';

  const { data: favoritesMap = {} } = useQuery({
    queryKey: ['favorites', ...studioIds],
    queryFn: () => batchCheckFavorites(studioIds),
    enabled: isArtist && studioIds.length > 0,
    staleTime: 30 * 1000,
  });

  const toggleMutation = useMutation({
    mutationFn: toggleFavorite,
    onMutate: async (studioId: string) => {
      await queryClient.cancelQueries({ queryKey: ['favorites'] });
      const previousQueries = queryClient.getQueriesData({ queryKey: ['favorites'] });

      queryClient.setQueriesData({ queryKey: ['favorites'] }, (old: unknown) => {
        if (!old || typeof old !== 'object') return old;
        const map = old as Record<string, FavoriteEntry>;
        const entry = map[studioId];
        if (!entry || typeof entry !== 'object') {
          return { ...map, [studioId]: { inFavorites: true, listIcon: null, listName: null, listId: null, lists: [] } };
        }
        const newInFavorites = !entry.inFavorites;
        const updatedLists = newInFavorites
          ? entry.lists
          : (entry.lists || []).filter((l) => !l.isDefault);
        return { ...map, [studioId]: { ...entry, inFavorites: newInFavorites, lists: updatedLists } };
      });

      return { previousQueries };
    },
    onSuccess: (data: { favorited: boolean; listName?: string }) => {
      const listName = data?.listName ?? 'Favoris';
      showToast({
        type: data?.favorited === false ? 'info' : 'success',
        title: data?.favorited === false ? `Retiré de ${listName}` : `Ajouté à ${listName}`,
        duration: 2000,
      });
    },
    onError: (_err: unknown, _studioId: string, context: { previousQueries: [unknown, unknown][] } | undefined) => {
      if (context?.previousQueries) {
        context.previousQueries.forEach(([key, data]) => {
          queryClient.setQueryData(key as string[], data);
        });
      }
      showToast({ type: 'error', title: 'Une erreur est survenue', duration: 2000 });
    },
    onSettled: invalidateAll,
  });

  const removeMutation = useMutation({
    mutationFn: ({ studioId, listId }: { studioId: string; listId: string; listName: string }) =>
      removeStudioFromList(studioId, listId),
    onSuccess: (_data: unknown, { listName }: { listName: string }) => {
      showToast({ type: 'success', title: `Retiré de ${listName}`, duration: 2000 });
    },
    onSettled: invalidateAll,
  });

  const getEntry = (studioId: string): FavoriteEntry | null => {
    const entry = (favoritesMap as Record<string, FavoriteEntry>)[studioId];
    return entry ?? null;
  };

  return {
    isFavorited: (studioId: string) => getEntry(studioId)?.inFavorites ?? false,
    isInAnyList: (studioId: string) => {
      const entry = getEntry(studioId);
      if (!entry) return false;
      return entry.inFavorites || !!entry.listIcon;
    },
    getListIcon: (studioId: string) => {
      const entry = getEntry(studioId);
      if (!entry || entry.inFavorites) return null;
      return entry.listIcon;
    },
    getLists: (studioId: string): ListInfo[] => getEntry(studioId)?.lists ?? [],
    removeFromList: (studioId: string) => {
      const entry = getEntry(studioId);
      if (entry?.listId) {
        removeMutation.mutate({ studioId, listId: entry.listId, listName: entry.listName ?? '' });
      }
    },
    toggleFavorite: (studioId: string) => toggleMutation.mutate(studioId),
    isToggling: toggleMutation.isPending,
  };
}
