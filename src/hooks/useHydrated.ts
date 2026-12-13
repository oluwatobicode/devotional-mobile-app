import { useSyncExternalStore } from "react";

type PersistedStore = {
  persist: {
    hasHydrated: () => boolean;
    onFinishHydration: (listener: () => void) => () => void;
  };
};

export function useHydrated(...stores: PersistedStore[]) {
  return useSyncExternalStore(
    (onChange) => {
      const unsubscribers = stores.map((store) =>
        store.persist.onFinishHydration(onChange),
      );
      return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
    },
    () => stores.every((store) => store.persist.hasHydrated()),
  );
}
