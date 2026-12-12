import { useSyncExternalStore } from "react";

/** The bit of a zustand `persist` store we need: "have you loaded?" and "tell me when you do". */
type PersistedStore = {
  persist: {
    hasHydrated: () => boolean;
    onFinishHydration: (listener: () => void) => () => void;
  };
};

/**
 * True once all the given persisted stores have loaded their saved data from the phone.
 * Screens use it to show a skeleton (Figma 11.3–11.7) instead of half-loaded data:
 *
 *   const ready = useHydrated(useProgress, usePreferences);
 *   if (!ready) return <TodaySkeleton />;
 *
 * Today the root layout already waits for every store behind the splash screen, so this is
 * almost always true straight away and the skeleton never flashes. When data comes from the
 * API instead, use the query's flag the same way: `if (query.isPending) return <TodaySkeleton />`.
 */
export function useHydrated(...stores: PersistedStore[]) {
  return useSyncExternalStore(
    (onChange) => {
      const unsubscribers = stores.map((store) => store.persist.onFinishHydration(onChange));
      return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
    },
    () => stores.every((store) => store.persist.hasHydrated()),
  );
}
