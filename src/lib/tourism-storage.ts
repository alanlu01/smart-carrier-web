export const TOURISM_STORAGE_KEY = "flowcharge-tourism-v1";
export type TourismSaved = { version: 1; favorites: string[] };
type StorageAccess = Pick<Storage, "getItem" | "setItem">;
export const emptySaved = (): TourismSaved => ({ version: 1, favorites: [] });

export function readTourism(storage: StorageAccess, validIds: string[]) {
  try {
    const raw = storage.getItem(TOURISM_STORAGE_KEY);
    if (!raw) return { saved: emptySaved(), warning: false };
    const parsed = JSON.parse(raw);
    if (parsed?.version !== 1 || !Array.isArray(parsed.favorites))
      return { saved: emptySaved(), warning: true };
    const favorites = [
      ...new Set<string>(
        parsed.favorites.filter(
          (id: unknown): id is string => typeof id === "string" && validIds.includes(id),
        ),
      ),
    ];
    return {
      saved: { version: 1 as const, favorites },
      warning: favorites.length !== parsed.favorites.length,
    };
  } catch {
    return { saved: emptySaved(), warning: true };
  }
}

export function writeTourism(storage: StorageAccess, saved: TourismSaved): boolean {
  try {
    storage.setItem(TOURISM_STORAGE_KEY, JSON.stringify(saved));
    return true;
  } catch {
    return false;
  }
}

export function toggleFavorite(saved: TourismSaved, id: string): TourismSaved {
  return {
    ...saved,
    favorites: saved.favorites.includes(id)
      ? saved.favorites.filter((value) => value !== id)
      : [...saved.favorites, id],
  };
}
