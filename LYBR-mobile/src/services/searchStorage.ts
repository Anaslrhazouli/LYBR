import AsyncStorage from '@react-native-async-storage/async-storage';

const RECENT_SEARCHES_KEY = '@search/recent_searches';
const RECENTLY_VIEWED_KEY = '@search/recently_viewed_studios';
const MAX_RECENT_SEARCHES = 3;
const MAX_RECENTLY_VIEWED = 5;

export interface RecentlyViewedStudio {
  id: string;
  name: string;
  city: string;
  image: string | null;
  priceHour: number;
  rating: number;
  viewedAt: number;
}

// --- Recent Searches ---

export async function getRecentSearches(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}

export async function addRecentSearch(query: string): Promise<void> {
  const trimmed = query.trim();
  if (!trimmed) return;
  const searches = (await getRecentSearches()).filter(
    (s) => s.toLowerCase() !== trimmed.toLowerCase(),
  );
  searches.unshift(trimmed);
  await AsyncStorage.setItem(
    RECENT_SEARCHES_KEY,
    JSON.stringify(searches.slice(0, MAX_RECENT_SEARCHES)),
  );
}

export async function removeRecentSearch(query: string): Promise<void> {
  const searches = (await getRecentSearches()).filter(
    (s) => s.toLowerCase() !== query.toLowerCase(),
  );
  await AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(searches));
}

export async function clearRecentSearches(): Promise<void> {
  await AsyncStorage.removeItem(RECENT_SEARCHES_KEY);
}

// --- Recently Viewed Studios ---

export async function getRecentlyViewedStudios(): Promise<RecentlyViewedStudio[]> {
  try {
    const raw = await AsyncStorage.getItem(RECENTLY_VIEWED_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as RecentlyViewedStudio[];
  } catch {
    return [];
  }
}

export async function addRecentlyViewedStudio(
  studio: Omit<RecentlyViewedStudio, 'viewedAt'>,
): Promise<void> {
  const list = (await getRecentlyViewedStudios()).filter((s) => s.id !== studio.id);
  list.unshift({ ...studio, viewedAt: Date.now() });
  await AsyncStorage.setItem(
    RECENTLY_VIEWED_KEY,
    JSON.stringify(list.slice(0, MAX_RECENTLY_VIEWED)),
  );
}

export async function clearRecentlyViewed(): Promise<void> {
  await AsyncStorage.removeItem(RECENTLY_VIEWED_KEY);
}
