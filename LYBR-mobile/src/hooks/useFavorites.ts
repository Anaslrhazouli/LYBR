import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuthStore } from '../stores/authStore';
import { queryClient } from '../services/queryClient';
import { toggleFavorite, batchCheckFavorites } from '../services/api/lists';

interface FavoriteEntry {
  inFavorites: boolean;
  listIcon: string | null;
  listName: string | null;
}

/**
 * Hook to manage favorite state across studio cards and detail pages.
 * @param studioIds - Array of studio IDs to check
 */
export function useFavorites(studioIds: string[] = []) {
  const user = useAuthStore((s) => s.user);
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
          return { ...map, [studioId]: { inFavorites: true, listIcon: null, listName: null } };
        }
        return { ...map, [studioId]: { ...entry, inFavorites: !entry.inFavorites } };
      });

      return { previousQueries };
    },
    onError: (_err: unknown, _studioId: string, context: { previousQueries: [unknown, unknown][] } | undefined) => {
      if (context?.previousQueries) {
        context.previousQueries.forEach(([key, data]) => {
          queryClient.setQueryData(key as string[], data);
        });
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      queryClient.invalidateQueries({ queryKey: ['list-studios'] });
    },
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
      if (!entry) return null;
      if (entry.inFavorites) return null;
      return entry.listIcon;
    },
    toggleFavorite: (studioId: string) => toggleMutation.mutate(studioId),
    isToggling: toggleMutation.isPending,
  };
}
